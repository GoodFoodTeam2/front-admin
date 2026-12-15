import { useQuery } from '@tanstack/react-query';
import { api } from '../api/http';
import type { CatalogueSchemas } from '../api/types';

export type ManagedRestaurant =
  CatalogueSchemas['ManagedRestaurantResponseDto'];
type ManagedRestaurantPage =
  CatalogueSchemas['ManagedRestaurantPageResponseDto'];

export const restaurantKeys = {
  all: ['restaurants'] as const,
  managed: () => [...restaurantKeys.all, 'managed'] as const,
};

/** Nombre maximal de restaurants par page accepté par le Catalogue. */
const PAGE_LIMIT = 100;

/** Tous les restaurants gérés par l'utilisateur (tous pour un administrateur). */
export async function fetchManagedRestaurants(): Promise<ManagedRestaurant[]> {
  const restaurants: ManagedRestaurant[] = [];
  for (let page = 1; ; page += 1) {
    const result = await api.get<ManagedRestaurantPage>(
      '/catalogue/v1/back-office/restaurants',
      {
        page,
        limit: PAGE_LIMIT,
      },
    );
    restaurants.push(...result.items);
    if (restaurants.length >= result.total || result.items.length === 0)
      return restaurants;
  }
}

export function useManagedRestaurants() {
  return useQuery({
    queryKey: restaurantKeys.managed(),
    queryFn: fetchManagedRestaurants,
    staleTime: 5 * 60_000,
  });
}
