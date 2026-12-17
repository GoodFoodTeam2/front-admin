import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { signIn } from '../test/auth';
import { mockFetch, MockResponse } from '../test/fetch';
import { renderRoute } from '../test/render';
import { MANAGED_RESTAURANTS, reportingRoutes } from '../test/reporting';

const plain = (value: string | null) =>
  (value ?? '').replace(/\u202f|\u00a0/g, ' ');

function card(label: string) {
  return screen.getByRole('group', { name: label });
}

function setup(role: 'Admin' | 'Franchise' = 'Admin', overrides = {}) {
  signIn(role);
  return mockFetch({
    'GET /catalogue/v1/back-office/restaurants': MANAGED_RESTAURANTS,
    ...reportingRoutes(),
    ...overrides,
  });
}

describe('tableau de bord', () => {
  it('affiche les indicateurs du jour comparés à la veille', async () => {
    setup();
    renderRoute('/');

    expect(
      await screen.findByRole('heading', { name: 'Tableau de bord' }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(
        within(card("Commandes aujourd'hui")).getByText('8'),
      ).toBeVisible(),
    );
    expect(plain(card("Commandes aujourd'hui").textContent)).toContain(
      '+60 %vs hier',
    );
    expect(plain(card('Revenu du jour').textContent)).toContain('288 €');
    expect(plain(card('Livraisons réussies').textContent)).toContain('83,3 %');
    expect(plain(card('Nouveaux clients').textContent)).toContain('6');
    expect(
      await screen.findByText('1. Poireaux vinaigrette'),
    ).toBeInTheDocument();
    expect(screen.getByText('Payées')).toBeInTheDocument();
  });

  it('filtre par restaurant pour l’administrateur', async () => {
    const { calls } = setup();
    renderRoute('/');
    await screen.findByText('1. Poireaux vinaigrette');

    const select = (await screen.findAllByLabelText('Restaurant')).find(
      (element) => element.tagName === 'INPUT',
    )!;
    await waitFor(() => expect(select).toBeEnabled());
    await userEvent.clear(select);
    await userEvent.type(select, 'Gones');
    await userEvent.click(
      await screen.findByText('Les Gones Gourmands — Lyon'),
    );

    await waitFor(() =>
      expect(
        calls.some(
          (call) => call.url.searchParams.get('restaurantId') === 'r-2',
        ),
      ).toBe(true),
    );
    expect(await screen.findByText(/Les Gones Gourmands$/)).toBeInTheDocument();
  });

  it('change le découpage et affiche le tableau des données', async () => {
    const { calls } = setup();
    renderRoute('/');
    await screen.findByText('Volume des commandes');

    await userEvent.click(screen.getByText('Semaine'));
    await waitFor(() =>
      expect(
        calls.some((call) => call.url.searchParams.get('period') === 'week'),
      ).toBe(true),
    );
    await userEvent.click(screen.getAllByText('Tableau')[0]);
    expect(
      await screen.findByRole('columnheader', { name: 'Revenu net' }),
    ).toBeInTheDocument();
  });

  it('propose de réessayer après une erreur', async () => {
    setup('Admin', {
      'GET /reporting/v1/statistics/activity': new MockResponse(503, {
        message: 'down',
      }),
    });
    renderRoute('/');
    const alerts = await screen.findAllByRole('alert', {}, { timeout: 4000 });
    expect(alerts[0]).toHaveTextContent('Service momentanément indisponible');
    expect(
      within(alerts[0]).getByRole('button', { name: 'Réessayer' }),
    ).toBeInTheDocument();
  });
});

describe('pages de statistiques', () => {
  it('statistiques commandes : période dans l’URL et comparaison', async () => {
    const { calls } = setup('Franchise');
    const { router } = renderRoute(
      '/statistiques/commandes?du=2026-12-01&au=2026-12-10',
    );

    expect(
      await screen.findByRole('heading', { name: 'Statistiques Commandes' }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(plain(card('Commandes passées').textContent)).toContain('50'),
    );
    expect(plain(card('Panier moyen').textContent)).toContain('36,00 €');
    expect(
      calls.some(
        (call) =>
          call.url.pathname.endsWith('/activity') &&
          call.url.searchParams.get('from') === '2026-11-21',
      ),
    ).toBe(true);

    await userEvent.click(screen.getByText('7 jours'));
    await waitFor(() =>
      expect(router.state.location.search).toMatch(/du=.*&au=/),
    );
  });

  it('statistiques commandes : période invalide remplacée par 30 jours', async () => {
    const { calls } = setup();
    renderRoute('/statistiques/commandes?du=hier&au=demain');
    await screen.findByRole('heading', { name: 'Statistiques Commandes' });
    await waitFor(() =>
      expect(
        calls.some((call) => call.url.pathname.endsWith('/activity')),
      ).toBe(true),
    );
  });

  it('période personnalisée : sélecteur de dates', async () => {
    setup();
    renderRoute('/statistiques/commandes');
    await userEvent.click(await screen.findByText('Personnalisée'));
    expect(
      await screen.findByLabelText('Dates de la période'),
    ).toBeInTheDocument();
  });

  it('période hors raccourcis : affichée en dates personnalisées', async () => {
    setup();
    renderRoute('/statistiques/clients?du=2026-10-03&au=2026-10-20');
    const input = await screen.findByLabelText('Dates de la période');
    expect(plain(input.textContent)).toContain('3 oct. 2026');
    await userEvent.click(screen.getByText('30 jours'));
    await waitFor(() =>
      expect(
        screen.queryByLabelText('Dates de la période'),
      ).not.toBeInTheDocument(),
    );
  });

  it('statistiques clients', async () => {
    setup();
    renderRoute('/statistiques/clients');
    expect(
      await screen.findByRole('heading', { name: 'Statistiques Clients' }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(plain(card('Clients actifs').textContent)).toContain('10'),
    );
    expect(plain(card('Nouveaux clients').textContent)).toContain('6');
    expect(plain(card('Taux de fidélité').textContent)).toContain('40 %');
    expect(await screen.findByText('Saignant')).toBeInTheDocument();
    expect(screen.getAllByText('Poireaux vinaigrette').length).toBeGreaterThan(
      0,
    );
  });

  it('statistiques financières', async () => {
    setup();
    renderRoute('/statistiques/financieres');
    expect(
      await screen.findByRole('heading', { name: 'Statistiques Financières' }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(plain(card("Chiffre d'affaires net").textContent)).toContain(
        '5 400 €',
      ),
    );
    expect(plain(card('Paiements refusés').textContent)).toContain(
      '1 sur 150 tentatives',
    );
    expect(
      await screen.findByRole('cell', { name: "Le Comptoir d'Oberkampf" }),
    ).toBeInTheDocument();
  });

  it('indicateurs décisionnels', async () => {
    setup();
    renderRoute('/indicateurs');
    expect(
      await screen.findByRole('heading', { name: 'Indicateurs Décisionnels' }),
    ).toBeInTheDocument();
    expect(
      await screen.findByText('1 produit en forte baisse'),
    ).toBeInTheDocument();
    expect(screen.getByText('1 restaurant sans commande')).toBeInTheDocument();
    expect(screen.getByText('Les Gones Gourmands')).toBeInTheDocument();
    expect(screen.getAllByText('En hausse').length).toBeGreaterThan(0);
    expect(screen.getAllByText('En baisse').length).toBeGreaterThan(0);
  });
});
