#!/usr/bin/env node
// Données de démonstration de l'environnement local (npm run stack:seed), rejouable.
//
// 1. Carte du Catalogue : seed du dépôt catalogue (10 restaurants et leurs plats), puis
//    fournisseurs, ingrédients et composition cohérente de chaque plat (scripts/seed/menu.mjs).
// 2. Promotions de développement de la Commande (seed du dépôt order).
// 3. Comptes de l'Auth : un administrateur, un franchisé (restaurant « Le Comptoir
//    d'Oberkampf ») et un client. Inscription par l'API, puis rôle attribué en base comme le
//    décrit le README du dépôt auth (le premier administrateur est créé à la main).
// 4. Historique d'activité des derniers jours : commandes, paiements, préparation, livraisons,
//    remboursements et statistiques (scripts/seed/history.mjs).
// 5. Les plats dont un ingrédient est en rupture sont retirés de la carte.
//
// Tout passe par Kong (http://localhost:8000), sauf les commandes SQL, les seeds des dépôts
// et la datation de l'historique (mongosh).

import { parseArgs } from 'node:util';
import { docker, ENV, http, mintToken, step } from './seed/lib.mjs';
import { seedHistory } from './seed/history.mjs';
import {
  loadMenus,
  loadOpeningHours,
  markSoldOutDishes,
  seedSupplies,
} from './seed/supplies.mjs';

const { values: options } = parseArgs({
  options: {
    days: { type: 'string', default: '31' },
    seed: { type: 'string', default: '2026' },
    'skip-catalogue': { type: 'boolean', default: false },
    'skip-history': { type: 'boolean', default: false },
  },
});

/** Comptes de développement local uniquement (base Docker jetable, jamais en production). */
export const ACCOUNTS = {
  admin: {
    email: 'admin@goodfood.local',
    password: 'GoodFood-Admin-2026',
    firstName: 'Alex',
    lastName: 'Martin',
  },
  franchise: {
    email: 'franchise@goodfood.local',
    password: 'GoodFood-Franchise-2026',
    firstName: 'Camille',
    lastName: 'Durand',
  },
  client: {
    email: 'client@goodfood.local',
    password: 'GoodFood-Client-2026',
    firstName: 'Léa',
    lastName: 'Bernard',
  },
};

/** Restaurant du franchisé (seed du Catalogue). */
const FRANCHISE_RESTAURANT_SLUG = 'le-comptoir-d-oberkampf';

/** Adresse de livraison de la cliente de démonstration (vraie rue, numéro fictif). */
const CLIENT_DETAILS = {
  phone: '+33199000142',
  shippingAddress: {
    line1: '18 rue de la Folie-Méricourt',
    postalCode: '75011',
    city: 'Paris',
    countryIsoCode: 'FR',
    instructions: 'Digicode 2741B, 4e étage droite',
  },
};

function sql(query) {
  return docker([
    'exec',
    '-T',
    'auth-db',
    '/opt/mssql-tools18/bin/sqlcmd',
    '-C',
    '-I',
    '-h',
    '-1',
    '-W',
    '-S',
    'localhost',
    '-U',
    'sa',
    '-P',
    ENV.SQLSERVER_SA_PASSWORD,
    '-d',
    'GoodFoodAuth',
    '-Q',
    `SET NOCOUNT ON; ${query}`,
  ]).trim();
}

async function register(account) {
  const { status } = await http('POST', '/auth/api/auth/register', {
    body: account,
    expected: [200, 201, 400, 409],
  });
  console.log(
    `  ${account.email} : ${status === 409 || status === 400 ? 'déjà inscrit' : 'inscrit'}`,
  );
  const id = sql(
    `SELECT Id FROM AspNetUsers WHERE NormalizedEmail = UPPER(N'${account.email}');`,
  );
  if (!/^[0-9a-f-]{36}$/i.test(id))
    throw new Error(`Compte introuvable : ${account.email}`);
  return id.toLowerCase();
}

function assignRole(userId, role, restaurantId) {
  sql(`
    DECLARE @UserId uniqueidentifier = '${userId}';
    DECLARE @RoleId uniqueidentifier = (SELECT Id FROM AspNetRoles WHERE NormalizedName = N'${role.toUpperCase()}');
    DELETE FROM AspNetUserRoles WHERE UserId = @UserId;
    INSERT INTO AspNetUserRoles (UserId, RoleId) VALUES (@UserId, @RoleId);
    UPDATE AspNetUsers SET RestaurantId = ${restaurantId ? `'${restaurantId}'` : 'NULL'} WHERE Id = @UserId;
    UPDATE RefreshSessions SET RevokedAtUtc = SYSDATETIMEOFFSET() WHERE UserId = @UserId AND RevokedAtUtc IS NULL;
  `);
}

async function main() {
  if (!options['skip-catalogue']) {
    step('Carte du Catalogue (seed du dépôt catalogue)');
    docker(['exec', '-T', 'catalogue', 'npm', 'run', 'seed', '--silent']);
  }
  step('Promotions de développement (seed du dépôt order)');
  docker(['exec', '-T', 'order', 'npm', 'run', 'seed', '--silent']);

  step('Comptes de démonstration (Auth)');
  const adminId = await register(ACCOUNTS.admin);
  const franchiseId = await register(ACCOUNTS.franchise);
  const clientId = await register(ACCOUNTS.client);

  const restaurants = loadMenus();
  const franchiseRestaurant = restaurants.get(FRANCHISE_RESTAURANT_SLUG);
  if (!franchiseRestaurant) {
    throw new Error(`Restaurant absent du seed : ${FRANCHISE_RESTAURANT_SLUG}`);
  }
  assignRole(adminId, 'Admin', null);
  assignRole(franchiseId, 'Franchise', franchiseRestaurant.id);
  console.log(`  rôles attribués (franchisé : ${franchiseRestaurant.name})`);

  // Jeton de l'administrateur signé localement : évite la limite de débit des connexions
  const adminToken = mintToken({
    sub: adminId,
    role: 'Admin',
    email: ACCOUNTS.admin.email,
    firstName: ACCOUNTS.admin.firstName,
    lastName: ACCOUNTS.admin.lastName,
  });

  step('Propriétaire du restaurant du franchisé (Catalogue)');
  await http(
    'PATCH',
    `/catalogue/v1/back-office/restaurants/${franchiseRestaurant.id}`,
    {
      token: adminToken,
      body: { ownerUserId: franchiseId },
    },
  );

  step('Fournisseurs, ingrédients et composition des plats');
  await seedSupplies(adminToken, restaurants);

  if (!options['skip-history']) {
    const days = Number(options.days);
    step(`Historique d'activité (${days} derniers jours)`);
    await seedHistory({
      restaurants,
      openingHours: loadOpeningHours(),
      adminId,
      franchise: { userId: franchiseId, restaurantId: franchiseRestaurant.id },
      client: {
        id: clientId,
        restaurantSlug: FRANCHISE_RESTAURANT_SLUG,
        customer: {
          firstName: ACCOUNTS.client.firstName,
          lastName: ACCOUNTS.client.lastName,
          email: ACCOUNTS.client.email,
          phone: CLIENT_DETAILS.phone,
        },
        shippingAddress: CLIENT_DETAILS.shippingAddress,
      },
      days,
      seed: Number(options.seed),
    });
  }

  step('Plats en rupture de stock');
  await markSoldOutDishes(adminToken, restaurants);

  step('Terminé. Comptes (mot de passe) :');
  for (const [role, account] of Object.entries(ACCOUNTS)) {
    console.log(
      `  ${role.padEnd(10)} ${account.email.padEnd(28)} ${account.password}`,
    );
  }
}

main().catch((error) => {
  console.error(`\n✗ ${error.message}`);
  process.exit(1);
});
