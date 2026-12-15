import type { Delivery, DeliveryStatus, ManualStatus } from './api';

export const DELIVERY_STATUS: Record<
  DeliveryStatus,
  { label: string; color: string }
> = {
  pending_payment: { label: 'Paiement en attente', color: 'gray' },
  scheduled: { label: 'Planifiée', color: 'night' },
  preparing: { label: 'En préparation', color: 'blue' },
  ready: { label: 'Prête à partir', color: 'goodfood' },
  in_delivery: { label: 'En route', color: 'cyan' },
  delivered: { label: 'Livrée', color: 'teal' },
  failed: { label: 'Échec', color: 'red' },
  cancelled: { label: 'Annulée', color: 'gray' },
};

export const ACTIVE_STATUSES: DeliveryStatus[] = [
  'scheduled',
  'preparing',
  'ready',
  'in_delivery',
];
export const FINAL_STATUSES: DeliveryStatus[] = [
  'delivered',
  'failed',
  'cancelled',
];

/** Statuts que le restaurant peut donner lui-même (transitions du service Livraison). */
const MANUAL_TRANSITIONS: Partial<Record<DeliveryStatus, ManualStatus[]>> = {
  scheduled: ['preparing'],
  ready: ['in_delivery'],
  in_delivery: ['delivered', 'failed'],
};

export const MANUAL_STATUS_ACTIONS: Record<
  ManualStatus,
  { label: string; done: string }
> = {
  preparing: { label: 'Passer en préparation', done: 'en préparation' },
  in_delivery: { label: 'Marquer partie', done: 'partie' },
  delivered: { label: 'Marquer livrée', done: 'livrée' },
  failed: { label: 'Signaler un échec', done: 'signalée en échec' },
};

export function nextStatuses(
  delivery: Pick<Delivery, 'status'>,
): ManualStatus[] {
  return MANUAL_TRANSITIONS[delivery.status] ?? [];
}

/** Le livreur se change tant qu'il n'est pas parti. */
export function canChangeCourier(delivery: Pick<Delivery, 'status'>): boolean {
  return ['scheduled', 'preparing', 'ready'].includes(delivery.status);
}

/** Une livraison ne part qu'avec un livreur affecté. */
export function needsCourier(
  delivery: Pick<Delivery, 'courierId'>,
  status: ManualStatus,
): boolean {
  return status === 'in_delivery' && !delivery.courierId;
}

export function shortId(id: string): string {
  return id.slice(0, 8);
}

export function contactName(delivery: Pick<Delivery, 'contact'>): string {
  return `${delivery.contact.firstName} ${delivery.contact.lastName}`.trim();
}

export type DeliveryView = 'active' | 'unassigned' | 'late' | 'done';

export const DELIVERY_VIEWS: Record<
  DeliveryView,
  {
    label: string;
    filters: { status?: DeliveryStatus[]; assigned?: boolean; late?: boolean };
    empty: string;
  }
> = {
  active: {
    label: 'En cours',
    filters: { status: ACTIVE_STATUSES },
    empty: 'Aucune livraison en cours.',
  },
  unassigned: {
    label: 'À affecter',
    filters: { status: ['scheduled', 'preparing', 'ready'], assigned: false },
    empty: 'Toutes les livraisons ont un livreur.',
  },
  late: {
    label: 'En retard',
    filters: { late: true },
    empty: 'Aucune livraison en retard.',
  },
  done: {
    label: 'Terminées',
    filters: { status: FINAL_STATUSES },
    empty: 'Aucune livraison terminée.',
  },
};
