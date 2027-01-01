import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/health/route';

// Call the route directly. No database, HTTP listener or Suite connection.
const store = { mode: 'postgres', getKv: vi.fn(async (_key: string) => null) };
vi.mock('@/lib/core/store', () => ({ getStore: () => store }));
vi.mock('@/lib/suite', () => ({ suiteConfig: () => null }));

const guide = readFileSync('DEPLOY.md', 'utf8');
function section(start: string, end: string) {
  const from = guide.indexOf(start);
  const to = guide.indexOf(end, from);
  if (from < 0 || to < 0) throw new Error('Missing deployment section ' + start);
  return guide.slice(from, to);
}

const inventory = section('## 2.', '## 3.');
const checks = section('### 5.1 ', '### 5.2 ');

// The runbook itself is the allowlist. A 200 alone does not make the response acceptable.
const matrix = checks.split('\n')
  .map(line => line.trim())
  .filter(line => line.startsWith('|'))
  .slice(2)
  .map(row => row.split('|').slice(1, -1).map(cell => cell.trim().replaceAll('`', '')));

describe('DEPLOY.md configuration and references', () => {
  it('documents exactly the 18 application settings used by the linked modules, by name only', () => {
    const names = inventory.split('\n').filter(row => row.startsWith('| ')).slice(1)
      .flatMap(row => row.split('|')[2].split(', ').map(cell => cell.trim()));
    const used = new Set<string>();
    for (const [, path] of inventory.matchAll(/\]\(((?:lib|app)\/[\w/-]+\.tsx?)\)/g)) {
      const source = readFileSync(path, 'utf8');
      for (const [, name] of source.matchAll(/(?:\bprocess\.env\.|\benv\(['"])([A-Z][A-Z0-9_]*)/g)) {
        if (name !== 'NODE_ENV') used.add('`' + name + '`');
      }
    }
    expect(used.size).toBe(18);
    expect(names).toHaveLength(18);
    expect(names.sort()).toEqual([...used].sort());
  });

  it('lists only three acceptable combinations and links to webhook verification', () => {
    expect(matrix).toHaveLength(3);
    const heading = guide.split('\n').find(line => line.startsWith('### 5.2 '))!;
    const anchor = heading.slice(4).toLowerCase().replace(/[^a-z0-9 ]/g, '').replaceAll(' ', '-');
    expect(checks).toContain('](#' + anchor + ')');
  });
});

describe('DEPLOY.md health checks before and after webhook verification', () => {
  beforeEach(() => {
    store.mode = 'postgres';
    vi.stubEnv('APP_BASE_URL', 'https://app.example.test');
    vi.stubEnv('CLOVER_CLIENT_SECRET', 'fixture');
    vi.stubEnv('CLOVER_WEBHOOK_AUTH', 'fixture');
    vi.stubEnv('SOURCE_COMMIT', undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    store.getKv.mockReset();
  });

  // Check the actual handler and Clover configuration against every column in the guide.
  const cases: [string, string[], string, number, string[]][] = [
    ['webhook pending', ['CLOVER_WEBHOOK_AUTH'], 'postgres', 200, ['Avant']],
    ['already configured', [], 'postgres', 200, ['Avant', 'Après']],
    ['missing client secret', ['CLOVER_CLIENT_SECRET'], 'postgres', 200, []],
    ['missing public address', ['APP_BASE_URL'], 'postgres', 200, []],
    ['multiple omissions', ['APP_BASE_URL', 'CLOVER_WEBHOOK_AUTH'], 'postgres', 200, []],
    ['volatile storage', [], 'memory', 200, []],
    ['storage unavailable', [], 'postgres', 503, []],
  ];

  it.each(cases)('%s', async (_, missing, mode, status, phases) => {
    for (const name of missing) vi.stubEnv(name, undefined);
    store.mode = mode;
    if (status === 503) store.getKv.mockRejectedValueOnce(new Error('offline'));

    const response = await GET();
    const body = await response.json();
    expect(response.status).toBe(status);
    expect(body).toMatchObject({
      ok: status === 200, storage: status === 200 ? 'ok' : 'down', storageMode: mode, missing,
    });
    const fields = [String(response.status), String(body.ok), body.storage, body.storageMode, JSON.stringify(body.missing)];
    const allowed = matrix.filter(([, ...row]) =>
      row.length === fields.length && row.every((cell, i) => cell === fields[i])
    );
    expect(allowed.map(([phase]) => phase).sort()).toEqual([...phases].sort());
  });

  it('reports no commit when unset and echoes even an unverified revision', async () => {
    const initial = await GET();
    expect((await initial.json()).commit).toBeNull();
    for (const revision of ['a'.repeat(40), 'unverified']) {
      vi.stubEnv('SOURCE_COMMIT', revision);
      const response = await GET();
      expect((await response.json()).commit).toBe(revision);
    }
  });
});
