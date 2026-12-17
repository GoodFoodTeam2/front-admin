import { useLocalStorage } from '@mantine/hooks';
import { useMemo, type ReactNode } from 'react';
import { useCurrentUser } from '../auth/useAuth';
import { useManagedRestaurants } from './api';
import {
  RestaurantScopeContext,
  type RestaurantScopeValue,
} from './useRestaurantScope';

/**
 * Restaurant sur lequel travaille l'utilisateur. Un franchisé est limité au restaurant de
 * son jeton (`restaurant_id`) ; un administrateur choisit un restaurant ou « tous ».
 */
export function RestaurantScopeProvider({ children }: { children: ReactNode }) {
  const user = useCurrentUser();
  const { data: restaurants = [], isLoading } = useManagedRestaurants();
  const [selectedId, setSelectedId] = useLocalStorage<string | null>({
    key: `goodfood.back-office.restaurant.${user.id}`,
    defaultValue: null,
  });

  const isAdmin = user.role === 'Admin';
  const restaurantId = isAdmin
    ? (restaurants.find((item) => item.id === selectedId)?.id ?? null)
    : user.restaurantId;

  const value = useMemo<RestaurantScopeValue>(
    () => ({
      restaurantId,
      restaurant: restaurants.find((item) => item.id === restaurantId) ?? null,
      restaurants,
      isLoading,
      canSwitch: isAdmin,
      setRestaurantId: (id) => {
        if (isAdmin) setSelectedId(id);
      },
    }),
    [restaurantId, restaurants, isLoading, isAdmin, setSelectedId],
  );

  return (
    <RestaurantScopeContext.Provider value={value}>
      {children}
    </RestaurantScopeContext.Provider>
  );
}
