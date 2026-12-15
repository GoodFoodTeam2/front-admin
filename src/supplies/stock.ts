import {
  IconAlertOctagon,
  IconAlertTriangle,
  IconCircleCheck,
  type Icon,
} from '@tabler/icons-react';
import { ApiError } from '../api/errors';
import type { StockStatus } from './api';

/** Seuil du service Catalogue : en dessous, le stock est bas (à 0, en rupture). */
export const LOW_STOCK_THRESHOLD = 5;

export const STOCK_STATUS: Record<
  StockStatus,
  { label: string; color: string; icon: Icon }
> = {
  out_of_stock: { label: 'Rupture', color: 'red', icon: IconAlertOctagon },
  low: { label: 'Stock bas', color: 'orange', icon: IconAlertTriangle },
  ok: { label: 'En stock', color: 'teal', icon: IconCircleCheck },
};

const SEVERITY: Record<StockStatus, number> = {
  out_of_stock: 0,
  low: 1,
  ok: 2,
};

type Stocked = {
  name: string;
  stockQuantity: number;
  stockStatus: StockStatus;
};

/** Ruptures d'abord, puis stocks bas, puis le reste ; par quantité puis par nom. */
export function sortByUrgency<T extends Stocked>(items: T[]): T[] {
  return [...items].sort(
    (a, b) =>
      SEVERITY[a.stockStatus] - SEVERITY[b.stockStatus] ||
      a.stockQuantity - b.stockQuantity ||
      a.name.localeCompare(b.name, 'fr'),
  );
}

export function stockSummary(items: Stocked[]) {
  const outOfStock = items.filter(
    (item) => item.stockStatus === 'out_of_stock',
  );
  const low = items.filter((item) => item.stockStatus === 'low');
  return {
    total: items.length,
    outOfStock: outOfStock.length,
    low: low.length,
    toRestock: outOfStock.length + low.length,
  };
}

/** Phrase d'alerte : « 2 ruptures et 3 stocks bas », ou null si tout va bien. */
export function stockAlertMessage(summary: {
  outOfStock: number;
  low: number;
}) {
  const parts = [
    summary.outOfStock > 0 &&
      `${summary.outOfStock} rupture${summary.outOfStock > 1 ? 's' : ''}`,
    summary.low > 0 && `${summary.low} stock${summary.low > 1 ? 's' : ''} bas`,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(' et ') : null;
}

export type ImportLineError = { line: number; errors: string[] };

/** Erreurs ligne par ligne d'un import CSV refusé par le service. */
export function importLineErrors(error: unknown): ImportLineError[] {
  if (!(error instanceof ApiError) || error.status !== 400) return [];
  const body = error.body as { errors?: unknown } | undefined;
  if (!Array.isArray(body?.errors)) return [];
  return body.errors.filter(
    (item): item is ImportLineError =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as ImportLineError).line === 'number' &&
      Array.isArray((item as ImportLineError).errors),
  );
}
