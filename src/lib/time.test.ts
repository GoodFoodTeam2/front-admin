import { act, renderHook } from '@testing-library/react';
import {
  formatDateTime,
  formatDuration,
  isToday,
  minutesSince,
  useNow,
} from './time';

const NOW = new Date('2026-12-15T14:00:00').getTime();

describe('temps', () => {
  it.each([
    [0, '< 1 min'],
    [12, '12 min'],
    [65, '1 h 05'],
    [60 * 49, '2 j'],
  ])('formate %s minutes', (minutes, label) => {
    expect(formatDuration(minutes)).toBe(label);
  });

  it('compte les minutes écoulées', () => {
    expect(minutesSince(null, NOW)).toBeNull();
    expect(minutesSince('2026-12-15T13:30:30', NOW)).toBe(29);
    expect(minutesSince('2026-12-15T15:00:00', NOW)).toBe(0);
  });

  it('formate une date relative au jour courant', () => {
    expect(formatDateTime('2026-12-15T09:05:00', NOW)).toBe('09:05');
    expect(formatDateTime('2026-12-14T21:00:00', NOW)).toBe('hier 21:00');
    expect(formatDateTime('2026-12-16T12:30:00', NOW)).toBe('demain 12:30');
    expect(formatDateTime('2026-12-01T12:30:00', NOW)).toBe('1 déc. 12:30');
  });

  it('reconnaît une date du jour', () => {
    expect(isToday('2026-12-15T23:59:00', NOW)).toBe(true);
    expect(isToday('2026-12-14T23:59:00', NOW)).toBe(false);
    expect(isToday(null, NOW)).toBe(false);
  });

  it('met à jour l’heure courante', () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const { result, unmount } = renderHook(() => useNow(1000));
    expect(result.current).toBe(NOW);
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current).toBe(NOW + 1000);
    unmount();
    vi.useRealTimers();
  });
});
