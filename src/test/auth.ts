import { saveSession, type Role, type Session } from '../auth/session';

function base64Url(value: object): string {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/** Jeton au format du service Auth (signature factice : seule la charge utile est lue). */
export function makeToken(payload: Record<string, unknown>): string {
  return `${base64Url({ alg: 'HS256', typ: 'JWT' })}.${base64Url(payload)}.signature`;
}

export const FRANCHISE_RESTAURANT_ID = '01a181e3-dd30-7db8-8a61-f34334033828';

export function makeSession(
  role: Role = 'Admin',
  overrides: Partial<Session> = {},
): Session {
  const restaurantId = role === 'Franchise' ? FRANCHISE_RESTAURANT_ID : null;
  const accessToken = makeToken({
    sub: '0b9f8c3e-1111-4c1a-9e0e-000000000001',
    email: `${role.toLowerCase()}@goodfood.local`,
    given_name: 'Camille',
    family_name: 'Durand',
    role,
    ...(restaurantId ? { restaurant_id: restaurantId } : {}),
  });
  return {
    accessToken,
    refreshToken: 'refresh-token',
    accessTokenExpiresAt: Date.now() + 15 * 60_000,
    user: {
      id: '0b9f8c3e-1111-4c1a-9e0e-000000000001',
      email: `${role.toLowerCase()}@goodfood.local`,
      firstName: 'Camille',
      lastName: 'Durand',
      role,
      restaurantId,
    },
    ...overrides,
  };
}

/** Connecte un utilisateur du rôle donné (session enregistrée). */
export function signIn(
  role: Role = 'Admin',
  overrides: Partial<Session> = {},
): Session {
  const session = makeSession(role, overrides);
  saveSession(session);
  return session;
}
