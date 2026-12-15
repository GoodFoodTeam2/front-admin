import {
  centsToEuroInput,
  euroInputToCents,
  formatCents,
  formatChange,
  formatNumber,
  formatPercent,
  percentChange,
  ratio,
} from './format';

// Espaces insécables d'Intl remplacés pour comparer
const plain = (value: string) => value.replace(/\u202f|\u00a0/g, ' ');

describe('formats', () => {
  it('affiche des centimes en euros', () => {
    expect(plain(formatCents(1845600))).toBe('18 456,00 €');
    expect(plain(formatCents(1845650, true))).toBe('18 457 €');
    expect(formatCents(null)).toBe('—');
    expect(formatCents(undefined)).toBe('—');
  });

  it('affiche nombres et pourcentages', () => {
    expect(plain(formatNumber(1256))).toBe('1 256');
    expect(formatNumber(2.345, true)).toBe('2,3');
    expect(formatNumber(null)).toBe('—');
    expect(formatNumber(Number.NaN)).toBe('—');
    expect(plain(formatPercent(87))).toBe('87 %');
    expect(formatPercent(null)).toBe('—');
    expect(formatPercent(Number.NaN)).toBe('—');
  });

  it('calcule et signe une variation', () => {
    expect(percentChange(256, 200)).toBeCloseTo(28);
    expect(percentChange(5, 0)).toBeNull();
    expect(plain(formatChange(12.5))).toBe('+12,5 %');
    expect(plain(formatChange(-2.1))).toBe('−2,1 %');
    expect(plain(formatChange(0))).toBe('0 %');
    expect(formatChange(null)).toBe('—');
  });

  it('calcule une part', () => {
    expect(ratio(1, 4)).toBe(25);
    expect(ratio(1, 0)).toBeNull();
  });

  it('convertit les saisies en euros', () => {
    expect(euroInputToCents(12.9)).toBe(1290);
    expect(euroInputToCents(0.1 + 0.2)).toBe(30);
    expect(centsToEuroInput(1290)).toBe(12.9);
  });
});
