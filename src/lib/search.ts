/**
 * Texte comparable pour une recherche : sans accents, ligatures développées (« Œufs »
 * → « oeufs »), en minuscules.
 */
export function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae');
}

/** Vrai si la recherche (éventuellement vide) figure dans l'un des textes. */
export function matchesSearch(
  search: string,
  ...texts: (string | null | undefined)[]
): boolean {
  const query = normalizeSearch(search.trim());
  return (
    !query || normalizeSearch(texts.filter(Boolean).join(' ')).includes(query)
  );
}
