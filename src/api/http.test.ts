import { getSession } from '../auth/session';
import { makeToken, signIn } from '../test/auth';
import { mockFetch, MockResponse } from '../test/fetch';
import { ApiError } from './errors';
import { api, apiRequest, buildUrl, refreshSession } from './http';

const TOKENS = {
  tokenType: 'Bearer',
  accessToken: makeToken({
    sub: 'u-2',
    role: 'Admin',
    email: 'admin@goodfood.local',
  }),
  accessTokenExpiresAtUtc: new Date(Date.now() + 15 * 60_000).toISOString(),
  refreshToken: 'refresh-2',
  refreshTokenExpiresAtUtc: new Date(Date.now() + 7 * 86_400_000).toISOString(),
};

describe('client HTTP', () => {
  it('construit les paramètres, listes comprises, sans valeurs vides', () => {
    expect(
      buildUrl('/order/v1/orders', {
        status: ['paid', 'preparing'],
        page: 2,
        q: '',
        restaurantId: null,
        draft: undefined,
      }),
    ).toBe('/order/v1/orders?status=paid&status=preparing&page=2');
    expect(buildUrl('/catalogue/v1/health')).toBe('/catalogue/v1/health');
  });

  it('ajoute le jeton d’accès et le corps JSON', async () => {
    const session = signIn('Admin');
    const { calls } = mockFetch({
      'POST /catalogue/v1/back-office/categories': { id: 'c1' },
    });

    await expect(
      api.post('/catalogue/v1/back-office/categories', { name: 'Pizzas' }),
    ).resolves.toEqual({ id: 'c1' });
    expect(calls[0].headers.get('Authorization')).toBe(
      `Bearer ${session.accessToken}`,
    );
    expect(calls[0].headers.get('Content-Type')).toBe('application/json');
    expect(calls[0].body).toEqual({ name: 'Pizzas' });
  });

  it('envoie un formulaire multipart tel quel', async () => {
    signIn('Admin');
    const { calls } = mockFetch({
      'POST /catalogue/v1/import': { created: 1 },
    });
    const form = new FormData();
    form.append('file', new File(['name\nMartin'], 'f.csv'));

    await api.post('/catalogue/v1/import', form);

    expect(calls[0].headers.get('Content-Type')).toBeNull();
    expect(calls[0].body).toBe(form);
  });

  it('n’envoie pas de jeton pour un appel public', async () => {
    signIn('Admin');
    const { calls } = mockFetch({ 'GET /catalogue/v1/cities': [] });
    await apiRequest('/catalogue/v1/cities', { auth: false });
    expect(calls[0].headers.get('Authorization')).toBeNull();
  });

  it('renvoie undefined pour une réponse vide', async () => {
    signIn('Admin');
    mockFetch({ 'DELETE /catalogue/v1/back-office/x': new MockResponse(204) });
    await expect(
      api.delete('/catalogue/v1/back-office/x'),
    ).resolves.toBeUndefined();
  });

  it('renouvelle le jeton une fois sur un 401 puis rejoue l’appel', async () => {
    signIn('Admin');
    let attempts = 0;
    const { calls } = mockFetch({
      'GET /reporting/v1/statistics/activity': () =>
        attempts++ === 0
          ? new MockResponse(401, { message: 'Unauthorized' })
          : { totals: {} },
      'POST /auth/api/auth/refresh': TOKENS,
    });

    await expect(api.get('/reporting/v1/statistics/activity')).resolves.toEqual(
      { totals: {} },
    );
    expect(calls.map((call) => `${call.method} ${call.url.pathname}`)).toEqual([
      'GET /reporting/v1/statistics/activity',
      'POST /auth/api/auth/refresh',
      'GET /reporting/v1/statistics/activity',
    ]);
    expect(calls[1].body).toEqual({ refreshToken: 'refresh-token' });
    expect(calls[2].headers.get('Authorization')).toBe(
      `Bearer ${TOKENS.accessToken}`,
    );
    expect(getSession()?.refreshToken).toBe('refresh-2');
  });

  it('ferme la session si le renouvellement échoue', async () => {
    signIn('Admin');
    mockFetch({
      'GET /order/v1/back-office/x': new MockResponse(401, {
        message: 'Unauthorized',
      }),
      'POST /auth/api/auth/refresh': new MockResponse(401, {
        detail: 'révoqué',
      }),
    });

    await expect(api.get('/order/v1/back-office/x')).rejects.toMatchObject({
      status: 401,
    });
    expect(getSession()).toBeNull();
  });

  it('renouvelle à l’avance un jeton sur le point d’expirer', async () => {
    signIn('Admin', { accessTokenExpiresAt: Date.now() + 5_000 });
    const { calls } = mockFetch({
      'POST /auth/api/auth/refresh': TOKENS,
      'GET /catalogue/v1/back-office/restaurants': { items: [] },
    });

    await api.get('/catalogue/v1/back-office/restaurants');
    expect(calls[0].url.pathname).toBe('/auth/api/auth/refresh');
    expect(calls[1].headers.get('Authorization')).toBe(
      `Bearer ${TOKENS.accessToken}`,
    );
  });

  it('ne lance qu’un renouvellement pour des appels simultanés', async () => {
    signIn('Admin');
    const { calls } = mockFetch({ 'POST /auth/api/auth/refresh': TOKENS });
    await Promise.all([refreshSession(), refreshSession()]);
    expect(calls).toHaveLength(1);
  });

  it('sans session, le renouvellement ne fait rien', async () => {
    const { calls } = mockFetch({});
    await expect(refreshSession()).resolves.toBeNull();
    expect(calls).toHaveLength(0);
  });

  it('traite un renouvellement injoignable comme un échec', async () => {
    signIn('Admin');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new TypeError('Failed to fetch')),
    );
    await expect(refreshSession()).resolves.toBeNull();
  });

  it('transforme une erreur réseau en ApiError', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new TypeError('Failed to fetch')),
    );
    await expect(api.get('/catalogue/v1/health')).rejects.toBeInstanceOf(
      ApiError,
    );
  });

  it('laisse passer une annulation', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new DOMException('aborted', 'AbortError')),
    );
    await expect(api.get('/catalogue/v1/health')).rejects.toMatchObject({
      name: 'AbortError',
    });
  });

  it('lit un corps non JSON', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('ok', { status: 200 })),
    );
    await expect(api.get('/delivery/v1/health')).resolves.toBe('ok');
  });

  it('expose PUT et PATCH', async () => {
    signIn('Admin');
    const { calls } = mockFetch({ 'PUT /a': { ok: 1 }, 'PATCH /b': { ok: 2 } });
    await api.put('/a', { x: 1 });
    await api.patch('/b', { y: 2 });
    expect(calls.map((call) => call.method)).toEqual(['PUT', 'PATCH']);
  });
});
