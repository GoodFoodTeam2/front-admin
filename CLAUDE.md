# CLAUDE.md

Contexte pour les assistants de code travaillant sur ce dépôt.

## Projet

**Back-office GoodFood** (React 19, TypeScript, Vite, Mantine) pour les franchisés et les
administrateurs. Il consomme les microservices Auth, Catalogue, Commande, Livraison et
Reporting à travers l'API Gateway **Kong** (dépôt `GoodFoodTeam2/gateway`,
[docs/API-GATEWAY.md](docs/API-GATEWAY.md)). Environnement local complet : `npm run stack:up`.
Lancement et variables d'environnement : [README.md](README.md).

## Règles de travail

- Gitflow strict (voir [CONTRIBUTING.md](CONTRIBUTING.md)) : partir de `develop`,
  créer `feature/<sujet>`, ouvrir une PR vers `develop`. Ne jamais commiter sur `main` ou `develop`.
- Commits au format Conventional Commits, en français.
- Documentation, textes de l'interface et messages en français ; code (identifiants) en anglais.
- Avant de proposer une PR : `npm run lint`, `npm run format:check`, `npm run typecheck`,
  `npm run test`, `npm run build`.

## Conventions de code

- Appels API : toujours via `src/api/http.ts`, URL relatives préfixées par le service
  (`/catalogue/v1/...`, `/order/v1/...`) : proxy Vite vers Kong en dev, Kong en prod.
- Types de l'API générés depuis le Swagger de chaque service (`npm run api:types`, alias dans
  `src/api/types.ts`), jamais écrits à la main.
- Données serveur via TanStack Query ; formulaires via React Hook Form + schéma Zod.
- Prix manipulés en **centimes** côté API, affichés et saisis en euros dans l'interface.
- Authentification par le service Auth (connexion, jeton renouvelé) : session isolée dans
  `src/auth/session.ts`, accès par `useAuth()` ; menus et routes filtrés par rôle
  (`src/app/navigation.tsx`, `RequireRole`).
- Charte graphique : palette et thème dans `src/app/theme.ts`, jamais de couleur en dur
  hors de la palette.
