# CLAUDE.md

Contexte pour les assistants de code travaillant sur ce dépôt.

## Projet

**Back-office GoodFood** (React 19, TypeScript, Vite, Mantine) pour les franchisés et les
administrateurs. Il consomme les routes `/v1/back-office/...` du microservice **Catalogue**
(dépôt `GoodFoodTeam2/catalogue`, Swagger sur <http://localhost:3000/docs>).
Lancement et variables d'environnement : [README.md](README.md).

## Règles de travail

- Gitflow strict (voir [CONTRIBUTING.md](CONTRIBUTING.md)) : partir de `develop`,
  créer `feature/<sujet>`, ouvrir une PR vers `develop`. Ne jamais commiter sur `main` ou `develop`.
- Commits au format Conventional Commits, en français.
- Documentation, textes de l'interface et messages en français ; code (identifiants) en anglais.
- Avant de proposer une PR : `npm run lint`, `npm run format:check`, `npm run typecheck`,
  `npm run test`, `npm run build`.

## Conventions de code

- Appels API : toujours des URL relatives `/v1/...` (proxy Vite en dev, Kong en prod).
- Types de l'API générés depuis le Swagger (`npm run api:types`), jamais écrits à la main.
- Données serveur via TanStack Query ; formulaires via React Hook Form + schéma Zod.
- Prix manipulés en **centimes** côté API, affichés et saisis en euros dans l'interface.
- Authentification **provisoire** (JWT collé en dev) : la garder isolée pour pouvoir la
  remplacer quand le service Auth sera prêt.
