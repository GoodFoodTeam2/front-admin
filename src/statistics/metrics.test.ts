import { decisionAlerts, deliverySuccessRate, weekdayLabel } from './metrics';

describe('indicateurs', () => {
  it('traduit les jours du Reporting', () => {
    expect(weekdayLabel('tuesday')).toBe('Mardi');
    expect(weekdayLabel('Sunday')).toBe('Dimanche');
    expect(weekdayLabel('jour-x')).toBe('jour-x');
    expect(weekdayLabel(null)).toBe('—');
  });

  it('calcule le taux de livraisons réussies', () => {
    expect(
      deliverySuccessRate({
        deliveries: { delivered: 87, failed: 10, cancelled: 3 },
      }),
    ).toBe(87);
    expect(
      deliverySuccessRate({ deliveries: { delivered: 0, failed: 0 } }),
    ).toBeNull();
    expect(deliverySuccessRate({})).toBeNull();
    expect(deliverySuccessRate(undefined)).toBeNull();
  });

  it('ne lève aucune alerte sans activité', () => {
    expect(decisionAlerts({ totals: {}, products: [] })).toEqual([]);
  });

  it('classe les alertes de la plus grave à la meilleure', () => {
    const alerts = decisionAlerts({
      totals: {
        orders: { placed: 100, cancelled: 12 },
        payments: { accepted: 95, refused: 5 },
        deliveries: {
          delivered: 98,
          failed: 1,
          cancelled: 1,
          averageDeliveryMinutes: 32,
        },
      },
      products: [
        { name: 'Pizza', trend: 'down', quantityChangePercent: -45 },
        { name: 'Salade', trend: 'down', quantityChangePercent: -10 },
        { name: 'Burger', trend: 'up', quantityChangePercent: 30 },
      ],
      idleRestaurants: ['A', 'B', 'C', 'D'],
    });

    expect(alerts.map((alert) => [alert.id, alert.level])).toEqual([
      ['cancellation', 'critical'],
      ['payments', 'warning'],
      ['products-down', 'warning'],
      ['idle-restaurants', 'warning'],
      ['deliveries', 'good'],
      ['delivery-time', 'good'],
    ]);
    expect(alerts[0].title).toBe("Taux d'annulation : 12 %");
    expect(alerts[2].title).toBe('1 produit en forte baisse');
    expect(alerts[2].detail).toBe('Pizza (-45 %)');
    expect(alerts[3].detail).toBe('A, B, C…');
  });

  it('signale des livraisons lentes et en échec', () => {
    const alerts = decisionAlerts({
      totals: {
        deliveries: { delivered: 8, failed: 2, averageDeliveryMinutes: 55 },
      },
      products: [],
      idleRestaurants: ['Seul'],
    });
    const byId = Object.fromEntries(alerts.map((alert) => [alert.id, alert]));
    expect(byId.deliveries.level).toBe('critical');
    expect(byId['delivery-time'].level).toBe('critical');
    expect(byId['delivery-time'].advice).toMatch(/livreurs/);
    expect(byId['idle-restaurants'].title).toBe('1 restaurant sans commande');
  });

  it('pluralise les produits en baisse', () => {
    const alerts = decisionAlerts({
      totals: {},
      products: [
        { name: 'A', trend: 'down', quantityChangePercent: -50 },
        { name: 'B', trend: 'down', quantityChangePercent: -60 },
      ],
    });
    expect(alerts[0].title).toBe('2 produits en forte baisse');
  });
});
