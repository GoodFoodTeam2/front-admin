/** Formats d'affichage français (prix en centimes côté API, euros à l'écran). */

const euros = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'EUR',
});
const eurosRounded = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
});
const integer = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });

export function formatCents(
  cents: number | null | undefined,
  rounded = false,
): string {
  if (cents === null || cents === undefined) return '—';
  return (rounded ? eurosRounded : euros).format(cents / 100);
}

export function formatNumber(
  value: number | null | undefined,
  decimals = false,
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return (decimals ? decimal : integer).format(value);
}

export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return `${decimal.format(value)} %`;
}

/** Variation en pourcentage entre deux valeurs (null si la référence est nulle). */
export function percentChange(
  current: number,
  previous: number,
): number | null {
  if (!previous) return null;
  return ((current - previous) / previous) * 100;
}

/** Variation signée : « +12,5 % », « −2,1 % ». */
export function formatChange(value: number | null): string {
  if (value === null || Number.isNaN(value)) return '—';
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  return `${sign}${decimal.format(Math.abs(value))} %`;
}

/** Part en pourcentage (null si le total est nul). */
export function ratio(part: number, total: number): number | null {
  return total > 0 ? (part / total) * 100 : null;
}

export function euroInputToCents(value: number): number {
  return Math.round(value * 100);
}

export function centsToEuroInput(cents: number): number {
  return cents / 100;
}
