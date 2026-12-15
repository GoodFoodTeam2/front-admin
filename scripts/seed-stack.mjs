#!/usr/bin/env node
// Données de démonstration de l'environnement local (npm run stack:seed), rejouable.
//
// 1. Carte du Catalogue : seed du dépôt catalogue (10 restaurants, produits, fournisseurs).
// 2. Comptes de l'Auth : un administrateur, un franchisé (restaurant « Le Comptoir
//    d'Oberkampf ») et un client. Inscription par l'API, puis rôle attribué en base comme le
//    décrit le README du dépôt auth (le premier administrateur est créé à la main).
// 3. Le franchisé devient propriétaire de son restaurant dans le Catalogue.
// 4. Commandes passées par le client et payées (prestataire simulé de la Commande), pour
//    alimenter le suivi des commandes, les livraisons et les statistiques.
//
// Tout passe par Kong (http://localhost:8000), sauf les commandes SQL et le seed du Catalogue.

import { execFileSync } from 'node:child_process';
import { createHmac, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const COMPOSE = [
  'compose',
  '--env-file',
  'infra/.env',
  '-f',
  'infra/docker-compose.yml',
];
const ENV = Object.fromEntries(
  readFileSync(join(ROOT, 'infra', '.env'), 'utf8')
    .split('\n')
    .filter((line) => line && !line.startsWith('#') && line.includes('='))
    .map((line) => [
      line.slice(0, line.indexOf('=')),
      line.slice(line.indexOf('=') + 1),
    ]),
);
const KONG = `http://localhost:${ENV.KONG_EXPOSED_PORT ?? 8000}`;

const { values: options } = parseArgs({
  options: {
    orders: { type: 'string', default: '24' },
    'skip-catalogue': { type: 'boolean', default: false },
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

function step(message) {
  console.log(`\x1b[1;33m▸ ${message}\x1b[0m`);
}

function docker(args, input) {
  return execFileSync('docker', [...COMPOSE, ...args], {
    cwd: ROOT,
    encoding: 'utf8',
    input,
    stdio:
      input === undefined
        ? ['ignore', 'pipe', 'inherit']
        : ['pipe', 'pipe', 'inherit'],
  });
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function http(
  method,
  path,
  { token, body, expected = [200, 201, 204] } = {},
) {
  for (let attempt = 0; ; attempt += 1) {
    const response = await fetch(`${KONG}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    // Limite de débit de Kong (écritures sous /auth/ : 10 par minute et par adresse IP)
    if (response.status === 429 && attempt < 3) {
      const wait = Number(response.headers.get('Retry-After') ?? 30);
      console.log(`  limite de débit atteinte, nouvel essai dans ${wait} s`);
      await sleep(wait * 1000);
      continue;
    }
    const text = await response.text();
    const data = text ? JSON.parse(text) : undefined;
    if (!expected.includes(response.status)) {
      throw new Error(`${method} ${path} → ${response.status} ${text}`);
    }
    return { status: response.status, data };
  }
}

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

async function login(account) {
  const { data } = await http('POST', '/auth/api/auth/login', {
    body: { email: account.email, password: account.password },
  });
  return data.accessToken;
}

function pick(items, count) {
  return [...items].sort(() => Math.random() - 0.5).slice(0, count);
}

/** Choix obligatoires d'un produit : le premier choix de chaque option à sélection minimale. */
async function requiredChoices(slug, productId) {
  const { data } = await http(
    'GET',
    `/catalogue/v1/restaurants/${slug}/products/${productId}`,
  );
  return (data.options ?? [])
    .filter((option) => option.minSelections > 0)
    .flatMap((option) =>
      option.choices.slice(0, option.minSelections).map((choice) => choice.id),
    );
}

function signWebhook(payload) {
  return createHmac('sha256', 'dev-webhook-secret')
    .update(payload)
    .digest('hex');
}

async function payOrder(clientToken, orderId) {
  const { data: payment } = await http(
    'POST',
    `/order/v1/orders/${orderId}/payments`,
    {
      token: clientToken,
    },
  );
  const payload = JSON.stringify({
    id: `fake_evt_${randomUUID()}`,
    type: 'payment.succeeded',
    providerPaymentId: `fake_pi_${payment.id}`,
  });
  const response = await fetch(`${KONG}/order/v1/payments/webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-fake-signature': signWebhook(payload),
    },
    body: payload,
  });
  if (!response.ok)
    throw new Error(`Webhook de paiement refusé : ${response.status}`);
}

async function placeOrders(clientToken, restaurants, count) {
  const placed = [];
  for (let index = 0; index < count; index += 1) {
    // Deux commandes sur trois pour le restaurant du franchisé
    const restaurant =
      index % 3 === 2
        ? restaurants[1 + (index % (restaurants.length - 1))]
        : restaurants[0];
    const { data: products } = await http(
      'GET',
      `/catalogue/v1/restaurants/${restaurant.slug}/products`,
      { expected: [200] },
    );
    const available = (products.items ?? products).filter(
      (product) => product.isAvailable !== false,
    );
    if (available.length === 0) continue;

    await http('DELETE', '/order/v1/cart', {
      token: clientToken,
      expected: [200, 204],
    });
    for (const product of pick(available, 1 + Math.floor(Math.random() * 3))) {
      await http('POST', '/order/v1/cart/items', {
        token: clientToken,
        body: {
          restaurantId: restaurant.id,
          productId: product.id,
          quantity: 2 + Math.floor(Math.random() * 2),
          choiceIds: await requiredChoices(restaurant.slug, product.id),
        },
      });
    }

    try {
      const { data: order } = await http('POST', '/order/v1/orders', {
        token: clientToken,
        body: {
          customer: {
            firstName: ACCOUNTS.client.firstName,
            lastName: ACCOUNTS.client.lastName,
            email: ACCOUNTS.client.email,
            phone: '+33612345678',
          },
          shippingAddress: {
            line1: `${10 + index} rue de la Roquette`,
            postalCode: '75011',
            city: 'Paris',
            countryIsoCode: 'FR',
          },
        },
      });
      // Une commande sur six reste en attente de paiement
      if (index % 6 !== 5) await payOrder(clientToken, order.id);
      placed.push({ ...order, restaurantId: restaurant.id });
      process.stdout.write('.');
    } catch (error) {
      console.log(
        `\n  commande ignorée (${restaurant.name}) : ${error.message}`,
      );
    }
  }
  console.log(`\n  ${placed.length} commandes passées`);
  return placed;
}

async function advanceOrders(franchiseToken, restaurantId, orders) {
  // Le franchisé prend en charge une partie des commandes payées et en termine certaines
  const paid = orders.filter(
    (order, index) => order.restaurantId === restaurantId && index % 6 !== 5,
  );
  for (const [index, order] of paid.entries()) {
    if (index % 3 === 0) continue;
    const base = `/order/v1/back-office/restaurants/${restaurantId}/orders/${order.id}/status`;
    await http('PATCH', base, {
      token: franchiseToken,
      body: { status: 'preparing' },
      expected: [200, 409, 422],
    });
    if (index % 3 === 2) {
      await http('PATCH', base, {
        token: franchiseToken,
        body: { status: 'completed' },
        expected: [200, 409, 422],
      });
    }
  }
}

async function main() {
  if (!options['skip-catalogue']) {
    step('Carte du Catalogue (seed du dépôt catalogue)');
    docker(['exec', '-T', 'catalogue', 'npm', 'run', 'seed', '--silent']);
  }

  step('Comptes de démonstration (Auth)');
  const adminId = await register(ACCOUNTS.admin);
  const franchiseId = await register(ACCOUNTS.franchise);
  await register(ACCOUNTS.client);

  const { data: publicRestaurants } = await http(
    'GET',
    '/catalogue/v1/restaurants?limit=50',
  );
  const restaurants = (publicRestaurants.items ?? publicRestaurants).map(
    (item) => ({
      id: item.id,
      slug: item.slug,
      name: item.name,
    }),
  );
  const franchiseRestaurant = restaurants.find(
    (item) => item.slug === FRANCHISE_RESTAURANT_SLUG,
  );
  if (!franchiseRestaurant)
    throw new Error(`Restaurant absent du seed : ${FRANCHISE_RESTAURANT_SLUG}`);

  assignRole(adminId, 'Admin', null);
  assignRole(franchiseId, 'Franchise', franchiseRestaurant.id);
  console.log(`  rôles attribués (franchisé : ${franchiseRestaurant.name})`);

  step('Propriétaire du restaurant du franchisé (Catalogue)');
  const adminToken = await login(ACCOUNTS.admin);
  await http(
    'PATCH',
    `/catalogue/v1/back-office/restaurants/${franchiseRestaurant.id}`,
    {
      token: adminToken,
      body: { ownerUserId: franchiseId },
    },
  );

  const orderCount = Number(options.orders);
  if (orderCount > 0) {
    step(`Commandes de démonstration (${orderCount})`);
    const clientToken = await login(ACCOUNTS.client);
    const ordered = [
      franchiseRestaurant,
      ...restaurants.filter((item) => item !== franchiseRestaurant),
    ];
    const orders = await placeOrders(clientToken, ordered, orderCount);
    const franchiseToken = await login(ACCOUNTS.franchise);
    await advanceOrders(franchiseToken, franchiseRestaurant.id, orders);
  }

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
