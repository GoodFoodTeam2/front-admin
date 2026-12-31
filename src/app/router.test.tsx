import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getSession } from '../auth/session';
import { FRANCHISE_RESTAURANT_ID, makeToken, signIn } from '../test/auth';
import { mockFetch } from '../test/fetch';
import { renderRoute } from '../test/render';
import { reportingRoutes } from '../test/reporting';

const RESTAURANTS = {
  items: [
    {
      id: FRANCHISE_RESTAURANT_ID,
      slug: 'le-comptoir-d-oberkampf',
      name: "Le Comptoir d'Oberkampf",
      city: 'Paris',
      isActive: true,
    },
    {
      id: 'r-2',
      slug: 'les-gones',
      name: 'Les Gones Gourmands',
      city: 'Lyon',
      isActive: true,
    },
  ],
  total: 2,
  page: 1,
  limit: 100,
};

describe('routeur et accès', () => {
  it('renvoie vers la connexion sans session', async () => {
    mockFetch({});
    const { router } = renderRoute('/');
    expect(
      await screen.findByRole('heading', { name: 'Connexion' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/connexion');
  });

  it('affiche la mise en page et l’accueil d’un administrateur', async () => {
    signIn('Admin');
    mockFetch({
      'GET /catalogue/v1/back-office/restaurants': RESTAURANTS,
      ...reportingRoutes(),
    });
    renderRoute('/');

    expect(
      await screen.findByRole('heading', { name: 'Tableau de bord' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Tableau de bord/ }),
    ).toHaveAttribute('aria-current', 'page');
    expect(screen.getAllByText('Administrateur').length).toBeGreaterThan(0);
  });

  it('refuse un compte sans rôle du back-office', async () => {
    signIn('Client');
    mockFetch({});
    renderRoute('/');
    expect(
      await screen.findByRole('heading', { name: 'Accès refusé' }),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'Changer de compte' }),
    );
    expect(getSession()).toBeNull();
  });

  it('affiche la page introuvable sur une URL inconnue', async () => {
    signIn('Admin');
    mockFetch({
      'GET /catalogue/v1/back-office/restaurants': RESTAURANTS,
      ...reportingRoutes(),
    });
    renderRoute('/nimporte-quoi');
    expect(
      await screen.findByRole('heading', { name: 'Page introuvable' }),
    ).toBeInTheDocument();
  });

  it('montre au franchisé son restaurant, sans choix possible', async () => {
    signIn('Franchise');
    mockFetch({
      'GET /catalogue/v1/back-office/restaurants': {
        ...RESTAURANTS,
        items: [RESTAURANTS.items[0]],
      },
    });
    renderRoute('/');
    expect(
      await screen.findAllByText("Le Comptoir d'Oberkampf"),
    ).not.toHaveLength(0);
    expect(screen.queryByLabelText('Restaurant')).not.toBeInTheDocument();
    expect(screen.getByText('Pilotage')).toBeInTheDocument();
  });

  it('laisse l’administrateur choisir un restaurant', async () => {
    signIn('Admin');
    mockFetch({
      'GET /catalogue/v1/back-office/restaurants': RESTAURANTS,
      ...reportingRoutes(),
    });
    renderRoute('/');

    const select = (await screen.findAllByLabelText('Restaurant')).find(
      (element) => element.tagName === 'INPUT',
    )!;
    await waitFor(() => expect(select).toBeEnabled());
    await userEvent.clear(select);
    await userEvent.type(select, 'Gones');
    await userEvent.click(
      await screen.findByText('Les Gones Gourmands — Lyon'),
    );
    expect(select).toHaveValue('Les Gones Gourmands — Lyon');
  });

  it('replie la barre latérale', async () => {
    signIn('Admin');
    mockFetch({
      'GET /catalogue/v1/back-office/restaurants': RESTAURANTS,
      ...reportingRoutes(),
    });
    renderRoute('/');
    await userEvent.click(
      await screen.findByRole('button', { name: 'Réduire le menu' }),
    );
    expect(
      screen.getByRole('button', { name: 'Déplier le menu' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Tableau de bord' }),
    ).toBeInTheDocument();
  });

  it('garde le menu du compte affiché une fois positionné', async () => {
    signIn('Admin');
    mockFetch({
      'GET /catalogue/v1/back-office/restaurants': RESTAURANTS,
      ...reportingRoutes(),
    });
    renderRoute('/');
    await userEvent.click(
      await screen.findByRole('button', { name: 'Menu du compte' }),
    );

    // Le décalage de 8 px n'est appliqué qu'une fois la position calculée.
    const menu = await screen.findByRole('menu', { hidden: true });
    await waitFor(() => expect(menu).toHaveStyle({ top: '8px' }));
    expect(
      screen.getByRole('menuitem', { name: 'Se déconnecter' }),
    ).toBeVisible();
  });

  it('déconnecte l’utilisateur et révoque son jeton', async () => {
    signIn('Admin');
    const { calls } = mockFetch({
      'GET /catalogue/v1/back-office/restaurants': RESTAURANTS,
      'POST /auth/api/auth/logout': undefined,
    });
    renderRoute('/');

    await userEvent.click(
      await screen.findByRole('button', { name: 'Menu du compte' }),
    );
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Se déconnecter' }),
    );

    expect(
      await screen.findByRole('heading', { name: 'Connexion' }),
    ).toBeInTheDocument();
    expect(getSession()).toBeNull();
    await waitFor(() =>
      expect(
        calls.some((call) => call.url.pathname === '/auth/api/auth/logout'),
      ).toBe(true),
    );
  });
});

describe('page de connexion', () => {
  function tokens(role: string) {
    return {
      tokenType: 'Bearer',
      accessToken: makeToken({
        sub: '0b9f8c3e-1111-4c1a-9e0e-000000000002',
        email: 'x@goodfood.local',
        given_name: 'Alex',
        family_name: 'Martin',
        role,
      }),
      accessTokenExpiresAtUtc: new Date(Date.now() + 900_000).toISOString(),
      refreshToken: 'r',
      refreshTokenExpiresAtUtc: new Date(Date.now() + 86_400_000).toISOString(),
    };
  }

  async function fillAndSubmit(
    email = 'admin@goodfood.local',
    password = 'secret',
  ) {
    await userEvent.type(await screen.findByLabelText('Adresse e-mail'), email);
    await userEvent.type(screen.getByLabelText('Mot de passe'), password);
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }));
  }

  it('valide le formulaire avant l’envoi', async () => {
    const { calls } = mockFetch({});
    renderRoute('/connexion');
    await userEvent.click(
      await screen.findByRole('button', { name: 'Se connecter' }),
    );
    expect(
      await screen.findByText('Adresse e-mail invalide'),
    ).toBeInTheDocument();
    expect(screen.getByText('Mot de passe requis')).toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  it('connecte un administrateur et revient à la page demandée', async () => {
    const { calls } = mockFetch({
      'POST /auth/api/auth/login': tokens('Admin'),
      'GET /catalogue/v1/back-office/restaurants': RESTAURANTS,
    });
    const { router } = renderRoute('/');
    await fillAndSubmit();

    expect(
      await screen.findByRole('heading', { name: 'Tableau de bord' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
    expect(calls[0].body).toEqual({
      email: 'admin@goodfood.local',
      password: 'secret',
    });
    expect(getSession()?.user.role).toBe('Admin');
  });

  it('affiche l’erreur de l’Auth', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: 'Identifiants invalides.' }), {
          status: 401,
        }),
      ),
    );
    renderRoute('/connexion');
    await fillAndSubmit();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Identifiants invalides.',
    );
  });

  it('refuse un client', async () => {
    mockFetch({ 'POST /auth/api/auth/login': tokens('Client') });
    renderRoute('/connexion');
    await fillAndSubmit('client@goodfood.local');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Ce compte n’a pas accès au back-office',
    );
    expect(getSession()).toBeNull();
  });

  it('signale un jeton illisible', async () => {
    mockFetch({
      'POST /auth/api/auth/login': {
        ...tokens('Admin'),
        accessToken: 'illisible',
      },
    });
    renderRoute('/connexion');
    await fillAndSubmit();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Jeton reçu illisible',
    );
  });

  it('redirige un utilisateur déjà connecté', async () => {
    signIn('Admin');
    mockFetch({
      'GET /catalogue/v1/back-office/restaurants': RESTAURANTS,
      ...reportingRoutes(),
    });
    renderRoute('/connexion');
    expect(
      await screen.findByRole('heading', { name: 'Tableau de bord' }),
    ).toBeInTheDocument();
  });
});
