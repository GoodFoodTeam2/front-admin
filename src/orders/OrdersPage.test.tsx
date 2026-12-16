import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FRANCHISE_RESTAURANT_ID, signIn } from '../test/auth';
import { mockFetch, MockResponse, type MockRequest } from '../test/fetch';
import { renderRoute } from '../test/render';
import { MANAGED_RESTAURANTS } from '../test/reporting';
import { makeOrder, orderPage } from '../test/service';

const LIST = `/order/v1/back-office/restaurants/${FRANCHISE_RESTAURANT_ID}/orders`;
const ago = (minutes: number) =>
  new Date(Date.now() - minutes * 60_000).toISOString();

const ORDERS = [
  makeOrder({ id: 'o1', orderNumber: 'GF-A', paidAt: ago(15) }),
  makeOrder({
    id: 'o2',
    orderNumber: 'GF-B',
    paidAt: ago(2),
    notes: ['Sans oignons'],
  }),
  makeOrder({
    id: 'o3',
    orderNumber: 'GF-C',
    status: 'preparing',
    preparingAt: ago(5),
  }),
  makeOrder({
    id: 'o4',
    orderNumber: 'GF-D',
    status: 'completed',
    preparingAt: ago(20),
    completedAt: ago(1),
  }),
  makeOrder({
    id: 'o5',
    orderNumber: 'GF-E',
    status: 'created',
    paidAt: null,
  }),
];

function byStatus(request: MockRequest) {
  const statuses = request.url.searchParams.getAll('status');
  const items = statuses.length
    ? ORDERS.filter((order) => statuses.includes(order.status))
    : ORDERS;
  return orderPage(items);
}

function setup(role: 'Franchise' | 'Admin' = 'Franchise', overrides = {}) {
  signIn(role);
  if (role === 'Admin')
    localStorage.setItem(
      'goodfood.back-office.restaurant.0b9f8c3e-1111-4c1a-9e0e-000000000001',
      JSON.stringify(FRANCHISE_RESTAURANT_ID),
    );
  return mockFetch({
    'GET /catalogue/v1/back-office/restaurants': {
      ...MANAGED_RESTAURANTS,
      items: [
        { ...MANAGED_RESTAURANTS.items[0], id: FRANCHISE_RESTAURANT_ID },
        ...MANAGED_RESTAURANTS.items.slice(1),
      ],
    },
    [`GET ${LIST}`]: byStatus,
    ...Object.fromEntries(
      ORDERS.map((order) => [`GET ${LIST}/${order.id}`, order]),
    ),
    ...overrides,
  });
}

const column = (title: string) =>
  screen
    .getByRole('heading', { name: title })
    .closest<HTMLElement>('.mantine-Card-root')!;

describe('page Commandes', () => {
  it('présente le suivi en cuisine, les plus anciennes d’abord', async () => {
    setup();
    renderRoute('/commandes');

    await screen.findByText('GF-A');
    const toPrepare = within(column('À préparer'))
      .getAllByRole('article')
      .map((card) => card.getAttribute('aria-label'));
    expect(toPrepare).toEqual(['Commande GF-A', 'Commande GF-B']);
    expect(
      within(column('En préparation')).getByText('GF-C'),
    ).toBeInTheDocument();
    expect(within(column('Prêtes')).getByText('GF-D')).toBeInTheDocument();
    expect(
      screen.getByLabelText('En retard, attente de 15 min'),
    ).toBeInTheDocument();
    expect(screen.getByText('« Sans oignons »')).toBeInTheDocument();
    expect(
      within(screen.getByRole('group', { name: 'En retard' })).getByText('1'),
    ).toBeInTheDocument();
  });

  it('lance et termine une préparation', async () => {
    const { calls } = setup('Franchise', {
      [`PATCH ${LIST}/o1/status`]: { ...ORDERS[0], status: 'preparing' },
      [`PATCH ${LIST}/o3/status`]: { ...ORDERS[2], status: 'completed' },
    });
    renderRoute('/commandes');
    await screen.findByText('GF-A');

    const card = screen.getByRole('article', { name: 'Commande GF-A' });
    await userEvent.click(
      within(card).getByRole('button', { name: 'Lancer la préparation' }),
    );
    expect(
      await screen.findByText('Préparation lancée : GF-A.'),
    ).toBeInTheDocument();

    await userEvent.click(
      within(screen.getByRole('article', { name: 'Commande GF-C' })).getByRole(
        'button',
        { name: 'Préparation terminée' },
      ),
    );
    await waitFor(() =>
      expect(
        calls
          .filter((call) => call.method === 'PATCH')
          .map((call) => call.body),
      ).toEqual([{ status: 'preparing' }, { status: 'completed' }]),
    );
  });

  it('signale une transition refusée', async () => {
    setup('Franchise', {
      [`PATCH ${LIST}/o1/status`]: new MockResponse(422, {
        message: 'Transition impossible : cancelled → preparing',
      }),
    });
    renderRoute('/commandes');
    await screen.findByText('GF-A');

    await userEvent.click(
      within(screen.getByRole('article', { name: 'Commande GF-A' })).getByRole(
        'button',
        { name: 'Lancer la préparation' },
      ),
    );
    expect(
      await screen.findByText('Transition impossible : cancelled → preparing'),
    ).toBeInTheDocument();
  });

  it('affiche le détail d’une commande', async () => {
    setup();
    renderRoute('/commandes');

    await userEvent.click(await screen.findByRole('button', { name: 'GF-B' }));
    const drawer = await screen.findByRole('dialog', { name: 'Commande GF-B' });
    expect(
      await within(drawer).findByText('Cuisson : Saignant'),
    ).toBeInTheDocument();
    expect(within(drawer).getByText('Sans oignons')).toBeInTheDocument();
    expect(within(drawer).getByText('+33 6 12 34 56 78')).toBeInTheDocument();
    expect(within(drawer).getByText('Code 1234')).toBeInTheDocument();
    expect(within(drawer).getByText('Paiement accepté')).toBeInTheDocument();
    expect(within(drawer).getByText('Dès que possible')).toBeInTheDocument();
    expect(
      within(drawer).queryByRole('button', { name: 'Rembourser' }),
    ).not.toBeInTheDocument();

    await userEvent.click(
      within(drawer).getByRole('button', { name: 'Lancer la préparation' }),
    );
  });

  it('parcourt l’historique filtré par statut', async () => {
    const { calls } = setup();
    renderRoute('/commandes');
    await screen.findByText('GF-A');

    await userEvent.click(screen.getByRole('tab', { name: 'Historique' }));
    expect(await screen.findByText('5 commandes')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: 'Annulée' }));
    expect(await screen.findByText('Aucune commande.')).toBeInTheDocument();
    expect(calls.at(-1)?.url.searchParams.getAll('status')).toEqual([
      'cancelled',
    ]);

    await userEvent.click(
      screen.getByRole('radio', { name: 'Paiement en attente' }),
    );
    await userEvent.click(await screen.findByText('GF-E'));
    expect(
      await screen.findByRole('dialog', { name: 'Commande GF-E' }),
    ).toBeInTheDocument();
  });

  it('affiche la remise au client dans l’historique des commandes', async () => {
    const delivered = makeOrder({
      id: 'o6',
      orderNumber: 'GF-L',
      status: 'delivered',
      deliveredAt: ago(1),
    });
    const { calls } = setup('Franchise', {
      [`GET ${LIST}`]: (request: MockRequest) =>
        request.url.searchParams.getAll('status').includes('delivered')
          ? orderPage([delivered])
          : byStatus(request),
    });
    renderRoute('/commandes');
    await screen.findByText('GF-A');
    await userEvent.click(screen.getByRole('tab', { name: 'Historique' }));
    await userEvent.click(await screen.findByRole('radio', { name: 'Livrée' }));
    expect(await screen.findByText('GF-L')).toBeInTheDocument();
    expect(calls.at(-1)?.url.searchParams.getAll('status')).toEqual([
      'delivered',
    ]);
  });

  it('permet à l’administrateur de rembourser et d’annuler', async () => {
    const { calls } = setup('Admin', {
      'POST /order/v1/back-office/orders/o4/refund': { status: 'refunded' },
      'PATCH /order/v1/back-office/orders/o5/status': {
        ...ORDERS[4],
        status: 'cancelled',
      },
    });
    renderRoute('/commandes');

    // L'administrateur charge d'abord ses restaurants, puis les commandes.
    await userEvent.click(
      await screen.findByRole('button', { name: 'GF-D' }, { timeout: 3000 }),
    );
    let drawer = await screen.findByRole('dialog', { name: 'Commande GF-D' });
    await userEvent.click(
      await within(drawer).findByRole('button', { name: 'Rembourser' }),
    );
    let confirm = await screen.findByRole('dialog', {
      name: 'Rembourser la commande',
    });
    expect(confirm).toHaveTextContent('reste terminée');
    await userEvent.click(
      within(confirm).getByRole('button', { name: 'Rembourser' }),
    );
    expect(
      await screen.findByText('Remboursement de la commande GF-D demandé.'),
    ).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByRole('tab', { name: 'Historique' }));
    await userEvent.click(await screen.findByText('GF-E'));
    drawer = await screen.findByRole('dialog', { name: 'Commande GF-E' });
    await userEvent.click(
      await within(drawer).findByRole('button', {
        name: 'Annuler la commande',
      }),
    );
    confirm = await screen.findByRole('dialog', {
      name: 'Annuler la commande',
    });
    await userEvent.click(
      within(confirm).getByRole('button', { name: 'Annuler la commande' }),
    );
    await waitFor(() =>
      expect(
        calls.find((call) => call.url.pathname.endsWith('/o5/status'))?.body,
      ).toEqual({ status: 'cancelled' }),
    );
  });
});
