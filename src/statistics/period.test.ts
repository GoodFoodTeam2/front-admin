import {
  formatRange,
  granularityFor,
  lastDays,
  periodLabel,
  previousRange,
  rangeLength,
} from './period';

describe('périodes', () => {
  it('calcule les derniers jours, aujourd’hui compris', () => {
    expect(lastDays(7, '2026-12-15')).toEqual({
      from: '2026-12-09',
      to: '2026-12-15',
    });
    expect(lastDays(1, '2026-12-15')).toEqual({
      from: '2026-12-15',
      to: '2026-12-15',
    });
  });

  it('mesure une période et donne la précédente', () => {
    const range = { from: '2026-12-01', to: '2026-12-10' };
    expect(rangeLength(range)).toBe(10);
    expect(previousRange(range)).toEqual({
      from: '2026-11-21',
      to: '2026-11-30',
    });
  });

  it('choisit le découpage selon la durée', () => {
    expect(granularityFor(lastDays(30, '2026-12-15'))).toBe('day');
    expect(granularityFor(lastDays(90, '2026-12-15'))).toBe('week');
    expect(granularityFor(lastDays(365, '2026-12-15'))).toBe('month');
  });

  it('formate libellés et périodes en français', () => {
    expect(periodLabel('2026-12-02', 'day')).toBe('2 déc.');
    expect(periodLabel('2026-12-07', 'week')).toBe('sem. 7 déc.');
    expect(periodLabel('2026-12-01', 'month')).toBe('déc. 2026');
    expect(formatRange({ from: '2026-12-15', to: '2026-12-15' })).toBe(
      '15 décembre 2026',
    );
    expect(formatRange({ from: '2026-11-16', to: '2026-12-15' })).toBe(
      '16 nov. 2026 – 15 déc. 2026',
    );
  });
});
