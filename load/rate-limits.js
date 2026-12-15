// Protections de Kong sous rafale : au-delà du quota, réponses 429 propres (avec
// Retry-After), jamais d'erreur 5xx, et aucune donnée créée.
//
//   npm run load:limits     (attendre une minute avant de relancer un autre test :
//                            le quota de connexions de l'IP du conteneur est épuisé)
import http from 'k6/http';
import { check } from 'k6';
import { Counter } from 'k6/metrics';
import { ACCOUNTS, BASE_URL, login } from './lib/config.js';
import { serverErrors } from './lib/checks.js';

/** Quotas configurés dans Kong (dépôt gateway, kong.yml). */
const LOGIN_PER_MINUTE = 10;
const ORDER_WRITES_PER_MINUTE = 30;

export const options = {
  scenarios: {
    // Essais de mots de passe en masse, sur une adresse qui n'existe pas (aucun compte
    // réel n'est verrouillé).
    login_burst: {
      executor: 'shared-iterations',
      exec: 'loginBurst',
      vus: 10,
      iterations: 30,
      startTime: '0s',
    },
    // Client qui envoie des commandes en rafale (corps invalide : refusées avant toute
    // création).
    order_burst: {
      executor: 'shared-iterations',
      exec: 'orderBurst',
      vus: 10,
      iterations: 60,
      startTime: '0s',
    },
  },
  thresholds: {
    server_errors: ['count==0'],
    checks: ['rate==1'],
    login_throttled: ['count>=10'],
    orders_throttled: ['count>=20'],
  },
};

const loginThrottled = new Counter('login_throttled');
const ordersThrottled = new Counter('orders_throttled');

export function setup() {
  // Une connexion (sur le quota de 10) pour obtenir un jeton client.
  return { clientToken: login(ACCOUNTS.client).token };
}

function track(response) {
  if (response.status >= 500) serverErrors.add(1);
}

export function loginBurst() {
  const response = http.post(
    `${BASE_URL}/auth/api/auth/login`,
    JSON.stringify({
      email: 'charge-inexistant@goodfood.local',
      password: 'mauvais-mot-de-passe',
    }),
    {
      headers: { 'Content-Type': 'application/json' },
      tags: { name: 'POST /auth/login (rafale)' },
      responseCallback: http.expectedStatuses(400, 401, 429),
    },
  );
  track(response);
  if (response.status === 429) loginThrottled.add(1);
  check(response, {
    'connexion : refusée (401) ou freinée (429)': (r) =>
      [400, 401, 429].includes(r.status),
    'connexion : 429 avec Retry-After': (r) =>
      r.status !== 429 || Number(r.headers['Retry-After']) > 0,
  });
}

export function orderBurst(data) {
  const response = http.post(`${BASE_URL}/order/v1/orders`, '{}', {
    headers: {
      Authorization: `Bearer ${data.clientToken}`,
      'Content-Type': 'application/json',
    },
    tags: { name: 'POST /order/orders (rafale)' },
    responseCallback: http.expectedStatuses(400, 422, 429),
  });
  track(response);
  if (response.status === 429) ordersThrottled.add(1);
  check(response, {
    'commande : refusée (400/422) ou freinée (429)': (r) =>
      [400, 422, 429].includes(r.status),
    'commande : 429 avec Retry-After': (r) =>
      r.status !== 429 || Number(r.headers['Retry-After']) > 0,
  });
}

export function teardown() {
  console.log(
    `Quotas attendus : ${LOGIN_PER_MINUTE} connexions/min par IP, ` +
      `${ORDER_WRITES_PER_MINUTE} écritures de commande/min par utilisateur.`,
  );
}
