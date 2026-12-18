import { screen } from '@testing-library/react';
import { violations } from '../test/a11y';
import { FRANCHISE_RESTAURANT_ID, signIn } from '../test/auth';
import { mockFetch } from '../test/fetch';
import { renderRoute } from '../test/render';
import { MANAGED_RESTAURANTS } from '../test/reporting';
import {
  deliveryPage,
  makeDelivery,
  makeOrder,
  orderPage,
} from '../test/service';

const RESTAURANT = FRANCHISE_RESTAURANT_ID;

const SUPPLIER = {
  id: 's1',
  name: 'GF-A',
  contactName: null,
  email: null,
  phone: null,
  notes: null,
};

function setup() {
  signIn('Franchise');
  const base = `/catalogue/v1/back-office/restaurants/${RESTAURANT}`;
  mockFetch({
    [`GET ${base}/suppliers`]: [SUPPLIER],
    [`GET ${base}/ingredients`]: [
      {
        id: 'i1',
        name: 'GF-A',
        stockQuantity: 0,
        stockStatus: 'out_of_stock',
        supplier: { id: 's1', name: 'GF-A' },
      },
    ],
    'GET /catalogue/v1/back-office/restaurants': MANAGED_RESTAURANTS,
    [`GET /order/v1/back-office/restaurants/${RESTAURANT}/orders`]: orderPage([
      makeOrder({ orderNumber: 'GF-A' }),
    ]),
    [`GET /delivery/v1/back-office/restaurants/${RESTAURANT}/deliveries`]:
      deliveryPage([makeDelivery({ orderNumber: 'GF-A' })]),
  });
}

describe('accessibilité', () => {
  it('ne relève aucune violation sur la connexion', async () => {
    renderRoute('/connexion');
    await screen.findByRole('button', { name: 'Se connecter' });

    expect(await violations()).toEqual([]);
  });

  it.each(['/commandes', '/livraisons', '/stocks', '/fournisseurs'])(
    'ne relève aucune violation sur %s',
    async (path) => {
      setup();
      renderRoute(path);
      await screen.findAllByText('GF-A');

      expect(await violations()).toEqual([]);
    },
  );
});
