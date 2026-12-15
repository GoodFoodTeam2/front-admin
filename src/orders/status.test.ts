import { makeOrder } from '../test/service';
import {
  canCancel,
  canRefund,
  customerName,
  isLate,
  itemsCount,
  itemsSummary,
  waitingMinutes,
} from './status';

const NOW = Date.now();
const ago = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();

describe('commandes', () => {
  it('résume le contenu', () => {
    const order = makeOrder();
    expect(itemsSummary(order)).toBe('2 × Burger, 1 × Frites');
    expect(itemsCount(order)).toBe(3);
    expect(customerName(order)).toBe('Léa Bernard');
  });

  it('mesure l’attente selon le statut', () => {
    expect(waitingMinutes(makeOrder({ paidAt: ago(8) }), NOW)).toBe(8);
    expect(
      waitingMinutes(
        makeOrder({ status: 'preparing', preparingAt: ago(3) }),
        NOW,
      ),
    ).toBe(3);
    expect(waitingMinutes(makeOrder({ status: 'completed' }), NOW)).toBeNull();
  });

  it('signale le retard : 10 min sans prise en charge, 30 min de préparation', () => {
    expect(isLate(makeOrder({ paidAt: ago(9) }), NOW)).toBe(false);
    expect(isLate(makeOrder({ paidAt: ago(10) }), NOW)).toBe(true);
    expect(
      isLate(makeOrder({ status: 'preparing', preparingAt: ago(29) }), NOW),
    ).toBe(false);
    expect(
      isLate(makeOrder({ status: 'preparing', preparingAt: ago(30) }), NOW),
    ).toBe(true);
    expect(isLate(makeOrder({ status: 'completed' }), NOW)).toBe(false);
  });

  it('annule une commande non payée, rembourse une commande payée', () => {
    const created = makeOrder({ status: 'created', paidAt: null });
    expect(canCancel(created)).toBe(true);
    expect(canRefund(created)).toBe(false);
    expect(canCancel(makeOrder())).toBe(false);
    expect(canRefund(makeOrder({ status: 'completed' }))).toBe(true);
    expect(canRefund(makeOrder({ status: 'cancelled' }))).toBe(false);
  });
});
