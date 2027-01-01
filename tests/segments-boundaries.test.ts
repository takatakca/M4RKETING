import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { approveCampaign, campaignAudienceCsv, previewCampaign, saveCampaign } from '@/lib/domain/campaigns';
import { customerStats, segmentCounts, segmentOf, SEGMENTS, type Segment } from '@/lib/domain/marketing';
import { connect, fakeClover, MID } from './helpers';

const NOW = Date.parse('2027-01-15T12:00:00Z');
const DAY = 86_400_000;
const ago = (days: number) => NOW - days * DAY;
const header = 'first_name,last_name,phone,email\n';
const empty = { new: 0, regular: 0, lapsing: 0, lost: 0 };

describe('segment boundaries', () => {
  // Ages in milliseconds. A customer can qualify as new even after multiple visits.
  const cases: [string, number, number, Segment][] = [
    ['S1', 30 * DAY, 30 * DAY, 'new'],
    ['S2', 30 * DAY + 1, 30 * DAY + 1, 'lapsing'],
    ['S3', 31 * DAY, 31 * DAY, 'lapsing'],
    ['S4', 100 * DAY, 30 * DAY, 'regular'],
    ['S5', 100 * DAY, 30 * DAY + 1, 'lapsing'],
    ['S6', 30 * DAY, DAY, 'new'],
    ['S7', 30 * DAY + 1, DAY, 'regular'],
    ['S8', 90 * DAY, 90 * DAY, 'lapsing'],
    ['S9', 90 * DAY + 1, 90 * DAY + 1, 'lost'],
    ['S10', 91 * DAY, 91 * DAY, 'lost'],
    ['S11', 170 * DAY, 90 * DAY, 'lapsing'],
    ['S12', 170 * DAY, 90 * DAY + 1, 'lost'],
  ];
  it.each(cases)('%s: first %i ms ago, last %i ms ago → %s', (_, first, last, expected) => {
    expect(segmentOf(NOW - first, NOW - last, NOW)).toBe(expected);
  });
});

const visit = (createdTime: number | string, id = 'C1', state = 'locked') => ({
  createdTime, state, customers: { elements: [{ id }] },
});
const contact = (id: string, phone: string | null, marketingAllowed = true) => ({
  id, firstName: 'Test-' + id, marketingAllowed,
  phoneNumbers: { elements: phone ? [{ phoneNumber: phone }] : [] },
});

async function dashboard() {
  const result = await customerStats(MID);
  if (!result.ok) throw new Error(result.error);
  return segmentCounts(result.list);
}

async function draft(segment: Segment) {
  const saved = await saveCampaign(MID, { name: 'Retour', segment, discountId: 'D1', messageFr: 'Offre de retour' });
  if (!saved.ok) throw new Error(saved.error);
  return saved.campaign.id;
}

async function review(segment: Segment) {
  const id = await draft(segment);
  const result = await previewCampaign(MID, id);
  if (!result.ok) throw new Error(result.error);
  return result.preview;
}

async function approve(segment: Segment) {
  const { campaign, configurationHash } = await review(segment);
  const result = await approveCampaign(MID, campaign.id, 'Test owner', configurationHash);
  if (!result.ok) throw new Error(result.error);
  return campaign.id;
}

async function expectCsv(id: string, ...rows: string[]) {
  const result = await campaignAudienceCsv(MID, id);
  if (!result.ok) throw new Error(result.error);
  expect(result.count).toBe(rows.length);
  expect(result.csv).toBe(header + rows.map(row => row + '\n').join(''));
}

describe('dashboard, campaign preview and approved CSV', () => {
  let orders: ReturnType<typeof visit>[];
  let customers: ReturnType<typeof contact>[];
  let calls: ReturnType<typeof fakeClover>;
  let malformedOrders: boolean;

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    orders = [];
    malformedOrders = false;
    customers = [contact('C1', '514-555-0101')];
    calls = fakeClover([url => {
      if (url.pathname.endsWith('/orders')) {
        if (malformedOrders) return { elements: null };
        // Deliberately ignore the date filter, including on subsequent pages.
        const offset = Number(url.searchParams.get('offset'));
        const limit = Number(url.searchParams.get('limit'));
        return { elements: orders.slice(offset, offset + limit) };
      }
      if (url.pathname.endsWith('/customers')) return { elements: customers };
      if (url.pathname.endsWith('/discounts')) return { elements: [{ id: 'D1', name: 'M4 · Retour', amount: -200 }] };
    }]);
    await connect();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  const lostCases: [string, ReturnType<typeof visit>[], Segment | null][] = [
    ['L1: 91 days', [visit(ago(91))], 'lost'],
    ['L2: 180 days exactly', [visit(ago(180))], 'lost'],
    ['L3: 180 days plus 1 ms', [visit(ago(180) - 1)], null],
    ['L4: a return visit', [visit(ago(120)), visit(ago(5))], 'regular'],
    ['L5: deleted return visit', [visit(ago(100)), visit(ago(5), 'C1', 'deleted')], 'lost'],
    ['L6: future return visit', [visit(ago(100)), visit(NOW + 1)], 'lost'],
    ['180 days minus 1 ms', [visit(ago(180) + 1)], 'lost'],
    ['right now', [visit(NOW)], 'new'],
    ['1 ms in the future', [visit(NOW + 1)], null],
    ['invalid timestamp', [visit('invalid')], null],
  ];
  it.each(lostCases)('%s', async (_, visits, expected) => {
    orders = visits;
    const counts = await dashboard();
    expect(counts).toEqual(expected ? { ...empty, [expected]: 1 } : empty);
    for (const segment of SEGMENTS) {
      expect((await review(segment)).audience).toEqual({
        segmentCount: counts[segment], consentedCount: counts[segment],
      });
    }
  });

  function mixedAudience() {
    orders = ['C1', 'C2', 'C3'].map(id => visit(ago(91), id));
    customers.push(contact('C2', '514-555-0102', false), contact('C3', null));
  }

  it('L7: preview counts eligible contacts without disclosing them', async () => {
    mixedAudience();
    const preview = await review('lost');
    expect(preview.audience).toEqual({ segmentCount: 3, consentedCount: 1 });
    expect(JSON.stringify(preview)).not.toMatch(/Test-C|555-01|151455501/);
  });

  it('L8: only the approved, reachable, opted-in audience can be exported', async () => {
    mixedAudience();
    const { campaign, configurationHash } = await review('lost');
    expect(await campaignAudienceCsv(MID, campaign.id)).toMatchObject({ ok: false, code: 'approval_required' });
    const result = await approveCampaign(MID, campaign.id, 'Test owner', configurationHash);
    expect(result.ok).toBe(true);
    await expectCsv(campaign.id, 'Test-C1,,+15145550101,');
  });

  it('L9: exports on either side of 90 days do not overlap', async () => {
    orders = [visit(ago(90), 'C4'), visit(ago(90) - 1)];
    customers.push(contact('C4', '514-555-0104'));
    await expectCsv(await approve('lost'), 'Test-C1,,+15145550101,');
    await expectCsv(await approve('lapsing'), 'Test-C4,,+15145550104,');
  });

  it('P1: dashboard and previews agree for a mixed cohort', async () => {
    orders = [
      visit(ago(30)), visit(ago(31), 'C2'), visit(ago(100), 'C3'), visit(ago(30), 'C3'),
      visit(ago(90), 'C4'), visit(ago(90) - 1, 'C5'),
    ];
    const counts = await dashboard();
    expect(counts).toEqual({ new: 1, regular: 1, lapsing: 2, lost: 1 });
    for (const segment of SEGMENTS) {
      expect((await review(segment)).audience.segmentCount).toBe(counts[segment]);
    }
  });

  it('P2: a 181-day-old order returned despite the filter contributes to no audience', async () => {
    orders = [visit(ago(181))];
    expect(await dashboard()).toEqual(empty);
    for (const segment of SEGMENTS) {
      expect((await review(segment)).audience).toEqual({ segmentCount: 0, consentedCount: 0 });
    }
    await expectCsv(await approve('lost'));
    const queries = calls.filter(c => c.path.endsWith('/orders')).map(c => new URLSearchParams(c.search));
    expect(new Set(queries.map(q => q.get('expand')))).toEqual(new Set(['customers,discounts', 'customers']));
    for (const q of queries) expect(q.get('filter')).toBe('createdTime>=' + ago(180));
  });

  const pairs: [number, number, Segment][] = [
    [181, 5, 'new'],
    [180, 5, 'regular'],
    [181, 100, 'lost'],
  ];
  it.each(pairs)('filters individual visits across pages: %i and %i days → %s', async (older, newer, expected) => {
    // Two visits for one customer, on opposite sides of the 1,000-order page boundary.
    const padding = Array(999).fill(visit(ago(1), 'C1', 'deleted'));
    for (const [first, last] of [[older, newer], [newer, older]]) {
      orders = [visit(ago(first)), ...padding, visit(ago(last))];
      const counts = await dashboard();
      expect(counts).toEqual({ ...empty, [expected]: 1 });
      for (const segment of SEGMENTS) {
        expect((await review(segment)).audience.segmentCount).toBe(counts[segment]);
      }
      await expectCsv(await approve(expected), 'Test-C1,,+15145550101,');
    }
  });

  it('rechecks the exact rolling cutoff when exporting an approved campaign', async () => {
    orders = [visit(ago(180))];
    const id = await approve('lost');
    await expectCsv(id, 'Test-C1,,+15145550101,');
    vi.setSystemTime(NOW + 1);
    await expectCsv(id);
  });

  it('deduplicates contacts, rechecks consent and isolates merchants', async () => {
    orders = [visit(ago(100)), visit(ago(100))];
    customers.push(contact('C1', '514-555-0101'));
    const id = await approve('lost');
    await expectCsv(id, 'Test-C1,,+15145550101,');
    expect(await campaignAudienceCsv('MERCHANT0002', id)).toMatchObject({ ok: false, code: 'campaign_not_found' });
    customers = [contact('C1', '514-555-0101', false)];
    expect((await review('lost')).audience).toEqual({ segmentCount: 1, consentedCount: 0 });
    await expectCsv(id);
  });

  it('fails explicitly on a malformed order page', async () => {
    malformedOrders = true;
    expect(await previewCampaign(MID, await draft('lost'))).toMatchObject({ ok: false, code: 'clover_unavailable' });
  });

  it('rejects an incomplete scan even when all 20,001 orders are out of range', async () => {
    orders = Array(20_001).fill(visit(ago(181)));
    expect(await previewCampaign(MID, await draft('lost'))).toMatchObject({ ok: false, code: 'audience_limit' });
  });
});
