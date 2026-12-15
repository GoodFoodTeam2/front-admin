import { matchesSearch } from '../lib/search';
import type { ProductSummary } from './api';

export type AvailabilityFilter = 'all' | 'available' | 'unavailable';

/** Produits filtrés par recherche (nom, description) et disponibilité. */
export function filterProducts(
  products: ProductSummary[],
  search: string,
  availability: AvailabilityFilter,
): ProductSummary[] {
  return products.filter((product) => {
    if (availability === 'available' && !product.isAvailable) return false;
    if (availability === 'unavailable' && product.isAvailable) return false;
    return matchesSearch(search, product.name, product.description);
  });
}
