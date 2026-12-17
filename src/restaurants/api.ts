import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/http';
import type { AuthSchemas, CatalogueSchemas } from '../api/types';

export type ManagedRestaurant =
  CatalogueSchemas['ManagedRestaurantResponseDto'];
type ManagedRestaurantPage =
  CatalogueSchemas['ManagedRestaurantPageResponseDto'];
export type RestaurantDetail =
  CatalogueSchemas['ManagedRestaurantDetailResponseDto'];
export type RestaurantInput = CatalogueSchemas['CreateRestaurantDto'];
export type OpeningHour = CatalogueSchemas['OpeningHourInputDto'];
export type City = CatalogueSchemas['CityResponseDto'];
export type CuisineType = CatalogueSchemas['CuisineTypeListItemResponseDto'];
type AssignRoleRequest = AuthSchemas['AssignRoleRequest'];

const BASE = '/catalogue/v1/back-office/restaurants';

export const restaurantKeys = {
  all: ['restaurants'] as const,
  managed: () => [...restaurantKeys.all, 'managed'] as const,
  detail: (id: string) => [...restaurantKeys.all, 'detail', id] as const,
  cities: () => [...restaurantKeys.all, 'cities'] as const,
  cuisineTypes: () => [...restaurantKeys.all, 'cuisine-types'] as const,
};

/** Nombre maximal de restaurants par page accepté par le Catalogue. */
const PAGE_LIMIT = 100;

/** Tous les restaurants gérés par l'utilisateur (tous pour un administrateur). */
export async function fetchManagedRestaurants(): Promise<ManagedRestaurant[]> {
  const restaurants: ManagedRestaurant[] = [];
  for (let page = 1; ; page += 1) {
    const result = await api.get<ManagedRestaurantPage>(BASE, {
      page,
      limit: PAGE_LIMIT,
    });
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

/** Fiche complète d'un restaurant géré (actif ou non). */
export function useRestaurant(restaurantId: string | null) {
  return useQuery({
    queryKey: restaurantKeys.detail(restaurantId ?? ''),
    queryFn: ({ signal }) =>
      api.get<RestaurantDetail>(`${BASE}/${restaurantId}`, undefined, signal),
    enabled: Boolean(restaurantId),
  });
}

/** Référentiels du Catalogue : ils changent rarement. */
const REFERENCE = { staleTime: 60 * 60_000 } as const;

export function useCities() {
  return useQuery({
    queryKey: restaurantKeys.cities(),
    queryFn: ({ signal }) =>
      api.get<City[]>('/catalogue/v1/cities', undefined, signal),
    ...REFERENCE,
  });
}

export function useCuisineTypes() {
  return useQuery({
    queryKey: restaurantKeys.cuisineTypes(),
    queryFn: ({ signal }) =>
      api.get<CuisineType[]>('/catalogue/v1/cuisine-types', undefined, signal),
    ...REFERENCE,
  });
}

/** Toute écriture rafraîchit les restaurants (liste, fiches et sélecteur d'en-tête). */
function useRestaurantMutation<TVariables, TResult>(
  mutationFn: (variables: TVariables) => Promise<TResult>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: restaurantKeys.all }),
  });
}

export function useSaveRestaurant() {
  return useRestaurantMutation(
    ({ id, input }: { id?: string; input: RestaurantInput }) =>
      id
        ? api.patch<RestaurantDetail>(`${BASE}/${id}`, input)
        : api.post<RestaurantDetail>(BASE, input),
  );
}

export function useSetRestaurantActive() {
  return useRestaurantMutation(
    ({ id, isActive }: { id: string; isActive: boolean }) =>
      api.patch<RestaurantDetail>(`${BASE}/${id}`, { isActive }),
  );
}

export function useDeleteRestaurant() {
  return useRestaurantMutation((id: string) => api.delete(`${BASE}/${id}`));
}

/**
 * Donne au compte du propriétaire le rôle Franchisé sur le restaurant (service Auth) : son
 * prochain jeton porte `restaurant_id`, utilisé par les services Commande et Livraison.
 */
export function useAssignFranchiseOwner() {
  return useMutation({
    mutationFn: ({
      userId,
      restaurantId,
    }: {
      userId: string;
      restaurantId: string;
    }) =>
      api.put(`/auth/api/admin/users/${userId}/role`, {
        role: { name: 'Franchise' },
        restaurantId,
      } satisfies AssignRoleRequest),
  });
}
