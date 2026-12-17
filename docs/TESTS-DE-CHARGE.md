# Tests de charge du back-office

Vérifier que le back-office reste utilisable quand beaucoup de franchisés et
d'administrateurs l'utilisent en même temps, et que la passerelle protège les services
en cas de rafale. Scénarios k6 dans `load/`, commandes dans le [README](../README.md#tests-de-charge).

## Ce qui est simulé

Un utilisateur virtuel = un écran du back-office ouvert. Il enchaîne les écrans avec 1 à
3 s de lecture entre deux, et chaque écran envoie ses appels en parallèle, comme le
navigateur :

| Écran            | Part | Appels (via Kong)                                                              |
| ---------------- | ---- | ------------------------------------------------------------------------------ |
| Suivi en cuisine | 35 % | 2 listes de commandes (Commande)                                               |
| Livraisons       | 20 % | liste + 3 comptages (Livraison)                                                |
| Tableau de bord  | 15 % | 2 activités, préférences, meilleurs produits (Reporting)                       |
| Stocks           | 10 % | ingrédients, fournisseurs (Catalogue) ; 1 fois sur 5, mise à jour d'un stock   |
| Menu & Produits  | 10 % | catégories, produits (Catalogue) ; 1 fois sur 5, interrupteur de disponibilité |
| Statistiques     | 10 % | 2 activités, restaurants, 50 produits (Reporting)                              |

Un utilisateur sur cinq est administrateur : tableau de bord et statistiques tous
restaurants confondus, et suivi en cuisine d'un restaurant.

Les écritures réécrivent la valeur actuelle (stock, disponibilité) : elles passent par
toute la chaîne (Kong, validation, base) sans modifier les données de démonstration.

Les connexions étant limitées par Kong (10 par minute et par IP), chaque test se connecte
une seule fois et partage le jeton entre utilisateurs virtuels.

## Profils

| Profil   | Charge                                        | But                             |
| -------- | --------------------------------------------- | ------------------------------- |
| `smoke`  | 2 utilisateurs, 30 s                          | Les scénarios fonctionnent      |
| `load`   | 30 utilisateurs pendant 2 min                 | Service du midi attendu         |
| `stress` | montée à 100 utilisateurs                     | Marge au-delà de l'attendu      |
| `spike`  | 5 → 150 utilisateurs en 10 s, puis retour à 5 | Rush soudain, puis récupération |

## Critères de réussite

- moins de 1 % de requêtes en erreur, et **aucune** réponse 5xx ;
- 95 % des requêtes en moins de 800 ms, 99 % en moins de 2 s ;
- 95 % des écrans complets en moins de 1 s (1,5 s pour les statistiques) ;
- plus de 99 % des contrôles réussis (statut 200 et corps JSON).

Le test des limites (`load:limits`) envoie 30 tentatives de connexion (adresse
inexistante : aucun compte verrouillé) et 60 commandes au corps invalide (aucune
commande créée). Il réussit si Kong répond 429 avec `Retry-After` au-delà des quotas
(10 connexions par minute et par IP, 30 écritures de commande par minute et par
utilisateur) et si aucune réponse n'est en 5xx.

## Limites de la mesure

La stack locale fait tourner une quinzaine de conteneurs sur un seul poste, avec k6 sur
la même machine : les chiffres donnent un ordre de grandeur et permettent de repérer
erreurs et dégradations, pas de dimensionner la production. À relancer sur un
environnement d'intégration hébergé quand il existera (`BASE_URL`).

## Derniers résultats

15 décembre 2026, stack locale (Docker Desktop, machine virtuelle de 8 CPU et 7,6 Gio),
données de `npm run stack:seed`, k6 1.4.2.

| Profil   | Utilisateurs max | Requêtes | Débit     | Erreurs | 5xx | p95 requête | p99 requête | p95 écran | Résultat |
| -------- | ---------------- | -------- | --------- | ------- | --- | ----------- | ----------- | --------- | -------- |
| `smoke`  | 2                | 24       | 0,8 req/s | 0 %     | 0   | 47 ms       | 115 ms      | 36 ms     | réussi   |
| `load`   | 30               | 7 576    | 33 req/s  | 0 %     | 0   | 17 ms       | 26 ms       | 20 ms     | réussi   |
| `stress` | 100              | 20 554   | 82 req/s  | 0 %     | 0   | 12 ms       | 275 ms      | 15 ms     | réussi   |
| `spike`  | 150              | 12 090   | 118 req/s | 0 %     | 0   | 8 ms        | 15 ms       | 10 ms     | réussi   |

Test des limites : réussi. Après 10 tentatives de connexion, Kong répond 429 (20 sur 30) ; après 30 écritures de commande, 429 (30 sur 60). Chaque 429 porte `Retry-After`,
aucune réponse 5xx, aucune commande créée.

Aucune dégradation sous charge : la latence reste stable de 2 à 150 utilisateurs, sans
erreur ni réponse 5xx, et le système encaisse le pic sans délai de récupération.

### Point d'attention : gels de l'environnement local

Deux maxima aberrants : 22 s pendant `load` et 39,6 s pendant `stress`, quelques
requêtes à chaque fois. Les journaux montrent que **toute la machine virtuelle Docker
s'est figée** : pendant ces secondes, aucun conteneur ne journalise rien (Kong, qui
vérifie la santé des services toutes les 5 s, compris), et Kong ne reçoit plus aucune
requête alors que k6 en envoie en continu. À la reprise, les services répondent en
moins de 300 ms. Ce n'est donc pas un service qui sature, mais le poste (mémoire de la
machine virtuelle à 60 %, autres conteneurs en cours d'exécution).

Juste après un gel, le contrôle de santé de la Commande répond 503 quelques secondes
(reconnexion à ses dépendances) ; aucun client ne l'a reçu.

À confirmer sur un environnement d'intégration hébergé : si ces pauses y apparaissent
aussi, regarder la reconnexion des services à MongoDB et RabbitMQ.
