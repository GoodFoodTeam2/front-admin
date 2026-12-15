import type { ProductSummary } from './api';

export type AvailabilityFilter = 'all' | 'available' | 'unavailable';

function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

/** Produits filtrés par recherche (nom, description) et disponibilité. */
export function filterProducts(
  products: ProductSummary[],
  search: string,
  availability: AvailabilityFilter,
): ProductSummary[] {
  const query = normalize(search.trim());
  return products.filter((product) => {
    if (availability === 'available' && !product.isAvailable) return false;
    if (availability === 'unavailable' && product.isAvailable) return false;
    if (!query) return true;
    return normalize(`${product.name} ${product.description ?? ''}`).includes(
      query,
    );
  });
}
