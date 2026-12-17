import dayjs from 'dayjs';
import 'dayjs/locale/fr';
import { useEffect, useState } from 'react';

/** Heure courante, mise à jour à intervalle régulier (durées d'attente affichées). */
export function useNow(intervalMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}

/** Minutes entières écoulées depuis une date (0 si elle est dans le futur). */
export function minutesSince(date: string | null | undefined, now: number) {
  if (!date) return null;
  return Math.max(0, Math.floor((now - new Date(date).getTime()) / 60_000));
}

/** Durée lisible : « < 1 min », « 12 min », « 1 h 05 », « 2 j ». */
export function formatDuration(minutes: number): string {
  if (minutes < 1) return '< 1 min';
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 24 * 60) {
    const hours = Math.floor(minutes / 60);
    return `${hours} h ${String(minutes % 60).padStart(2, '0')}`;
  }
  return `${Math.floor(minutes / (24 * 60))} j`;
}

/** « 14:05 » aujourd'hui, « hier 14:05 », sinon « 12 déc. 14:05 ». */
export function formatDateTime(date: string, now: number = Date.now()): string {
  const value = dayjs(date).locale('fr');
  const today = dayjs(now);
  if (value.isSame(today, 'day')) return value.format('HH:mm');
  if (value.isSame(today.subtract(1, 'day'), 'day'))
    return `hier ${value.format('HH:mm')}`;
  if (value.isSame(today.add(1, 'day'), 'day'))
    return `demain ${value.format('HH:mm')}`;
  return value.format('D MMM HH:mm');
}

export function isToday(date: string | null | undefined, now: number) {
  return Boolean(date) && dayjs(date).isSame(dayjs(now), 'day');
}
