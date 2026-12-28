import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FRANCHISE_RESTAURANT_ID, signIn } from '../test/auth';
import { mockFetch, MockResponse } from '../test/fetch';
import { renderWithProviders } from '../test/render';
import { makeDelivery } from '../test/service';
import type { Delivery } from './api';
import { AssignCourierModal } from './AssignCourierModal';
import { DeliveryDrawer } from './DeliveryDrawer';

const BASE = `/delivery/v1/back-office/restaurants/${FRANCHISE_RESTAURANT_ID}/deliveries`;
const COURIER = '0198f4c2-1111-7000-8000-000000000001';

function openDrawer(delivery: Delivery, routes: Record<string, unknown>) {
  signIn('Franchise');
  const api = mockFetch(routes);
  renderWithProviders(
    <DeliveryDrawer
      restaurantId={FRANCHISE_RESTAURANT_ID}
      delivery={delivery}
      onAssign={() => {}}
      onClose={() => {}}
    />,
  );
  return api;
}

async function click(name: string | RegExp) {
  await userEvent.click(await screen.findByRole('button', { name }));
}

describe('actions de livraison', () => {
  const inDelivery = makeDelivery({
    status: 'in_delivery',
    courierId: COURIER,
  });

  it('transmet le motif saisi lors d’un échec', async () => {
    const { calls } = openDrawer(inDelivery, {
      ['POST /delivery/v1/deliveries/d1/status']: {
        ...inDelivery,
        status: 'failed',
      },
    });

    await click(/échec/i);
    const dialog = await screen.findByRole('dialog', { name: /Échec de la/ });
    await userEvent.type(
      within(dialog).getByLabelText('Motif'),
      '  Client absent ',
    );
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Signaler l’échec' }),
    );

    expect(await screen.findByText(/^Livraison de la/)).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'POST')!.body).toEqual({
      status: 'failed',
      reason: 'Client absent',
    });
  });

  it('signale un changement de statut refusé', async () => {
    openDrawer(inDelivery, {
      ['POST /delivery/v1/deliveries/d1/status']: new MockResponse(503, {}),
    });

    await click(/échec/i);
    await click('Signaler l’échec');

    expect(
      await screen.findByText(/momentanément indisponible/),
    ).toBeInTheDocument();
  });

  it.each([
    ['confirme le retrait du livreur', 200, 'Livreur retiré.'],
    ['signale un retrait impossible', 500, /Erreur du serveur/],
  ])('%s', async (_, status, message) => {
    const assigned = makeDelivery({ status: 'ready', courierId: COURIER });
    openDrawer(assigned, {
      [`DELETE ${BASE}/d1/courier`]: new MockResponse(status, assigned),
    });

    await click('Retirer le livreur');
    await click('Retirer');

    expect(await screen.findByText(message)).toBeInTheDocument();
  });
});

describe('affectation d’un livreur', () => {
  it.each([
    ['refuse un identifiant mal formé', 'abc', 0, /identifiant/i],
    ['signale une affectation refusée', COURIER, 1, 'Livreur inconnu.'],
  ])('%s', async (_, courierId, sent, message) => {
    signIn('Franchise');
    const { calls } = mockFetch({
      [`PUT ${BASE}/d1/courier`]: new MockResponse(404, {
        message: 'Livreur inconnu.',
      }),
    });
    renderWithProviders(
      <AssignCourierModal
        restaurantId={FRANCHISE_RESTAURANT_ID}
        delivery={makeDelivery()}
        onClose={() => {}}
      />,
    );

    await userEvent.type(
      await screen.findByLabelText(/Identifiant du livreur/),
      courierId,
    );
    await click('Affecter');

    expect((await screen.findAllByText(message)).length).toBeGreaterThan(0);
    expect(calls.filter((call) => call.method === 'PUT')).toHaveLength(sent);
  });
});
