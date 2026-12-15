import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FRANCHISE_RESTAURANT_ID, signIn } from '../test/auth';
import { mockFetch, MockResponse, type MockRequest } from '../test/fetch';
import { renderRoute } from '../test/render';
import { MANAGED_RESTAURANTS } from '../test/reporting';
import { deliveryPage, makeDelivery } from '../test/service';

const LIST = `/delivery/v1/back-office/restaurants/${FRANCHISE_RESTAURANT_ID}/deliveries`;
const COURIER = '0198f4c2-1111-7000-8000-000000000001';

const DELIVERIES = [
  makeDelivery({
    id: 'd1',
    orderNumber: 'GF-A',
    status: 'scheduled',
    late: true,
    delayMinutes: 12,
  }),
  makeDelivery({
    id: 'd2',
    orderNumber: 'GF-B',
    status: 'ready',
    courierId: COURIER,
    courierAssignedAt: new Date().toISOString(),
  }),
  makeDelivery({ id: 'd3', orderNumber: 'GF-C', status: 'ready' }),
  makeDelivery({
    id: 'd4',
    orderNumber: 'GF-D',
    status: 'in_delivery',
    courierId: COURIER,
  }),
];

function list(request: MockRequest) {
  const params = request.url.searchParams;
  const statuses = params.getAll('status');
  let items = DELIVERIES.filter(
    (delivery) => !statuses.length || statuses.includes(delivery.status),
  );
  if (params.get('assigned') === 'false')
    items = items.filter((delivery) => !delivery.courierId);
  if (params.get('late') === 'true') items = items.filter((d) => d.late);
  return deliveryPage(items);
}

function setup(overrides = {}) {
  signIn('Franchise');
  return mockFetch({
    'GET /catalogue/v1/back-office/restaurants': MANAGED_RESTAURANTS,
    [`GET ${LIST}`]: list,
    ...overrides,
  });
}

const row = (orderNumber: string) =>
  screen.getByRole('button', { name: orderNumber }).closest('tr')!;

async function openMenu(orderNumber: string) {
  await userEvent.click(
    screen.getByRole('button', { name: `Actions pour ${orderNumber}` }),
  );
}

describe('page Livraisons', () => {
  it('présente les indicateurs et les livraisons en cours', async () => {
    setup();
    renderRoute('/livraisons');

    await screen.findByRole('button', { name: 'GF-A' });
    expect(
      within(screen.getByRole('group', { name: 'À affecter' })).getByText('2'),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('group', { name: 'En route' })).getByText('1'),
    ).toBeInTheDocument();
    expect(within(row('GF-A')).getByText('Retard 12 min')).toBeInTheDocument();
    expect(within(row('GF-A')).getByText('À affecter')).toBeInTheDocument();
    expect(within(row('GF-B')).getByText('0198f4c2')).toBeInTheDocument();
    expect(within(row('GF-D')).getByText('En route')).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('radio', { name: 'À affecter (2)' }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'GF-B' }),
      ).not.toBeInTheDocument(),
    );
    await userEvent.click(screen.getByRole('radio', { name: 'Terminées' }));
    expect(
      await screen.findByText('Aucune livraison terminée.'),
    ).toBeInTheDocument();
  });

  it('affecte un livreur', async () => {
    const { calls } = setup({
      [`PUT ${LIST}/d1/courier`]: { ...DELIVERIES[0], courierId: COURIER },
    });
    renderRoute('/livraisons');
    await screen.findByRole('button', { name: 'GF-A' });

    await openMenu('GF-A');
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Affecter un livreur' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Affecter un livreur',
    });
    const input = within(dialog).getByLabelText(/Identifiant du livreur/);
    await userEvent.type(input, 'livreur-1');
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Affecter' }),
    );
    expect(
      await within(dialog).findByText('Identifiant de livreur invalide'),
    ).toBeInTheDocument();

    await userEvent.clear(input);
    await userEvent.type(input, COURIER.toUpperCase());
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Affecter' }),
    );
    await waitFor(() =>
      expect(calls.find((call) => call.method === 'PUT')?.body).toEqual({
        courierId: COURIER,
      }),
    );
    expect(
      await screen.findByText('Livreur affecté à la commande GF-A.'),
    ).toBeInTheDocument();
  });

  it('retire un livreur', async () => {
    setup({
      [`DELETE ${LIST}/d2/courier`]: { ...DELIVERIES[1], courierId: null },
    });
    renderRoute('/livraisons');
    await screen.findByRole('button', { name: 'GF-B' });

    await openMenu('GF-B');
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Retirer le livreur' }),
    );
    const confirm = await screen.findByRole('dialog', {
      name: 'Retirer le livreur',
    });
    await userEvent.click(
      within(confirm).getByRole('button', { name: 'Retirer' }),
    );
    expect(await screen.findByText('Livreur retiré.')).toBeInTheDocument();
  });

  it('fait partir une livraison affectée', async () => {
    const { calls } = setup({
      'POST /delivery/v1/deliveries/d2/status': {
        ...DELIVERIES[1],
        status: 'in_delivery',
      },
    });
    renderRoute('/livraisons');
    await screen.findByRole('button', { name: 'GF-B' });

    await openMenu('GF-B');
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Marquer partie' }),
    );
    await waitFor(() =>
      expect(calls.find((call) => call.method === 'POST')?.body).toEqual({
        status: 'in_delivery',
      }),
    );
    expect(
      await screen.findByText('Livraison de la commande GF-B partie.'),
    ).toBeInTheDocument();
  });

  it('interdit le départ sans livreur', async () => {
    setup();
    renderRoute('/livraisons');
    await screen.findByRole('button', { name: 'GF-C' });

    await openMenu('GF-C');
    expect(
      await screen.findByRole('menuitem', { name: 'Marquer partie' }),
    ).toBeDisabled();
  });

  it('signale un échec avec son motif', async () => {
    const { calls } = setup({
      'POST /delivery/v1/deliveries/d4/status': new MockResponse(200, {
        ...DELIVERIES[3],
        status: 'failed',
      }),
    });
    renderRoute('/livraisons');
    await screen.findByRole('button', { name: 'GF-D' });

    await openMenu('GF-D');
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Signaler un échec' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Échec de la livraison GF-D',
    });
    await userEvent.type(
      within(dialog).getByLabelText('Motif'),
      'Client absent',
    );
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Signaler l’échec' }),
    );
    await waitFor(() =>
      expect(calls.find((call) => call.method === 'POST')?.body).toEqual({
        status: 'failed',
        reason: 'Client absent',
      }),
    );
  });

  it('ouvre la fiche logistique', async () => {
    setup({
      'POST /delivery/v1/deliveries/d1/status': new MockResponse(422, {
        statusCode: 422,
        error: 'Unprocessable Entity',
        message: 'Transition impossible',
      }),
    });
    renderRoute('/livraisons');

    await userEvent.click(await screen.findByRole('button', { name: 'GF-A' }));
    const drawer = await screen.findByRole('dialog', {
      name: 'Livraison GF-A',
    });
    expect(
      within(drawer).getByText(/Créneau dépassé de 12 min/),
    ).toBeInTheDocument();
    expect(within(drawer).getByText('Code 1234')).toBeInTheDocument();
    expect(
      within(drawer).getByRole('link', { name: '+33 6 12 34 56 78' }),
    ).toHaveAttribute('href', 'tel:+33612345678');
    // Statut actuel et première étape de l'historique
    expect(within(drawer).getAllByText('Planifiée')).toHaveLength(2);

    await userEvent.click(
      within(drawer).getByRole('button', { name: 'Passer en préparation' }),
    );
    expect(
      await screen.findByText('Transition impossible'),
    ).toBeInTheDocument();

    await userEvent.click(
      within(drawer).getByRole('button', { name: 'Affecter un livreur' }),
    );
    expect(
      await screen.findByRole('dialog', { name: 'Affecter un livreur' }),
    ).toBeInTheDocument();
  });

  it('montre le livreur et l’historique d’une livraison affectée', async () => {
    setup();
    renderRoute('/livraisons');

    await userEvent.click(await screen.findByRole('button', { name: 'GF-B' }));
    const drawer = await screen.findByRole('dialog', {
      name: 'Livraison GF-B',
    });
    expect(within(drawer).getByText('Livreur 0198f4c2')).toBeInTheDocument();
    expect(
      within(drawer).getByRole('button', { name: 'Changer de livreur' }),
    ).toBeInTheDocument();
    expect(
      within(drawer).getByRole('button', { name: 'Retirer le livreur' }),
    ).toBeInTheDocument();
  });
});
