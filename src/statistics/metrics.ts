import { ratio } from '../lib/format';
import type { PeriodStatistics } from './api';

const WEEKDAYS: Record<string, string> = {
  monday: 'Lundi',
  tuesday: 'Mardi',
  wednesday: 'Mercredi',
  thursday: 'Jeudi',
  friday: 'Vendredi',
  saturday: 'Samedi',
  sunday: 'Dimanche',
};

export function weekdayLabel(day: string | null | undefined): string {
  return (day && WEEKDAYS[day.toLowerCase()]) ?? day ?? '—';
}

/** Taux de livraisons réussies parmi les livraisons terminées (null sans livraison). */
export function deliverySuccessRate(
  period: PeriodStatistics | undefined,
): number | null {
  const deliveries = period?.deliveries;
  if (!deliveries) return null;
  const finished =
    (deliveries.delivered ?? 0) +
    (deliveries.failed ?? 0) +
    (deliveries.cancelled ?? 0);
  return ratio(deliveries.delivered ?? 0, finished);
}

export type AlertLevel = 'critical' | 'warning' | 'good';

export type DecisionAlert = {
  id: string;
  level: AlertLevel;
  title: string;
  detail: string;
  /** Action conseillée. */
  advice: string;
};

type AlertInput = {
  totals: {
    orders?: { placed?: number; cancelled?: number };
    payments?: { accepted?: number; refused?: number; refunded?: number };
    deliveries?: {
      delivered?: number;
      failed?: number;
      cancelled?: number;
      averageDeliveryMinutes?: number | null;
    };
  };
  products: {
    name?: string | null;
    trend?: string | null;
    quantityChangePercent?: number | null;
  }[];
  /** Restaurants sans commande sur la période (administrateur). */
  idleRestaurants?: string[];
};

/** Seuils des indicateurs décisionnels. */
export const THRESHOLDS = {
  cancellationRate: { warning: 5, critical: 10 },
  refusedPaymentRate: { warning: 5, critical: 10 },
  failedDeliveryRate: { warning: 5, critical: 10 },
  deliveryMinutes: { warning: 40, critical: 50 },
  productDrop: -30,
} as const;

function levelFor(
  value: number,
  threshold: { warning: number; critical: number },
): AlertLevel {
  if (value >= threshold.critical) return 'critical';
  if (value >= threshold.warning) return 'warning';
  return 'good';
}

const format = (value: number) =>
  value.toLocaleString('fr-FR', { maximumFractionDigits: 1 });

/** Alertes d'aide à la décision, des plus graves aux bonnes nouvelles. */
export function decisionAlerts({
  totals,
  products,
  idleRestaurants = [],
}: AlertInput): DecisionAlert[] {
  const alerts: DecisionAlert[] = [];
  const placed = totals.orders?.placed ?? 0;

  const cancellation = ratio(totals.orders?.cancelled ?? 0, placed);
  if (cancellation !== null) {
    alerts.push({
      id: 'cancellation',
      level: levelFor(cancellation, THRESHOLDS.cancellationRate),
      title: `Taux d'annulation : ${format(cancellation)} %`,
      detail: `${totals.orders?.cancelled ?? 0} commandes annulées sur ${placed}.`,
      advice:
        cancellation >= THRESHOLDS.cancellationRate.warning
          ? 'Vérifier la disponibilité des produits et les délais annoncés.'
          : 'Les annulations restent maîtrisées.',
    });
  }

  const payments =
    (totals.payments?.accepted ?? 0) + (totals.payments?.refused ?? 0);
  const refused = ratio(totals.payments?.refused ?? 0, payments);
  if (refused !== null) {
    alerts.push({
      id: 'payments',
      level: levelFor(refused, THRESHOLDS.refusedPaymentRate),
      title: `Paiements refusés : ${format(refused)} %`,
      detail: `${totals.payments?.refused ?? 0} refusés sur ${payments} tentatives.`,
      advice:
        refused >= THRESHOLDS.refusedPaymentRate.warning
          ? 'Contrôler le parcours de paiement et les incidents du prestataire.'
          : 'Le paiement en ligne fonctionne normalement.',
    });
  }

  const deliveries = totals.deliveries ?? {};
  const finished =
    (deliveries.delivered ?? 0) +
    (deliveries.failed ?? 0) +
    (deliveries.cancelled ?? 0);
  const failed = ratio(deliveries.failed ?? 0, finished);
  if (failed !== null) {
    alerts.push({
      id: 'deliveries',
      level: levelFor(failed, THRESHOLDS.failedDeliveryRate),
      title: `Livraisons échouées : ${format(failed)} %`,
      detail: `${deliveries.failed ?? 0} échecs sur ${finished} livraisons terminées.`,
      advice:
        failed >= THRESHOLDS.failedDeliveryRate.warning
          ? 'Revoir les adresses incomplètes et la disponibilité des livreurs.'
          : 'Les livraisons aboutissent.',
    });
  }

  const minutes = deliveries.averageDeliveryMinutes;
  if (minutes !== null && minutes !== undefined) {
    alerts.push({
      id: 'delivery-time',
      level: levelFor(minutes, THRESHOLDS.deliveryMinutes),
      title: `Délai moyen de livraison : ${format(minutes)} min`,
      detail: 'Du départ du restaurant à la remise au client.',
      advice:
        minutes >= THRESHOLDS.deliveryMinutes.warning
          ? 'Renforcer les livreurs aux heures de pointe.'
          : 'Les délais de livraison sont tenus.',
    });
  }

  const dropping = products.filter(
    (product) =>
      product.trend === 'down' &&
      (product.quantityChangePercent ?? 0) <= THRESHOLDS.productDrop,
  );
  if (dropping.length > 0) {
    alerts.push({
      id: 'products-down',
      level: 'warning',
      title: `${dropping.length} produit${dropping.length > 1 ? 's' : ''} en forte baisse`,
      detail: dropping
        .slice(0, 3)
        .map(
          (product) =>
            `${product.name} (${format(product.quantityChangePercent ?? 0)} %)`,
        )
        .join(', '),
      advice:
        'Envisager une promotion, une mise en avant ou un retrait de la carte.',
    });
  }

  if (idleRestaurants.length > 0) {
    alerts.push({
      id: 'idle-restaurants',
      level: 'warning',
      title: `${idleRestaurants.length} restaurant${idleRestaurants.length > 1 ? 's' : ''} sans commande`,
      detail:
        idleRestaurants.slice(0, 3).join(', ') +
        (idleRestaurants.length > 3 ? '…' : ''),
      advice: 'Vérifier les horaires d’ouverture et la visibilité de la carte.',
    });
  }

  const order: Record<AlertLevel, number> = {
    critical: 0,
    warning: 1,
    good: 2,
  };
  return alerts.sort((a, b) => order[a.level] - order[b.level]);
}

export const TREND_LABELS: Record<string, { label: string; color: string }> = {
  new: { label: 'Nouveau', color: 'blue' },
  up: { label: 'En hausse', color: 'teal' },
  stable: { label: 'Stable', color: 'gray' },
  down: { label: 'En baisse', color: 'red' },
};
