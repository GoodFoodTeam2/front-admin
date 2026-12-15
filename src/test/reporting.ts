import type { MockRequest } from './fetch';

function eachDay(from: string, to: string): string[] {
  const days: string[] = [];
  for (
    let day = new Date(`${from}T12:00:00Z`);
    day <= new Date(`${to}T12:00:00Z`);
  ) {
    days.push(day.toISOString().slice(0, 10));
    day = new Date(day.getTime() + 86_400_000);
  }
  return days;
}

const metrics = (placed: number) => ({
  orders: {
    placed,
    paid: placed - 1,
    cancelled: 1,
    completed: placed - 2,
    averageBasketCents: 3600,
  },
  payments: {
    accepted: placed - 1,
    acceptedAmountCents: placed * 3600,
    refused: 1,
    refunded: 0,
    refundedAmountCents: 0,
    netRevenueCents: placed * 3600,
  },
  deliveries: {
    delivered: placed - 3,
    failed: 1,
    cancelled: 0,
    averageDeliveryMinutes: 34,
  },
});

/** Réponses simulées du Reporting : `placed` commandes par jour (8 le dernier jour). */
export function reportingRoutes() {
  return {
    'GET /reporting/v1/statistics/activity': ({ url }: MockRequest) => {
      const from = url.searchParams.get('from')!;
      const to = url.searchParams.get('to')!;
      const days = eachDay(from, to);
      return {
        from,
        to,
        period: url.searchParams.get('period'),
        totals: metrics(days.length * 5),
        periods: days.map((day, index) => ({
          start: day,
          end: day,
          ...metrics(index === days.length - 1 ? 8 : 5),
        })),
      };
    },
    'GET /reporting/v1/statistics/restaurants': {
      restaurants: [
        {
          restaurantId: 'r-1',
          restaurantName: "Le Comptoir d'Oberkampf",
          ...metrics(16),
        },
      ],
    },
    'GET /reporting/v1/insights/products': {
      products: [
        {
          productId: 'p-1',
          name: 'Poireaux vinaigrette',
          quantity: 11,
          revenueCents: 8250,
          orders: 6,
          customers: 4,
          repeatCustomers: 2,
          quantityChangePercent: 37.5,
          trend: 'up',
        },
        {
          productId: 'p-2',
          name: 'Tarte Tatin',
          quantity: 3,
          revenueCents: 2550,
          orders: 3,
          customers: 3,
          repeatCustomers: 0,
          quantityChangePercent: -50,
          trend: 'down',
        },
      ],
    },
    'GET /reporting/v1/insights/preferences': {
      orders: 16,
      customers: {
        total: 10,
        returning: 4,
        returningRatePercent: 40,
        averageOrdersPerCustomer: 1.6,
      },
      options: [
        {
          option: 'Cuisson',
          quantity: 4,
          choices: [{ label: 'Saignant', quantity: 3, sharePercent: 75 }],
        },
      ],
      weekdays: [{ day: 'tuesday', orders: 16, sharePercent: 100 }],
      hours: [{ hour: 12, orders: 16, sharePercent: 100 }],
    },
  };
}

export const MANAGED_RESTAURANTS = {
  items: [
    {
      id: 'r-1',
      slug: 'comptoir',
      name: "Le Comptoir d'Oberkampf",
      city: 'Paris',
      isActive: true,
    },
    {
      id: 'r-2',
      slug: 'gones',
      name: 'Les Gones Gourmands',
      city: 'Lyon',
      isActive: true,
    },
  ],
  total: 2,
  page: 1,
  limit: 100,
};
