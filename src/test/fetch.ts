import { vi } from 'vitest';

export type MockRequest = {
  method: string;
  url: URL;
  headers: Headers;
  body: unknown;
};

type Handler = (request: MockRequest) => unknown;

/** Réponse JSON (ou vide) renvoyée par un gestionnaire de `mockFetch`. */
export class MockResponse {
  readonly status: number;
  readonly body: unknown;
  readonly headers: Record<string, string>;

  constructor(
    status: number,
    body?: unknown,
    headers: Record<string, string> = {},
  ) {
    this.status = status;
    this.body = body;
    this.headers = headers;
  }
}

/**
 * Remplace `fetch` : chaque route `"MÉTHODE /chemin"` (sans paramètres de requête) renvoie
 * un corps JSON (200) ou une `MockResponse`. Une route absente répond 404.
 */
export function mockFetch(routes: Record<string, Handler | unknown>) {
  const calls: MockRequest[] = [];
  const fetchMock = vi.fn(
    async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const url = new URL(String(input), 'http://localhost');
      const headers = new Headers(init.headers);
      const body =
        typeof init.body === 'string'
          ? JSON.parse(init.body)
          : init.body instanceof FormData
            ? init.body
            : undefined;
      const request: MockRequest = {
        method: init.method ?? 'GET',
        url,
        headers,
        body,
      };
      calls.push(request);

      const route = routes[`${request.method} ${url.pathname}`];
      const result =
        typeof route === 'function' ? (route as Handler)(request) : route;
      const response =
        result instanceof MockResponse
          ? result
          : result === undefined
            ? new MockResponse(404, { message: 'Route introuvable' })
            : new MockResponse(200, result);

      return new Response(
        response.status === 204 || response.body === undefined
          ? null
          : JSON.stringify(response.body),
        {
          status: response.status,
          headers: { 'Content-Type': 'application/json', ...response.headers },
        },
      );
    },
  );
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock, calls };
}
