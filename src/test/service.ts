import type { Delivery } from '../deliveries/api';
import type { Order } from '../orders/api';
import { FRANCHISE_RESTAURANT_ID } from './auth';

const minutesAgo = (minutes: number) =>
  new Date(Date.now() - minutes * 60_000).toISOString();

/** Commande du restaurant du franchisé de test, à compléter. */
export function makeOrder(overrides: Partial<Order> = {}): Order {
  const address = {
    line1: '10 rue de la Roquette',
    line2: null,
    postalCode: '75011',
    city: 'Paris',
    countryIsoCode: 'FR',
    instructions: 'Code 1234',
  };
  return {
    id: 'o1',
    orderNumber: 'GF-20261215-AAAA',
    status: 'paid',
    restaurantId: FRANCHISE_RESTAURANT_ID,
    restaurantName: "Le Comptoir d'Oberkampf",
    customer: {
      id: 'c1',
      firstName: 'Léa',
      lastName: 'Bernard',
      email: 'lea@example.com',
      phone: '+33612345678',
    },
    shippingAddress: address,
    billingAddress: address,
    items: [
      {
        productId: 'p1',
        name: 'Burger',
        basePriceCents: 1200,
        choices: [
          {
            optionId: 'op1',
            optionLabel: 'Cuisson',
            choiceId: 'ch1',
            label: 'Saignant',
            priceDeltaCents: 0,
          },
        ],
        unitPriceCents: 1200,
        quantity: 2,
        lineTotalCents: 2400,
      },
      {
        productId: 'p2',
        name: 'Frites',
        basePriceCents: 400,
        choices: [],
        unitPriceCents: 400,
        quantity: 1,
        lineTotalCents: 400,
      },
    ],
    promotions: [],
    notes: [],
    currency: 'EUR',
    itemsTotalCents: 2800,
    shippingTotalCents: 299,
    discountTotalCents: 0,
    taxTotalCents: 0,
    grandTotalCents: 3099,
    submittedAt: minutesAgo(6),
    requestedDeliveryAt: null,
    paidAt: minutesAgo(5),
    preparingAt: null,
    completedAt: null,
    deliveredAt: null,
    cancelledAt: null,
    createdAt: minutesAgo(6),
    updatedAt: minutesAgo(5),
    ...overrides,
  };
}

export function orderPage(items: Order[]) {
  return { items, page: 1, limit: 20, total: items.length, totalPages: 1 };
}

export function makeDelivery(overrides: Partial<Delivery> = {}): Delivery {
  return {
    id: 'd1',
    orderId: 'o1',
    orderNumber: 'GF-20261215-AAAA',
    restaurantId: FRANCHISE_RESTAURANT_ID,
    status: 'scheduled',
    scheduledAt: minutesAgo(-30),
    requestedAt: null,
    address: {
      line1: '10 rue de la Roquette',
      line2: null,
      postalCode: '75011',
      city: 'Paris',
      countryIsoCode: 'FR',
      instructions: 'Code 1234',
    },
    contact: { firstName: 'Léa', lastName: 'Bernard', phone: '+33612345678' },
    courierId: null,
    courierAssignedAt: null,
    currency: 'EUR',
    deliveryFeeCents: 299,
    late: false,
    delayMinutes: null,
    statusHistory: [{ at: minutesAgo(5), status: 'scheduled', reason: null }],
    createdAt: minutesAgo(5),
    updatedAt: minutesAgo(5),
    ...overrides,
  };
}

export function deliveryPage(items: Delivery[], total = items.length) {
  return { items, page: 1, limit: 20, total, totalPages: 1 };
}
