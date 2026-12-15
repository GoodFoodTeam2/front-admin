// Outils communs du seed de l'environnement local : appels à Kong, conteneurs Docker,
// jetons de développement et tirages pseudo-aléatoires reproductibles.

import { execFileSync } from 'node:child_process';
import { createHmac, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const COMPOSE = [
  'compose',
  '--env-file',
  'infra/.env',
  '-f',
  'infra/docker-compose.yml',
];

export const ENV = Object.fromEntries(
  readFileSync(join(ROOT, 'infra', '.env'), 'utf8')
    .split('\n')
    .filter((line) => line && !line.startsWith('#') && line.includes('='))
    .map((line) => [
      line.slice(0, line.indexOf('=')),
      line.slice(line.indexOf('=') + 1),
    ]),
);
export const KONG = `http://localhost:${ENV.KONG_EXPOSED_PORT ?? 8000}`;

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function step(message) {
  console.log(`\x1b[1;33m▸ ${message}\x1b[0m`);
}

export function docker(args, input, { quiet = false } = {}) {
  return execFileSync('docker', [...COMPOSE, ...args], {
    cwd: ROOT,
    encoding: 'utf8',
    input,
    maxBuffer: 256 * 1024 * 1024,
    stdio: [
      input === undefined ? 'ignore' : 'pipe',
      'pipe',
      quiet ? 'pipe' : 'inherit',
    ],
  });
}

/** Requête SQL sur la base du Catalogue (sortie brute, colonnes séparées par des tabulations). */
export function catalogueSql(query) {
  return docker(
    [
      'exec',
      '-T',
      'catalogue-db',
      'psql',
      '-U',
      'catalogue',
      '-d',
      'catalogue',
      '-At',
      '-F',
      '\t',
      '-v',
      'ON_ERROR_STOP=1',
    ],
    query,
  ).trim();
}

/** Script mongosh exécuté dans la base d'un service (order, delivery ou reporting). */
export function mongo(service, script) {
  return docker([
    'exec',
    '-T',
    `${service}-db`,
    'mongosh',
    '--quiet',
    '--norc',
    service,
    '--eval',
    script,
  ]).trim();
}

/** Appel à Kong ; les réponses 429 (limite de débit) sont rejouées après le délai indiqué. */
export async function http(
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
    if (response.status === 429 && attempt < 5) {
      const wait = Number(response.headers.get('Retry-After') ?? 30);
      await sleep(wait * 1000 + 200);
      continue;
    }
    const text = await response.text();
    const data = text ? JSON.parse(text) : undefined;
    if (!expected.includes(response.status)) {
      const error = new Error(`${method} ${path} → ${response.status} ${text}`);
      error.status = response.status;
      throw error;
    }
    return { status: response.status, data };
  }
}

const base64url = (value) =>
  Buffer.from(JSON.stringify(value)).toString('base64url');

/**
 * Jeton d'accès signé comme ceux du service Auth (clé locale de infra/.env), pour agir au nom
 * des clients, franchisés et livreurs fictifs sans créer leurs comptes.
 */
export function mintToken({
  sub,
  role,
  email,
  firstName,
  lastName,
  restaurantId,
}) {
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    sub,
    jti: randomUUID(),
    email,
    given_name: firstName,
    family_name: lastName,
    role,
    ...(restaurantId ? { restaurant_id: restaurantId } : {}),
    nbf: now - 5,
    iat: now - 5,
    exp: now + 6 * 3600,
    iss: 'GoodFood.Auth',
    aud: 'GoodFood.Services',
  };
  const unsigned = `${base64url({ alg: 'HS256', typ: 'JWT' })}.${base64url(payload)}`;
  const signature = createHmac('sha256', ENV.JWT_SIGNING_KEY)
    .update(unsigned)
    .digest('base64url');
  return `${unsigned}.${signature}`;
}

/** Générateur pseudo-aléatoire reproductible (mulberry32). */
export function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** UUID v4 tiré du générateur reproductible. */
export function uuidFrom(rng) {
  return () => {
    const bytes = Array.from({ length: 16 }, () => Math.floor(rng() * 256));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = bytes
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  };
}

export function pickWeighted(rng, items, weightOf) {
  const total = items.reduce((sum, item) => sum + weightOf(item), 0);
  let threshold = rng() * total;
  for (const item of items) {
    threshold -= weightOf(item);
    if (threshold <= 0) return item;
  }
  return items[items.length - 1];
}

export const between = (rng, min, max) => min + rng() * (max - min);

/** Exécute `task` sur chaque élément, `limit` à la fois. */
export async function pool(items, limit, task) {
  let next = 0;
  const workers = Array.from(
    { length: Math.min(limit, items.length) },
    async () => {
      while (next < items.length) {
        const index = next;
        next += 1;
        await task(items[index], index);
      }
    },
  );
  await Promise.all(workers);
}
