import { matchesSearch } from '../lib/search';
import type { RestaurantIngredient, Supplier } from './api';

export type StockFilter = 'all' | 'restock';

/** Ingrédients filtrés par nom (ou fournisseur), fournisseur et besoin de réapprovisionnement. */
export function filterIngredients(
  ingredients: RestaurantIngredient[],
  {
    search,
    supplierId,
    stock,
  }: { search: string; supplierId: string | null; stock: StockFilter },
): RestaurantIngredient[] {
  return ingredients.filter(
    (ingredient) =>
      (stock === 'all' || ingredient.stockStatus !== 'ok') &&
      (!supplierId || ingredient.supplier.id === supplierId) &&
      matchesSearch(search, ingredient.name, ingredient.supplier.name),
  );
}

/** Fournisseurs filtrés par nom, contact, e-mail ou téléphone. */
export function filterSuppliers(
  suppliers: Supplier[],
  search: string,
): Supplier[] {
  return suppliers.filter((supplier) =>
    matchesSearch(
      search,
      supplier.name,
      supplier.contactName,
      supplier.email,
      supplier.phone,
    ),
  );
}
