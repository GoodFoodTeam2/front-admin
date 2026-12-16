import type { Order, OrderStatus, PreparationStatus } from './api';
import { minutesSince } from '../lib/time';

export const ORDER_STATUS: Record<
  OrderStatus,
  { label: string; color: string }
> = {
  created: { label: 'Paiement en attente', color: 'gray' },
  paid: { label: 'À préparer', color: 'goodfood' },
  preparing: { label: 'En préparation', color: 'blue' },
  completed: { label: 'Préparation terminée', color: 'teal' },
  delivered: { label: 'Livrée', color: 'green' },
  cancelled: { label: 'Annulée', color: 'red' },
};

export const ORDER_STATUS_OPTIONS = (
  Object.keys(ORDER_STATUS) as OrderStatus[]
).map((value) => ({ value, label: ORDER_STATUS[value].label }));

/** Étape suivante de la préparation, et le bouton qui la déclenche. */
export const NEXT_STEP: Partial<
  Record<
    OrderStatus,
    { status: PreparationStatus; label: string; done: string }
  >
> = {
  paid: {
    status: 'preparing',
    label: 'Lancer la préparation',
    done: 'Préparation lancée',
  },
  preparing: {
    status: 'completed',
    label: 'Préparation terminée',
    done: 'Commande prête',
  },
};

/**
 * Attente au-delà de laquelle une commande est signalée en retard : 10 min pour être
 * prise en charge après le paiement, 30 min de préparation.
 */
export const PREPARATION_DELAYS = { paid: 10, preparing: 30 } as const;

/** Depuis combien de minutes la commande attend dans son statut actuel. */
export function waitingMinutes(order: Order, now: number): number | null {
  if (order.status === 'paid') return minutesSince(order.paidAt, now);
  if (order.status === 'preparing') return minutesSince(order.preparingAt, now);
  return null;
}

export function isLate(order: Order, now: number): boolean {
  const minutes = waitingMinutes(order, now);
  if (minutes === null) return false;
  const limit =
    PREPARATION_DELAYS[order.status as keyof typeof PREPARATION_DELAYS];
  return minutes >= limit;
}

/** « 2 × Burger, 1 × Frites » */
export function itemsSummary(order: Pick<Order, 'items'>): string {
  return order.items
    .map((item) => `${item.quantity} × ${item.name}`)
    .join(', ');
}

export function itemsCount(order: Pick<Order, 'items'>): number {
  return order.items.reduce((total, item) => total + item.quantity, 0);
}

/** Une commande non payée peut être annulée sans remboursement. */
export function canCancel(order: Order): boolean {
  return order.status === 'created';
}

/** Un paiement accepté se rembourse (commande payée, en préparation ou terminée). */
export function canRefund(order: Order): boolean {
  return Boolean(order.paidAt) && order.status !== 'cancelled';
}

export function customerName(order: Pick<Order, 'customer'>): string {
  return `${order.customer.firstName} ${order.customer.lastName}`.trim();
}
