import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '../api/http';
import type { ReportingSchemas } from '../api/types';
import { useRestaurantScope } from '../restaurants/useRestaurantScope';
import type { DateRange, Granularity } from './period';

export type ActivityStatistics = ReportingSchemas['ActivityStatisticsResponse'];
export type PeriodStatistics = ReportingSchemas['PeriodStatistics'];
export type RestaurantStatistics = ReportingSchemas['RestaurantStatistics'];
export type ProductInsight = ReportingSchemas['ProductInsight'];
export type ProductInsights = ReportingSchemas['ProductInsightsResponse'];
export type PreferenceInsights = ReportingSchemas['PreferenceInsightsResponse'];

const statisticsKeys = {
  all: ['statistics'] as const,
  activity: (
    restaurantId: string | null,
    range: DateRange,
    period: Granularity,
  ) =>
    [...statisticsKeys.all, 'activity', restaurantId, range, period] as const,
  restaurants: (range: DateRange) =>
    [...statisticsKeys.all, 'restaurants', range] as const,
  products: (restaurantId: string | null, range: DateRange, limit: number) =>
    [...statisticsKeys.all, 'products', restaurantId, range, limit] as const,
  preferences: (restaurantId: string | null, range: DateRange) =>
    [...statisticsKeys.all, 'preferences', restaurantId, range] as const,
};

/** Statistiques du Reporting : les données bougent à chaque commande, rafraîchies chaque minute. */
const REFRESH = {
  staleTime: 30_000,
  refetchInterval: 60_000,
  placeholderData: keepPreviousData,
};

/** Activité (commandes, paiements, livraisons) découpée par jour, semaine ou mois. */
export function useActivity(range: DateRange, period: Granularity) {
  const { restaurantId } = useRestaurantScope();
  return useQuery({
    queryKey: statisticsKeys.activity(restaurantId, range, period),
    queryFn: ({ signal }) =>
      api.get<ActivityStatistics>(
        '/reporting/v1/statistics/activity',
        { ...range, period, restaurantId },
        signal,
      ),
    ...REFRESH,
  });
}

/** Totaux par restaurant (tous pour un administrateur, le sien pour un franchisé). */
export function useRestaurantStatistics(range: DateRange) {
  return useQuery({
    queryKey: statisticsKeys.restaurants(range),
    queryFn: ({ signal }) =>
      api.get<ReportingSchemas['RestaurantStatisticsResponse']>(
        '/reporting/v1/statistics/restaurants',
        range,
        signal,
      ),
    ...REFRESH,
  });
}

/** Produits les plus vendus, comparés à la période précédente. */
export function useProductInsights(range: DateRange, limit = 20) {
  const { restaurantId } = useRestaurantScope();
  return useQuery({
    queryKey: statisticsKeys.products(restaurantId, range, limit),
    queryFn: ({ signal }) =>
      api.get<ProductInsights>(
        '/reporting/v1/insights/products',
        { ...range, limit, restaurantId },
        signal,
      ),
    ...REFRESH,
  });
}

/** Fidélité des clients, options préférées, jours et heures de commande. */
export function usePreferences(range: DateRange) {
  const { restaurantId } = useRestaurantScope();
  return useQuery({
    queryKey: statisticsKeys.preferences(restaurantId, range),
    queryFn: ({ signal }) =>
      api.get<PreferenceInsights>(
        '/reporting/v1/insights/preferences',
        { ...range, restaurantId },
        signal,
      ),
    ...REFRESH,
  });
}
