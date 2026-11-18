# GoodFood — Back-office (front-admin)

Application web d'administration de **GoodFood**, utilisée par les **franchisés** (gestion de
leur restaurant) et les **administrateurs** (tous les restaurants). Elle permet de gérer la
carte : catégories, produits, options et fournisseurs, via l'API du microservice **Catalogue**.

> Conventions de branches, commits et PR : voir [CONTRIBUTING.md](CONTRIBUTING.md).

## Stack

| Élément        | Choix                                          |
| -------------- | ---------------------------------------------- |
| Runtime        | Node.js 22                                     |
| Framework      | React 19 + TypeScript, bundler Vite 7          |
| Interface      | Mantine 9 (composants, notifications, modales) |
| Navigation     | React Router 7                                 |
| Appels API     | TanStack Query 5                               |
| Formulaires    | React Hook Form + Zod                          |
| Types de l'API | openapi-typescript (depuis le Swagger)         |
| Tests          | Vitest + Testing Library                       |
| Qualité        | ESLint + Prettier, Husky + lint-staged         |
| CI             | GitHub Actions                                 |

## Prérequis

- Node.js 22 et npm
- Le microservice [Catalogue](https://github.com/GoodFoodTeam2/catalogue) lancé en local
  (`docker compose watch`, API sur <http://localhost:3000>)

## Démarrage

```bash
cp .env.example .env   # une seule fois
npm install
npm run dev
```

L'application répond sur <http://localhost:5173>.

### Appels à l'API en développement

L'API Catalogue n'active pas CORS. En développement, le serveur Vite relaie donc les appels
`/v1/...` vers l'API (proxy configuré dans [vite.config.ts](vite.config.ts)) : le front
appelle toujours des URL relatives (`/v1/back-office/...`). La cible se change avec
`VITE_API_PROXY_TARGET`. En production, les appels passent par l'API Gateway (Kong).

### Types de l'API

Avec le Catalogue lancé, régénérer les types TypeScript depuis le Swagger :

```bash
npm run api:types   # écrit src/api/schema.d.ts
```

## Scripts npm

| Commande               | Rôle                                          |
| ---------------------- | --------------------------------------------- |
| `npm run dev`          | Serveur de dev avec rechargement à chaud      |
| `npm run build`        | Vérifier les types puis compiler dans `dist/` |
| `npm run preview`      | Servir la version compilée                    |
| `npm run lint`         | ESLint (avec correction automatique)          |
| `npm run lint:check`   | ESLint sans correction (CI)                   |
| `npm run typecheck`    | Vérifier les types TypeScript                 |
| `npm run format`       | Formater le code avec Prettier                |
| `npm run format:check` | Vérifier le formatage (CI)                    |
| `npm run test`         | Tests unitaires et de composants              |
| `npm run test:watch`   | Tests en mode watch                           |
| `npm run api:types`    | Générer les types de l'API Catalogue          |

## Variables d'environnement

Définies dans `.env` (copie de [.env.example](.env.example), jamais commité).

| Variable                | Défaut                  | Rôle                                        |
| ----------------------- | ----------------------- | ------------------------------------------- |
| `VITE_API_PROXY_TARGET` | `http://localhost:3000` | URL de l'API Catalogue pour le proxy de dev |

## Organisation du dépôt

```
src/
  app/          configuration globale : fournisseurs, thème, routeur, pages génériques
  test/         configuration et utilitaires de test
.github/        pipeline CI
```
