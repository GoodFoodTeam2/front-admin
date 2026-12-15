import dayjs from 'dayjs';
import 'dayjs/locale/fr';

/** Période inclusive au format du Reporting (AAAA-MM-JJ). */
export type DateRange = { from: string; to: string };
export type Granularity = 'day' | 'week' | 'month';

export const DATE_FORMAT = 'YYYY-MM-DD';
/** Limite du Reporting : 366 jours par requête. */
export const MAX_RANGE_DAYS = 366;

export const PRESETS = [
  { value: '7', label: '7 jours' },
  { value: '30', label: '30 jours' },
  { value: '90', label: '90 jours' },
  { value: '365', label: '12 mois' },
] as const;

export type PresetValue = (typeof PRESETS)[number]['value'];

export function toDay(date: dayjs.ConfigType): string {
  return dayjs(date).format(DATE_FORMAT);
}

/** Les `days` derniers jours, aujourd'hui compris. */
export function lastDays(
  days: number,
  today: dayjs.ConfigType = new Date(),
): DateRange {
  const end = dayjs(today);
  return { from: toDay(end.subtract(days - 1, 'day')), to: toDay(end) };
}

export function rangeLength(range: DateRange): number {
  return dayjs(range.to).diff(dayjs(range.from), 'day') + 1;
}

/** Période de même durée juste avant (comparaisons « vs période précédente »). */
export function previousRange(range: DateRange): DateRange {
  const length = rangeLength(range);
  const to = dayjs(range.from).subtract(1, 'day');
  return { from: toDay(to.subtract(length - 1, 'day')), to: toDay(to) };
}

/** Découpage adapté à la durée : jour jusqu'à 45 jours, semaine jusqu'à 180, sinon mois. */
export function granularityFor(range: DateRange): Granularity {
  const length = rangeLength(range);
  if (length <= 45) return 'day';
  if (length <= 180) return 'week';
  return 'month';
}

const LABEL_FORMATS: Record<Granularity, string> = {
  day: 'D MMM',
  week: '[sem.] D MMM',
  month: 'MMM YYYY',
};

/** Libellé court d'une période pour un axe de graphique. */
export function periodLabel(start: string, granularity: Granularity): string {
  return dayjs(start).locale('fr').format(LABEL_FORMATS[granularity]);
}

export function formatRange(range: DateRange): string {
  const from = dayjs(range.from).locale('fr');
  const to = dayjs(range.to).locale('fr');
  return range.from === range.to
    ? from.format('D MMMM YYYY')
    : `${from.format('D MMM YYYY')} – ${to.format('D MMM YYYY')}`;
}
