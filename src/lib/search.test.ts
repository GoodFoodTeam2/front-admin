import { matchesSearch, normalizeSearch } from './search';

describe('recherche', () => {
  it('ignore accents, casse et ligatures', () => {
    expect(normalizeSearch('Œufs Brûlés')).toBe('oeufs brules');
    expect(normalizeSearch('Cæsar')).toBe('caesar');
  });

  it('cherche dans plusieurs textes, une recherche vide correspond à tout', () => {
    expect(matchesSearch('  ', 'x')).toBe(true);
    expect(matchesSearch('oeuf', 'Œufs mimosa', null)).toBe(true);
    expect(matchesSearch('martin', 'Primeurs', undefined, 'MARTIN')).toBe(true);
    expect(matchesSearch('zzz', 'Primeurs')).toBe(false);
  });
});
