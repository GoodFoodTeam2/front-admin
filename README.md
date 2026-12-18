# GoodFood — Back-office (front-admin)

Application web d'administration de **GoodFood**, utilisée par les **franchisés** (gestion de
leur restaurant) et les **administrateurs** (tous les restaurants). Elle consomme les
microservices GoodFood à travers l'**API Gateway Kong** : Auth, Catalogue, Commande,
Livraison et Reporting.

> Conventions de branches, commits et PR : voir [CONTRIBUTING.md](CONTRIBUTING.md).

## Stack

| Élément        | Choix                                                    |
| -------------- | -------------------------------------------------------- |
| Runtime        | Node.js 22                                               |
| Framework      | React 19 + TypeScript, bundler Vite 7                    |
| Interface      | Mantine 9 (composants, notifications, modales, dates)    |
| Icônes         | Tabler Icons                                             |
| Navigation     | React Router 7                                           |
| Appels API     | TanStack Query 5, client unique vers Kong (`src/api/`)   |
| Formulaires    | React Hook Form + Zod                                    |
| Types de l'API | openapi-typescript (depuis le Swagger de chaque service) |
| Tests          | Vitest + Testing Library (couverture v8)                 |
| Qualité        | ESLint + Prettier, Husky + lint-staged                   |
| CI             | GitHub Actions                                           |

## Démarrage rapide

```bash
npm install
cp .env.example .env    # une seule fois
npm run stack:up        # microservices + Kong en local (voir ci-dessous)
npm run stack:seed      # une seule fois : carte, comptes et un mois d'activité de démonstration
npm run dev             # http://localhost:5173
```

Comptes créés par `npm run stack:seed` (environnement local uniquement) :

| Rôle           | E-mail                     | Mot de passe              | Périmètre                        |
| -------------- | -------------------------- | ------------------------- | -------------------------------- |
| Administrateur | `admin@goodfood.local`     | `GoodFood-Admin-2026`     | tous les restaurants             |
| Franchisé      | `franchise@goodfood.local` | `GoodFood-Franchise-2026` | « Le Comptoir d'Oberkampf »      |
| Client         | `client@goodfood.local`    | `GoodFood-Client-2026`    | refusé par le back-office (test) |

## Environnement local complet

Les microservices ne sont pas encore hébergés : `npm run stack:up` les lance tous dans Docker
avec Kong devant eux ([infra/docker-compose.yml](infra/docker-compose.yml),
[scripts/stack.sh](scripts/stack.sh)).

- Les dépôts `gateway`, `auth`, `catalogue`, `order`, `delivery` et `reporting` de
  l'organisation GoodFoodTeam2 sont clonés (ou mis à jour) dans `.services/`, sur `develop`
  (`STACK_BRANCH` pour une autre branche). Il faut un accès Git aux dépôts privés.
- Les secrets locaux (clé de signature des jetons partagée par l'Auth, Kong et les
  services ; mot de passe SQL Server) sont générés une fois dans `infra/.env`, jamais commité.
- Un seul port est publié pour l'API : **Kong sur <http://localhost:8000>**. Les bases restent
  internes au réseau Docker : pas de conflit avec l'environnement de chaque dépôt.
  Mailpit (e-mails de réinitialisation de mot de passe) : <http://localhost:8025>.
- Le premier démarrage construit les images (Rust et .NET) : comptez 10 à 15 minutes.
  SQL Server est émulé sur les Mac Apple Silicon.

| Commande               | Rôle                                                              |
| ---------------------- | ----------------------------------------------------------------- |
| `npm run stack:up`     | Cloner / mettre à jour les dépôts, construire, démarrer, attendre |
| `npm run stack:seed`   | Données de démonstration (rejouable ; `-- --days 7` pour moins)   |
| `npm run stack:status` | État des conteneurs                                               |
| `npm run stack:logs`   | Journaux (`npm run stack:logs -- -f order` pour un service)       |
| `npm run stack:down`   | Arrêter (données conservées)                                      |
| `npm run stack:reset`  | Arrêter et effacer les données                                    |

Le seed ([scripts/seed-stack.mjs](scripts/seed-stack.mjs), modules dans
[scripts/seed/](scripts/seed/)) remet l'environnement dans un état de démonstration :

- **Carte cohérente** : les plats du seed du Catalogue, chacun composé de ses vrais
  ingrédients ([scripts/seed/menu.mjs](scripts/seed/menu.mjs) : des moules et des frites pour
  les moules-frites, pas de pâte à gaufre), achetés chez des fournisseurs du bon métier
  (marée, boucherie, primeur, crèmerie…). Stocks en portions, quelques-uns bas, un ou deux en
  rupture par restaurant : les plats concernés sont retirés de la carte.
- **Comptes** ci-dessus (rôle attribué en base, comme le prévoit le README de l'Auth), le
  franchisé rattaché à son restaurant, et les promotions de développement de la Commande.
- **Un mois d'activité** (31 jours par défaut, jusqu'à l'heure du seed) : environ
  2 500 commandes de clients fictifs des quartiers de chaque restaurant (vraies rues,
  téléphones des plages de fiction), aux heures des services, plus nombreuses le week-end et
  en hausse sur la période. Chaque commande suit un vrai parcours par les API : paiement
  (parfois refusé puis repris), préparation, prise en charge par un livreur, livraison ; avec
  quelques annulations, livraisons échouées et remboursements. Les dates sont ensuite ramenées
  au moment prévu de chaque étape ([scripts/seed/remap.js](scripts/seed/remap.js)) dans la
  Commande, la Livraison et le Reporting : les statistiques couvrent tout le mois et les
  commandes du jour sont en cours (en préparation, en livraison, en retard…).

Le seed efface les commandes, livraisons et statistiques existantes. Options :
`--days <n>` (durée de l'historique), `--seed <n>` (autre tirage, reproductible),
`--skip-history` (carte et comptes seulement), `--skip-catalogue`. Comptez quelques minutes.

### Appels à l'API

Le front n'appelle que Kong, avec des URL **relatives préfixées par le service** :
`/auth/api/...`, `/catalogue/v1/...`, `/order/v1/...`, `/delivery/v1/...`, `/reporting/v1/...`.
En développement, le proxy de Vite les relaie vers `VITE_API_PROXY_TARGET` (Kong) : pas de
CORS. En production, le back-office est servi derrière la même origine que Kong, ou
`VITE_API_BASE_URL` donne l'URL de Kong. Contrat complet : [docs/API-GATEWAY.md](docs/API-GATEWAY.md).

Le client HTTP ([src/api/http.ts](src/api/http.ts)) ajoute le jeton `Bearer`, le renouvelle
avant expiration ou une fois sur un `401`, et traduit les erreurs (`403`, `429` avec
`Retry-After`, `502`/`503`/`504`) en messages français avec la référence `X-Kong-Request-Id`.

### Types de l'API

Avec l'environnement local lancé, régénérer les types depuis le Swagger de chaque service :

```bash
npm run api:types            # écrit src/api/schema/<service>.d.ts
npm run api:types -- order   # un seul service
```

## Scripts npm

| Commande                | Rôle                                          |
| ----------------------- | --------------------------------------------- |
| `npm run dev`           | Serveur de dev avec rechargement à chaud      |
| `npm run build`         | Vérifier les types puis compiler dans `dist/` |
| `npm run preview`       | Servir la version compilée                    |
| `npm run lint`          | ESLint (avec correction automatique)          |
| `npm run lint:check`    | ESLint sans correction (CI)                   |
| `npm run typecheck`     | Vérifier les types TypeScript                 |
| `npm run format`        | Formater le code avec Prettier                |
| `npm run format:check`  | Vérifier le formatage (CI)                    |
| `npm run test`          | Tests unitaires et de composants              |
| `npm run test:watch`    | Tests en mode watch                           |
| `npm run test:coverage` | Tests avec couverture et seuils (comme la CI) |
| `npm run api:types`     | Générer les types des microservices           |
| `npm run stack:*`       | Environnement local complet (voir plus haut)  |
| `npm run load:*`        | Tests de charge k6 (voir plus bas)            |

## Tests de charge

Scénarios [k6](https://grafana.com/docs/k6/) dans `load/`, lancés contre la stack locale
(`npm run stack:up` et `npm run stack:seed` au préalable). k6 n'est pas à installer : le
conteneur `grafana/k6` rejoint le réseau Docker de la stack et vise Kong.

| Commande              | Charge                                                  | Durée    |
| --------------------- | ------------------------------------------------------- | -------- |
| `npm run load:smoke`  | 2 utilisateurs : vérifie que les scénarios fonctionnent | 30 s     |
| `npm run load:test`   | 30 utilisateurs simultanés (service du midi)            | 3 min 30 |
| `npm run load:stress` | Montée jusqu'à 100 utilisateurs                         | 3 min 30 |
| `npm run load:spike`  | Pic soudain à 150 utilisateurs puis retour au calme     | 1 min 50 |
| `npm run load:limits` | Rafales de connexions et de commandes : quotas de Kong  | ~10 s    |

Chaque utilisateur virtuel navigue comme un franchisé (un sur cinq comme un
administrateur) : cuisine, livraisons, tableau de bord, stocks, menu, statistiques, avec
1 à 3 s de lecture entre deux écrans. Les appels d'un écran partent en parallèle, comme
dans le navigateur. Quelques écritures réécrivent la valeur actuelle (stock,
disponibilité) : les données ne changent pas.

Le test échoue si : plus de 1 % d'erreurs, une seule réponse 5xx, p95 au-delà de 800 ms
par requête ou de 1 s par écran (1,5 s pour les statistiques). Résumés JSON dans
`load/results/` (ignoré par Git). Méthode et derniers résultats :
[docs/TESTS-DE-CHARGE.md](docs/TESTS-DE-CHARGE.md).

> `load:limits` épuise le quota de connexions de l'IP du conteneur : attendre une minute
> avant de relancer un autre test.

## Variables d'environnement

Définies dans `.env` (copie de [.env.example](.env.example), jamais commité).

| Variable                | Défaut                  | Rôle                                                    |
| ----------------------- | ----------------------- | ------------------------------------------------------- |
| `VITE_API_PROXY_TARGET` | `http://localhost:8000` | URL de Kong pour le proxy de développement              |
| `VITE_API_BASE_URL`     | (vide)                  | URL de Kong en production si autre origine que le front |

## Accès et rôles

Connexion par e-mail et mot de passe auprès du service Auth (`POST /auth/api/auth/login`).
Seuls les rôles **Franchise** et **Admin** entrent dans le back-office ; un autre compte voit
« Accès refusé ». Le menu n'affiche que les pages permises par le rôle et une page interdite
ouverte par son URL affiche « Accès refusé ».

- **Franchisé** : limité au restaurant de son jeton (`restaurant_id`).
- **Administrateur** : choisit un restaurant ou « Tous les restaurants » en haut de page.

La session (jetons) est isolée dans [src/auth/session.ts](src/auth/session.ts).

## Charte graphique

Palette GoodFood ([src/app/theme.ts](src/app/theme.ts)) : `#03071E` (bleu nuit, barre
latérale), `#370617`, `#6A040F`, `#DC2F02`, `#E85D04` (orange des boutons), `#F48C06`,
`#FAA307`, `#FFF0D6` (crème). Logo et favicon : [src/assets/logo-mark.svg](src/assets/logo-mark.svg),
[public/](public).

## Organisation du dépôt

```
src/
  api/          client HTTP vers Kong, erreurs, types générés (schema/)
  app/          fournisseurs, thème, routeur, navigation, mise en page
  auth/         session, connexion, gardes de routes
  components/   composants partagés (logo, en-tête de page...)
  restaurants/  restaurants gérés et restaurant sélectionné
  test/         configuration et utilitaires de test
infra/          environnement local complet (Docker Compose)
scripts/        environnement local, données de démonstration, types de l'API, tests de charge
load/           scénarios de charge k6
docs/           intégration à l'API Gateway
.github/        pipeline CI
```
