import {
  getSession,
  saveSession,
  sessionFromTokens,
  type Session,
  type TokenResponse,
} from '../auth/session';
import { ApiError } from './errors';

/**
 * Client HTTP unique vers l'API Gateway (Kong).
 *
 * Les chemins sont relatifs et préfixés par le service (`/catalogue/v1/...`,
 * `/order/v1/...`) : proxy Vite en développement, Kong en production (même origine ou
 * `VITE_API_BASE_URL`). Le jeton d'accès est ajouté dans `Authorization`, renouvelé avant
 * expiration ou une fois sur un `401`, sans boucle (fiche d'intégration des fronts).
 */

type QueryValue = string | number | boolean | null | undefined;
export type Query = Record<string, QueryValue | QueryValue[]>;

export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  query?: Query;
  body?: unknown;
  /** Ajouter le jeton d'accès (vrai par défaut). */
  auth?: boolean;
  signal?: AbortSignal;
};

const BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? '';
/** Renouveler le jeton s'il expire dans moins de 30 s. */
const REFRESH_MARGIN_MS = 30_000;

export function buildUrl(path: string, query?: Query): string {
  const params = new URLSearchParams();
  for (const [key, raw] of Object.entries(query ?? {})) {
    const values = Array.isArray(raw) ? raw : [raw];
    for (const value of values) {
      if (value !== undefined && value !== null && value !== '') {
        params.append(key, String(value));
      }
    }
  }
  const search = params.toString();
  return `${BASE_URL}${path}${search ? `?${search}` : ''}`;
}

let refreshing: Promise<Session | null> | null = null;

async function requestRefresh(refreshToken: string): Promise<Session | null> {
  try {
    const response = await fetch(buildUrl('/auth/api/auth/refresh'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ refreshToken }),
    });
    if (!response.ok) return null;
    return sessionFromTokens((await response.json()) as TokenResponse);
  } catch {
    return null;
  }
}

/** Renouvelle la session (un seul appel à la fois) ; la vide en cas d'échec. */
export function refreshSession(): Promise<Session | null> {
  const current = getSession();
  if (!current) return Promise.resolve(null);
  refreshing ??= requestRefresh(current.refreshToken).then((session) => {
    saveSession(session);
    refreshing = null;
    return session;
  });
  return refreshing;
}

async function validAccessToken(): Promise<string | null> {
  const session = getSession();
  if (!session) return null;
  if (session.accessTokenExpiresAt - Date.now() > REFRESH_MARGIN_MS) {
    return session.accessToken;
  }
  return (await refreshSession())?.accessToken ?? null;
}

async function send(
  path: string,
  options: RequestOptions,
  token: string | null,
): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  const isForm = options.body instanceof FormData;
  if (options.body !== undefined && !isForm)
    headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    return await fetch(buildUrl(path, options.query), {
      method: options.method ?? 'GET',
      headers,
      body:
        options.body === undefined
          ? undefined
          : isForm
            ? (options.body as FormData)
            : JSON.stringify(options.body),
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError')
      throw error;
    throw ApiError.network();
  }
}

async function parseBody(response: Response): Promise<unknown> {
  if (response.status === 204) return undefined;
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const withAuth = options.auth ?? true;
  let token = withAuth ? await validAccessToken() : null;
  let response = await send(path, options, token);

  if (response.status === 401 && withAuth && token) {
    token = (await refreshSession())?.accessToken ?? null;
    if (token) response = await send(path, options, token);
  }

  const body = await parseBody(response);
  if (!response.ok) throw ApiError.fromResponse(response, body);
  return body as T;
}

export const api = {
  get: <T>(path: string, query?: Query, signal?: AbortSignal) =>
    apiRequest<T>(path, { query, signal }),
  post: <T>(path: string, body?: unknown) =>
    apiRequest<T>(path, { method: 'POST', body }),
  put: <T>(path: string, body?: unknown) =>
    apiRequest<T>(path, { method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown) =>
    apiRequest<T>(path, { method: 'PATCH', body }),
  delete: <T = void>(path: string) => apiRequest<T>(path, { method: 'DELETE' }),
};
