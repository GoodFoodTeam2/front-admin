/**
 * Session de l'utilisateur : jetons du service Auth et identité lue dans le jeton d'accès.
 *
 * Isolé du reste de l'application : les composants passent par `useAuth()`, le client HTTP
 * par `getSession()` / `saveSession()`. Changer de mode de stockage ne touche que ce fichier.
 */

export const ROLES = [
  'Client',
  'Franchise',
  'Admin',
  'Courier',
  'InternalService',
] as const;
export type Role = (typeof ROLES)[number];

/** Rôles autorisés dans le back-office. */
export const BACK_OFFICE_ROLES: readonly Role[] = ['Franchise', 'Admin'];

export type User = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  /** Restaurant dont le franchisé a la charge (absent pour un administrateur). */
  restaurantId: string | null;
};

export type Session = {
  accessToken: string;
  refreshToken: string;
  /** Expiration du jeton d'accès (ms depuis l'époque). */
  accessTokenExpiresAt: number;
  user: User;
};

/** Réponse de `POST /auth/api/auth/login` et `/refresh`. */
export type TokenResponse = {
  tokenType: string;
  accessToken: string;
  accessTokenExpiresAtUtc: string;
  refreshToken: string;
  refreshTokenExpiresAtUtc: string;
};

const STORAGE_KEY = 'goodfood.back-office.session';

type JwtPayload = Record<string, unknown>;

function decodeBase64Url(segment: string): string {
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(
    base64.length + ((4 - (base64.length % 4)) % 4),
    '=',
  );
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/** Lit la charge utile d'un JWT, sans vérifier la signature (vérifiée par Kong et les services). */
export function decodeJwtPayload(token: string): JwtPayload | null {
  const [, payload] = token.split('.');
  if (!payload) return null;
  try {
    const parsed: unknown = JSON.parse(decodeBase64Url(payload));
    return parsed && typeof parsed === 'object' ? (parsed as JwtPayload) : null;
  } catch {
    return null;
  }
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function isRole(value: unknown): value is Role {
  return (
    typeof value === 'string' && (ROLES as readonly string[]).includes(value)
  );
}

/** Identité portée par le jeton d'accès, ou `null` s'il est illisible. */
export function userFromToken(token: string): User | null {
  const payload = decodeJwtPayload(token);
  if (!payload) return null;
  const id = asString(payload.sub);
  const role = payload.role;
  if (!id || !isRole(role)) return null;
  const restaurantId = asString(payload.restaurant_id);
  return {
    id,
    email: asString(payload.email),
    firstName: asString(payload.given_name),
    lastName: asString(payload.family_name),
    role,
    restaurantId: restaurantId || null,
  };
}

export function sessionFromTokens(tokens: TokenResponse): Session | null {
  const user = userFromToken(tokens.accessToken);
  if (!user) return null;
  return {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    accessTokenExpiresAt: Date.parse(tokens.accessTokenExpiresAtUtc),
    user,
  };
}

export function canUseBackOffice(user: User): boolean {
  return BACK_OFFICE_ROLES.includes(user.role);
}

type Listener = (session: Session | null) => void;
const listeners = new Set<Listener>();

export function getSession(): Session | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Session;
    return parsed.accessToken && parsed.refreshToken && parsed.user
      ? parsed
      : null;
  } catch {
    return null;
  }
}

export function saveSession(session: Session | null): void {
  if (session) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } else {
    localStorage.removeItem(STORAGE_KEY);
  }
  listeners.forEach((listener) => listener(session));
}

/** Prévient d'un changement de session (connexion, renouvellement, déconnexion). */
export function subscribeSession(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function displayName(user: User): string {
  const name = `${user.firstName} ${user.lastName}`.trim();
  return name || user.email;
}

export const ROLE_LABELS: Record<Role, string> = {
  Admin: 'Administrateur',
  Franchise: 'Franchisé',
  Client: 'Client',
  Courier: 'Livreur',
  InternalService: 'Service interne',
};
