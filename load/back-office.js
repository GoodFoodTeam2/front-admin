// Charge du back-office : franchisés (et quelques administrateurs) qui naviguent entre les
// écrans pendant un service. Chaque écran envoie ses appels en parallèle, comme le navigateur.
//
//   npm run load:smoke | load:test | load:stress | load:spike
import http from 'k6/http';
import { sleep } from 'k6';
import { Trend } from 'k6/metrics';
import { ACCOUNTS, BASE_URL, login, profile } from './lib/config.js';
import { expectOk, THRESHOLDS } from './lib/checks.js';

const { name: profileName, stages } = profile();

export const options = {
  scenarios: {
    back_office: { executor: 'ramping-vus', startVUs: 0, stages },
  },
  thresholds: THRESHOLDS,
  summaryTrendStats: ['avg', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
  tags: { profile: profileName },
};

/** Temps d'affichage d'un écran complet (tous ses appels terminés). */
const pageDuration = new Trend('page_duration', true);

function day(offset = 0) {
  const date = new Date(Date.now() + offset * 86_400_000);
  return date.toISOString().slice(0, 10);
}

export function setup() {
  const franchise = login(ACCOUNTS.franchise);
  const admin = login(ACCOUNTS.admin);
  const restaurantId = franchise.claims.restaurant_id;
  const auth = { headers: { Authorization: `Bearer ${franchise.token}` } };

  // Cibles des écritures sans effet (on réécrit la valeur actuelle).
  const products = http
    .get(
      `${BASE_URL}/catalogue/v1/back-office/restaurants/${restaurantId}/products`,
      auth,
    )
    .json();
  const ingredients = http
    .get(
      `${BASE_URL}/catalogue/v1/back-office/restaurants/${restaurantId}/ingredients`,
      auth,
    )
    .json();

  return {
    franchiseToken: franchise.token,
    adminToken: admin.token,
    restaurantId,
    products: products.map(({ id, isAvailable }) => ({ id, isAvailable })),
    ingredients: ingredients.map(({ id, stockQuantity, supplier }) => ({
      id,
      stockQuantity,
      supplierId: supplier.id,
    })),
  };
}

function get(path, token, page, name) {
  return {
    method: 'GET',
    url: `${BASE_URL}${path}`,
    params: {
      headers: { Authorization: `Bearer ${token}` },
      tags: { name, page },
    },
  };
}

/** Ouvre un écran : ses appels en parallèle, puis vérification de chaque réponse. */
function openPage(page, requests) {
  const started = Date.now();
  const responses = http.batch(requests);
  pageDuration.add(Date.now() - started, { page });
  responses.forEach((response, index) =>
    expectOk(response, requests[index].params.tags.name),
  );
  return responses;
}

function pages(data, token, restaurantId) {
  const catalogue = `/catalogue/v1/back-office/restaurants/${restaurantId}`;
  const orders = `/order/v1/back-office/restaurants/${restaurantId}/orders`;
  const deliveries = `/delivery/v1/back-office/restaurants/${restaurantId}/deliveries`;
  const scope = restaurantId ? `&restaurantId=${restaurantId}` : '';
  const today = day();
  const monthAgo = day(-29);

  return {
    dashboard: () =>
      openPage('dashboard', [
        get(
          `/reporting/v1/statistics/activity?from=${day(-1)}&to=${today}&period=day${scope}`,
          token,
          'dashboard',
          'GET reporting activity',
        ),
        get(
          `/reporting/v1/statistics/activity?from=${monthAgo}&to=${today}&period=day${scope}`,
          token,
          'dashboard',
          'GET reporting activity',
        ),
        get(
          `/reporting/v1/insights/preferences?from=${today}&to=${today}${scope}`,
          token,
          'dashboard',
          'GET reporting preferences',
        ),
        get(
          `/reporting/v1/insights/products?from=${monthAgo}&to=${today}&limit=5${scope}`,
          token,
          'dashboard',
          'GET reporting products',
        ),
      ]),
    statistics: () =>
      openPage('statistics', [
        get(
          `/reporting/v1/statistics/activity?from=${day(-89)}&to=${today}&period=week${scope}`,
          token,
          'statistics',
          'GET reporting activity',
        ),
        get(
          `/reporting/v1/statistics/activity?from=${day(-179)}&to=${day(-90)}&period=week${scope}`,
          token,
          'statistics',
          'GET reporting activity',
        ),
        get(
          `/reporting/v1/statistics/restaurants?from=${day(-89)}&to=${today}`,
          token,
          'statistics',
          'GET reporting restaurants',
        ),
        get(
          `/reporting/v1/insights/products?from=${day(-89)}&to=${today}&limit=50${scope}`,
          token,
          'statistics',
          'GET reporting products',
        ),
      ]),
    kitchen: () =>
      openPage('kitchen', [
        get(
          `${orders}?page=1&limit=100&status=paid&status=preparing`,
          token,
          'kitchen',
          'GET orders (cuisine)',
        ),
        get(
          `${orders}?page=1&limit=100&status=completed`,
          token,
          'kitchen',
          'GET orders (prêtes)',
        ),
      ]),
    deliveries: () =>
      openPage('deliveries', [
        get(
          `${deliveries}?page=1&limit=20&status=scheduled&status=preparing&status=ready&status=in_delivery`,
          token,
          'deliveries',
          'GET deliveries',
        ),
        get(
          `${deliveries}?page=1&limit=1&status=scheduled&status=preparing&status=ready&assigned=false`,
          token,
          'deliveries',
          'GET deliveries (compte)',
        ),
        get(
          `${deliveries}?page=1&limit=1&status=in_delivery`,
          token,
          'deliveries',
          'GET deliveries (compte)',
        ),
        get(
          `${deliveries}?page=1&limit=1&late=true`,
          token,
          'deliveries',
          'GET deliveries (compte)',
        ),
      ]),
    stocks: () => {
      openPage('stocks', [
        get(`${catalogue}/ingredients`, token, 'stocks', 'GET ingredients'),
        get(`${catalogue}/suppliers`, token, 'stocks', 'GET suppliers'),
      ]);
      // Une fois sur cinq, mise à jour d'un stock (à sa valeur actuelle : sans effet).
      const ingredient = pick(data.ingredients);
      if (ingredient && Math.random() < 0.2) {
        expectOk(
          http.patch(
            `${BASE_URL}${catalogue}/suppliers/${ingredient.supplierId}/ingredients/${ingredient.id}`,
            JSON.stringify({ stockQuantity: ingredient.stockQuantity }),
            write(token, 'stocks', 'PATCH ingredient'),
          ),
          'PATCH ingredient',
        );
      }
    },
    menu: () => {
      openPage('menu', [
        get(`${catalogue}/categories`, token, 'menu', 'GET categories'),
        get(`${catalogue}/products`, token, 'menu', 'GET products'),
      ]);
      // Une fois sur cinq, interrupteur de disponibilité (valeur actuelle : sans effet).
      const product = pick(data.products);
      if (product && Math.random() < 0.2) {
        expectOk(
          http.patch(
            `${BASE_URL}${catalogue}/products/${product.id}`,
            JSON.stringify({ isAvailable: product.isAvailable }),
            write(token, 'menu', 'PATCH product'),
          ),
          'PATCH product',
        );
      }
    },
  };
}

function write(token, page, name) {
  return {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    tags: { name, page },
  };
}

function pick(items) {
  return items[Math.floor(Math.random() * items.length)];
}

/** Écran suivant, au hasard selon l'usage : la cuisine est la plus consultée. */
const FRANCHISE_JOURNEY = [
  ['kitchen', 35],
  ['deliveries', 20],
  ['dashboard', 15],
  ['stocks', 10],
  ['menu', 10],
  ['statistics', 10],
];
const ADMIN_JOURNEY = [
  ['dashboard', 40],
  ['statistics', 40],
  ['kitchen', 20],
];

function choose(journey) {
  let roll = Math.random() * 100;
  for (const [page, weight] of journey) {
    roll -= weight;
    if (roll < 0) return page;
  }
  return journey[0][0];
}

export default function (data) {
  // Un utilisateur virtuel sur cinq est administrateur, tous restaurants confondus.
  const isAdmin = __VU % 5 === 0;
  if (isAdmin) {
    const page = choose(ADMIN_JOURNEY);
    const restaurantId = page === 'kitchen' ? data.restaurantId : '';
    pages(data, data.adminToken, restaurantId)[page]();
  } else {
    pages(data, data.franchiseToken, data.restaurantId)[
      choose(FRANCHISE_JOURNEY)
    ]();
  }
  // Temps de lecture de l'écran avant le suivant.
  sleep(1 + Math.random() * 2);
}
