import { useSearchParams } from 'react-router';
import {
  lastDays,
  MAX_RANGE_DAYS,
  rangeLength,
  type DateRange,
} from './period';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Période des pages de statistiques, gardée dans l'URL (?du=...&au=...) : 30 jours par défaut. */
export function useStatisticsRange(): [DateRange, (range: DateRange) => void] {
  const [params, setParams] = useSearchParams();
  const from = params.get('du');
  const to = params.get('au');
  const candidate =
    from && to && DAY.test(from) && DAY.test(to) ? { from, to } : null;
  const valid =
    candidate &&
    rangeLength(candidate) >= 1 &&
    rangeLength(candidate) <= MAX_RANGE_DAYS;
  const range = valid ? candidate : lastDays(30);

  const setRange = (next: DateRange) =>
    setParams(
      (current) => {
        current.set('du', next.from);
        current.set('au', next.to);
        return current;
      },
      { replace: true },
    );

  return [range, setRange];
}
