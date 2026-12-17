import { createContext, useContext } from 'react';
import type { ManagedRestaurant } from './api';

export type RestaurantScopeValue = {
  /** Restaurant sélectionné ; `null` = tous les restaurants (administrateur). */
  restaurantId: string | null;
  restaurant: ManagedRestaurant | null;
  restaurants: ManagedRestaurant[];
  isLoading: boolean;
  /** Vrai si l'utilisateur peut changer de restaurant (administrateur). */
  canSwitch: boolean;
  setRestaurantId: (id: string | null) => void;
};

export const RestaurantScopeContext =
  createContext<RestaurantScopeValue | null>(null);

export function useRestaurantScope(): RestaurantScopeValue {
  const context = useContext(RestaurantScopeContext);
  if (!context) {
    throw new Error(
      'useRestaurantScope doit être utilisé dans <RestaurantScopeProvider>.',
    );
  }
  return context;
}
