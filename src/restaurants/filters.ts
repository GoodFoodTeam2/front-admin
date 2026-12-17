import { matchesSearch } from '../lib/search';
import type { ManagedRestaurant } from './api';

export type ActivityFilter = 'all' | 'active' | 'inactive';

/** Restaurants filtrés par nom, ville ou slug et par statut. */
export function filterRestaurants(
  restaurants: ManagedRestaurant[],
  { search, activity }: { search: string; activity: ActivityFilter },
): ManagedRestaurant[] {
  return restaurants.filter(
    (restaurant) =>
      (activity === 'all' || restaurant.isActive === (activity === 'active')) &&
      matchesSearch(search, restaurant.name, restaurant.city, restaurant.slug),
  );
}
