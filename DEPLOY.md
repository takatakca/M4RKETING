# DEPLOY — M4RKETING by TAKATAK (`EQRZ028619JRW`)

État : le registre interne indique que M4RKETING faisait partie de la vague de soumission Clover du 2026-11-10, en attente de revue au 2026-12-06. Le statut actuel n'a pas été vérifié dans le portail. Le dépôt contient le socle Next.js, les segments/rabais Clover et le flux de campagnes brouillon → aperçu → approbation humaine → export consentement. Ce guide sert maintenant à revalider la configuration et les portes de publication, pas à supposer qu'une nouvelle soumission est nécessaire (aucun secret ici — noms de variables seulement).

## 1. Developer Dashboard (portail développeur Clover, compte 9KJ25ATT15TTW)

- [ ] **Revalider d'abord la soumission existante** de l'app `EQRZ028619JRW` : vérifier si elle est encore en attente, approuvée ou retournée « Changes Required ». Ne pas soumettre une deuxième fiche ni modifier une fiche déjà en revue sans décision de Matt.
- [ ] Vérifier nom, pays (Canada), type d'app.
- [ ] **Permissions** à demander : Customers R/W · Inventory R/W (rabais) · Orders R · Merchant R (justifications dans `docs/listing/` quand un package existe).
- [ ] **OAuth** : régler l'URL de redirection à `{APP_BASE_URL}/api/clover/connect/callback`.
- [ ] **Webhooks** : régler l'URL à `{APP_BASE_URL}/api/clover/webhooks`, abonner les événements : C, O, I, A ; coller le `verificationCode` reçu au premier POST ; noter le code d'auth du webhook → variable `CLOVER_WEBHOOK_AUTH` (coffre/serveur, jamais ici).
- [ ] **Facturation App Market** : créer les 3 plans d'abonnement — **Base 50 $/mois · Premium 100 $/mois · VIP 150 $/mois** (CAD) et y associer les fonctionnalités du README.
- [ ] **Fiche marketplace** : téléverser description FR/EN + légaux depuis `docs/listing/` ; icône, couverture et captures (voir la liste de contrôle du package ; couvertures premium dans `~/workspace/clover-apps/assets-premium/` quand elles existent) ; vidéo de démo à tourner depuis le prototype.

## 2. Variables d'environnement (serveur de l'app — noms seulement)

Conserver les valeurs dans le gestionnaire de secrets ou la configuration approuvée. Ne consigner ici que les noms.
Le moteur d’exécution gère NODE_ENV séparément.

| Usage | Variables | Contrôle |
|---|---|---|
| Stockage persistant | `DATABASE_URL` | [PostgreSQL](lib/core/store.ts) est requis en production. Le mode mémoire perd les données au redémarrage. |
| Jetons et sessions | `TOKEN_ENCRYPTION_KEY`, `SESSION_SECRET` | Préserver la [clé de chiffrement](lib/core/crypto.ts) de 32 octets et vérifier séparément la [signature des sessions](lib/core/session.ts) avec un secret d’au moins 32 caractères. |
| Connexion Clover | `APP_BASE_URL`, `CLOVER_CLIENT_SECRET` | Vérifier l’adresse HTTPS approuvée et la [configuration OAuth](lib/clover/config.ts) avant la connexion. |
| Après vérification du webhook | `CLOVER_WEBHOOK_AUTH` | [Authentifier les notifications](lib/clover/webhook.ts) après le §5.2. |
| Administration et tâche planifiée | `ADMIN_TOKEN` | Un jeton d’au moins 24 caractères protège les [routes administratives](lib/core/admin.ts) et le [cron](app/api/cron/route.ts). |
| Options Clover avec repli | `CLOVER_APP_ID`, `CLOVER_CLIENT_ID`, `CLOVER_API_BASE`, `CLOVER_WEB_URL` | Par défaut, l’[identifiant de l’application](lib/app.ts) vient du dépôt. Le [client OAuth](lib/clover/config.ts) reprend cet identifiant. Sans configuration explicite, l’API vise la production et la page d’autorisation suit la base API. |
| Heure locale | `APP_TIMEZONE` | Le [fuseau horaire](lib/core/time.ts) dispose d’une valeur par défaut. |
| Politiques marchands | `OWN_MERCHANTS`, `NEVER_WRITE_MERCHANTS` | Préserver les [listes autorisées](lib/app.ts) et les restrictions de lecture seule. |
| Soutien et diagnostic facultatifs | `SUPPORT_URL`, `SOURCE_COMMIT` | Lien de soutien dans [Aide](app/app/help/page.tsx) et révision déclarée dans la [réponse de santé](app/api/health/route.ts). |
| Suite facultative | `FOODHUB_URL`, `FOODHUB_SUITE_SECRET` | La [liaison avec Food Hub](lib/suite.ts) exige les deux variables ensemble. La laisser inactive sans autorisation. |

## 3. Test

- [ ] Installer l'app sur le marchand de test et compléter le flux OAuth (connect/start → callback).
- [ ] Déclencher un événement de chaque type abonné et vérifier la réception au webhook (200, en-tête X-Clover-Auth validé).
- [ ] Suivre les instructions de test du package (`docs/listing/PACKAGE.md`) pour la revue Clover.

## 4. Revue / publication

- [ ] Vérifier le résultat de la soumission existante dans le portail Clover.
- [ ] Si Clover a demandé des changements, corriger la fiche uniquement avec l'autorisation du propriétaire et en limitant les promesses aux fonctions réellement testables.
- [ ] Ne lancer une nouvelle soumission que si le portail confirme qu'aucune soumission active n'existe et que Matt l'autorise.

## 5. Mise en ligne de l’app (Coolify) — ajouté 2026-10-28

Le code est maintenant une vraie application Next.js 16 (OAuth Clover, webhooks, base de données, tableau de bord).
Adresse proposée : `https://m4rketing.on2go.ca` (à créer dans le DNS ; toute autre adresse https fonctionne).

### 5.1 Contrôles du propriétaire

1. **Identifier la révision approuvée.** Relever son SHA Git complet (40 caractères) dans `takatakca/M4RKETING`.
   Rapprocher ce SHA du relevé de construction et de l’empreinte immuable de l’artefact. Conserver la référence
   de l’artefact précédent. Ni le nom de branche ni la réussite de la CI ne prouvent la version servie.
2. **Préparer la reprise.** Confirmer la cible autorisée, le Dockerfile, le port 3000, le domaine approuvé et
   la base PostgreSQL 16 avec un rôle dédié. Exiger une sauvegarde, un essai de restauration isolé et la
   compatibilité du schéma avec les deux versions. Même une première lecture de santé peut initialiser le schéma.
3. **Contrôler la configuration du §2.** Vérifier séparément les sessions, la clé de chiffrement et les droits
   administratifs. La route de santé ne les valide pas. Préserver les politiques marchands.
4. **Interpréter la réponse de `GET /api/health`.** Seules les combinaisons suivantes permettent de poursuivre
   le contrôle à la phase indiquée. Elles ne valent pas autorisation de publication.

   | Phase du webhook | HTTP | `ok` | `storage` | `storageMode` | `missing` |
   |---|---|---|---|---|---|
   | Avant | 200 | `true` | `ok` | `postgres` | `["CLOVER_WEBHOOK_AUTH"]` |
   | Avant | 200 | `true` | `ok` | `postgres` | `[]` |
   | Après | 200 | `true` | `ok` | `postgres` | `[]` |

   **Avant la vérification**, si seule `CLOVER_WEBHOOK_AUTH` manque, poursuivre uniquement vers la
   [vérification du webhook au §5.2](#52-developer-dashboard-clover-app-eqrz028619jrw).
   Les notifications ordinaires sont refusées (HTTP 401) en son absence.
   Si la liste est déjà vide, ne pas reconfigurer le webhook sur ce seul constat.

   **Après la vérification**, exiger une liste vide. Une liste vide ne prouve pas que Clover authentifie les échanges.
   Dans les deux phases, bloquer si `CLOVER_CLIENT_SECRET` ou `APP_BASE_URL` manque, si la réponse est
   incomplète, si le stockage est en mémoire (même avec HTTP 200) ou en panne (HTTP 503).

   **Vérifier séparément l’identité de l’artefact.** Le champ `commit` reprend `SOURCE_COMMIT` ou vaut `null`
   en son absence. Une saisie manuelle et les 12 caractères visibles dans Aide ne prouvent pas la révision servie.
   Si la valeur contredit le SHA approuvé ou si le lien avec l’artefact actif reste incertain, suspendre la validation.
5. **Contrôler la tâche planifiée.** Pour la tâche prévue toutes les cinq minutes, confirmer l’autorisation
   d’accès à `/api/cron` par jeton administrateur. Cette route peut modifier des données. Ne pas l’utiliser comme sonde.

**En cas de reprise**, suspendre la progression et faire valider l’artefact précédent, sa configuration et le
schéma compatible. Garder la même `TOKEN_ENCRYPTION_KEY` pour relire les jetons. Contrôler à nouveau
l’identité et la santé après toute reprise autorisée. Aucune restauration automatique de la base.

### 5.2 Developer Dashboard Clover (app `EQRZ028619JRW`)

- **App Settings → Site URL** : `https://m4rketing.on2go.ca` · **Alternate Launch Path** : `/api/clover/connect/callback`
- **REST Configuration → Default OAuth Response** : `Code`
- **Webhooks → URL** : `https://m4rketing.on2go.ca/api/clover/webhooks` → Clover envoie un `verificationCode` : il apparaît dans les
  journaux Coolify (`[m4rketing] Clover webhook verification code: …`) et ici :
  `curl -H "Authorization: Bearer $ADMIN_TOKEN" https://m4rketing.on2go.ca/api/clover/webhooks` → le coller dans le Dashboard →
  copier le code d'auth affiché dans `CLOVER_WEBHOOK_AUTH` → redeploy.
- Événements : C, O, I, A.
- Plans de facturation : les noms doivent contenir **Base**, **Premium** ou **VIP** (l'app lit le palier depuis le nom du plan).
- Légaux : `https://m4rketing.on2go.ca/legal/privacy`, `/legal/terms`, `/legal/confidentialite`, `/legal/conditions` (si présents dans `docs/legal/`).

### 5.3 Suite TAKATAK (facultatif, avec Food Hub)

Food Hub (Coolify) : `FOODHUB_SUITE_M4RKETING_URL=https://m4rketing.on2go.ca/api/suite/events` et
`FOODHUB_SUITE_M4RKETING_SECRET=<openssl rand -hex 32>` ; ici : `FOODHUB_URL=https://foodhub.on2go.ca` et
`FOODHUB_SUITE_SECRET=<la même valeur>`. Contrat : `takatakca/foodhubca` → `docs/TAKATAK_SUITE.md`.

### 5.4 Test sur le marchand de test

Installer l'app sur le marchand de test → l'ouvrir depuis le tableau de bord Clover → on arrive sur
`https://m4rketing.on2go.ca/app` connecté. Déclencher une commande / un paiement → vérifier dans les journaux que le webhook passe (200).

### 5.5 Ce qui reste (code)

Voir `README.md` › « État du code ».

## 6. Tableau de bord premium, rôles et suite — ajouté 2026-10-29

1. **Clover Developer Dashboard → l'app → Permissions : cocher « Employees : Read »** (si ce n'est pas déjà fait). Sans
   elle, Clover ne dit pas le rôle de la personne qui ouvre l'app : tout le monde est traité comme propriétaire (bannière
   dans Compte → Actions autorisées). Après le changement, rouvrir l'app depuis Clover.
2. Rien d'autre à régler pour le menu, le compte, les actions autorisées et le journal : tout est dans l'app.
3. Optionnel : `SUPPORT_URL` (adresse https de la page de soutien TAKATAK) ajoute le bouton « Écrire au soutien » dans
   Aide.
4. Suite TAKATAK : avec `FOODHUB_URL` + `FOODHUB_SUITE_SECRET` réglés, l'app annonce à Food Hub chaque restaurant qui
   l'installe ou la retire, et lit l'annuaire pour son sélecteur d'apps. Il faut la version de Food Hub qui a
   `/api/suite/v1/directory` (PR Food Hub #102). La tâche planifiée `/api/cron` renvoie les annonces manquées et vide le
   journal d'activité de plus de 180 jours.
5. Vérifier après déploiement : ouvrir l'app depuis Clover → le menu de gauche, Compte → Profil (votre nom et votre rôle
   « confirmé »), Compte → Actions autorisées, TAKATAK Suite (les apps installées s'affichent « Installée »).
