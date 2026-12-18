import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FRANCHISE_RESTAURANT_ID, signIn } from '../test/auth';
import { mockFetch, MockResponse } from '../test/fetch';
import { renderWithProviders } from '../test/render';
import { makeOrder } from '../test/service';
import type { Order } from './api';
import { OrderDrawer } from './OrderDrawer';

const BASE = `/order/v1/back-office/restaurants/${FRANCHISE_RESTAURANT_ID}/orders`;
const ADMIN_BASE = '/order/v1/back-office/orders';
const NOW = new Date().toISOString();

function open(
  order: Order,
  routes: Record<string, unknown> = {},
  role: 'Admin' | 'Franchise' = 'Admin',
) {
  signIn(role);
  const api = mockFetch({ [`GET ${BASE}/o1`]: order, ...routes });
  renderWithProviders(
    <OrderDrawer
      restaurantId={FRANCHISE_RESTAURANT_ID}
      orderId="o1"
      onClose={() => {}}
    />,
  );
  return api;
}

const drawer = () =>
  screen.findByRole('dialog', { name: `Commande ${makeOrder().orderNumber}` });

async function confirm(button: string, label: string) {
  await userEvent.click(
    within(await drawer()).getByRole('button', { name: button }),
  );
  const dialog = await screen.findByRole('dialog', {
    name: button === 'Rembourser' ? 'Rembourser la commande' : button,
  });
  await userEvent.click(within(dialog).getByRole('button', { name: label }));
}

describe('fiche commande', () => {
  it('détaille la remise, le complément d’adresse et le créneau souhaité', async () => {
    const base = makeOrder();
    open(
      makeOrder({
        status: 'cancelled',
        cancelledAt: NOW,
        discountTotalCents: 500,
        shippingAddress: {
          ...base.shippingAddress,
          line2: 'Bâtiment B',
          instructions: null,
        },
        requestedDeliveryAt: NOW,
      }),
    );
    const panel = within(await drawer());

    expect(await panel.findByText('Remise')).toBeInTheDocument();
    expect(panel.getByText(/Bâtiment B/)).toBeInTheDocument();
    expect(panel.getByText(/^Souhaitée/)).toBeInTheDocument();
    expect(panel.getAllByText('Annulée').length).toBeGreaterThan(0);
    expect(
      panel.queryByRole('button', { name: 'Rembourser' }),
    ).not.toBeInTheDocument();
  });

  it('ne propose ni annulation ni remboursement au franchisé', async () => {
    open(makeOrder(), {}, 'Franchise');
    const panel = within(await drawer());

    expect(
      await panel.findByRole('button', { name: 'Lancer la préparation' }),
    ).toBeInTheDocument();
    expect(
      panel.queryByRole('button', { name: 'Rembourser' }),
    ).not.toBeInTheDocument();
  });

  it('lance la préparation avec le statut attendu', async () => {
    const { calls } = open(makeOrder(), {
      [`PATCH ${BASE}/o1/status`]: makeOrder({ status: 'preparing' }),
    });
    await userEvent.click(
      await screen.findByRole('button', { name: 'Lancer la préparation' }),
    );

    expect(
      await screen.findByText(/^Préparation lancée : /),
    ).toBeInTheDocument();
    const patch = calls.find((call) => call.method === 'PATCH')!;
    expect(patch.body).toEqual({ status: 'preparing' });
    expect(patch.headers.get('Authorization')).toMatch(/^Bearer /);
  });

  it('signale une panne pendant la préparation', async () => {
    open(makeOrder(), {
      [`PATCH ${BASE}/o1/status`]: new MockResponse(500, {}),
    });
    await userEvent.click(
      await screen.findByRole('button', { name: 'Lancer la préparation' }),
    );

    expect(
      await screen.findByText('Erreur du serveur. Réessayez plus tard.'),
    ).toBeInTheDocument();
  });

  it('annule une commande non payée après confirmation', async () => {
    const { calls } = open(makeOrder({ status: 'created', paidAt: null }), {
      [`PATCH ${ADMIN_BASE}/o1/status`]: makeOrder({ status: 'cancelled' }),
    });

    await confirm('Annuler la commande', 'Annuler la commande');

    expect(await screen.findByText(/ annulée\.$/)).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'PATCH')!.body).toEqual({
      status: 'cancelled',
    });
  });

  it('rembourse une commande terminée sans l’annuler', async () => {
    const { calls } = open(
      makeOrder({ status: 'completed', completedAt: NOW }),
      { [`POST ${ADMIN_BASE}/o1/refund`]: { id: 'pay1' } },
    );

    await userEvent.click(
      await screen.findByRole('button', { name: 'Rembourser' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Rembourser la commande',
    });
    expect(dialog).toHaveTextContent('reste terminée');
    expect(calls.some((call) => call.method === 'POST')).toBe(false);
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Rembourser' }),
    );

    expect(
      await screen.findByText(/^Remboursement de la commande .* demandé\.$/),
    ).toBeInTheDocument();
    expect(calls.filter((call) => call.method === 'POST')).toHaveLength(1);
  });

  it('signale un remboursement refusé par le service', async () => {
    open(makeOrder(), {
      [`POST ${ADMIN_BASE}/o1/refund`]: new MockResponse(409, {
        message: 'Paiement déjà remboursé.',
      }),
    });

    await confirm('Rembourser', 'Rembourser');

    expect(
      await screen.findByText('Paiement déjà remboursé.'),
    ).toBeInTheDocument();
  });

  it('explique une coupure réseau et permet de réessayer', async () => {
    let attempts = 0;
    open(makeOrder(), {
      [`GET ${BASE}/o1`]: () => {
        attempts += 1;
        if (attempts <= 2) throw new TypeError('Failed to fetch');
        return makeOrder();
      },
    });

    expect(
      await screen.findByText(
        /Impossible de joindre le serveur/,
        {},
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

    await waitFor(async () => expect(await drawer()).toBeInTheDocument());
  });
});
