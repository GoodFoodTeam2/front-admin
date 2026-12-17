// Configuration commune des tests de charge (k6). Cible : Kong, comme le back-office.
import http from 'k6/http';
import { check, fail } from 'k6';
import encoding from 'k6/encoding';

/** Kong vu depuis le réseau Docker de la stack locale (scripts/load-test.sh). */
export const BASE_URL = __ENV.BASE_URL || 'http://kong:8000';

/** Comptes créés par `npm run stack:seed` (mots de passe de développement uniquement). */
export const ACCOUNTS = {
  franchise: {
    email: __ENV.FRANCHISE_EMAIL || 'franchise@goodfood.local',
    password: __ENV.FRANCHISE_PASSWORD || 'GoodFood-Franchise-2026',
  },
  admin: {
    email: __ENV.ADMIN_EMAIL || 'admin@goodfood.local',
    password: __ENV.ADMIN_PASSWORD || 'GoodFood-Admin-2026',
  },
  client: {
    email: __ENV.CLIENT_EMAIL || 'client@goodfood.local',
    password: __ENV.CLIENT_PASSWORD || 'GoodFood-Client-2026',
  },
};

/**
 * Profils de charge. Les connexions étant limitées par Kong (10 par minute et par IP),
 * chaque test se connecte une seule fois (setup) et partage le jeton entre utilisateurs
 * virtuels : la charge porte sur les lectures et écritures du back-office.
 */
export const PROFILES = {
  // Vérifie que les scénarios fonctionnent : 2 utilisateurs, 30 s.
  smoke: [{ duration: '30s', target: 2 }],
  // Charge attendue : un service du midi, 30 écrans ouverts en même temps.
  load: [
    { duration: '1m', target: 30 },
    { duration: '2m', target: 30 },
    { duration: '30s', target: 0 },
  ],
  // Au-delà de l'attendu : jusqu'à 100 utilisateurs simultanés.
  stress: [
    { duration: '1m', target: 50 },
    { duration: '1m', target: 100 },
    { duration: '1m', target: 100 },
    { duration: '30s', target: 0 },
  ],
  // Pic soudain (rush) puis retour au calme : le système doit encaisser et récupérer.
  spike: [
    { duration: '10s', target: 5 },
    { duration: '10s', target: 150 },
    { duration: '40s', target: 150 },
    { duration: '10s', target: 5 },
    { duration: '30s', target: 5 },
  ],
};

export function profile() {
  const name = __ENV.PROFILE || 'smoke';
  const stages = PROFILES[name];
  if (!stages)
    fail(`Profil inconnu : ${name} (${Object.keys(PROFILES).join(', ')})`);
  return { name, stages };
}

/** Connexion par le service Auth : renvoie le jeton d'accès et ses claims. */
export function login(account) {
  const response = http.post(
    `${BASE_URL}/auth/api/auth/login`,
    JSON.stringify({ email: account.email, password: account.password }),
    {
      headers: { 'Content-Type': 'application/json' },
      tags: { name: 'POST /auth/login' },
    },
  );
  if (!check(response, { 'connexion acceptée': (r) => r.status === 200 })) {
    fail(
      `Connexion impossible pour ${account.email} (HTTP ${response.status}). ` +
        'La stack est-elle lancée et alimentée (npm run stack:seed) ? ' +
        'Après un test des limites, attendre une minute.',
    );
  }
  const accessToken = response.json('accessToken');
  const payload = JSON.parse(
    encoding.b64decode(accessToken.split('.')[1], 'rawurl', 's'),
  );
  return { token: accessToken, claims: payload };
}
