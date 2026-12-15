import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { api } from '../api/http';
import type { DeliverySchemas } from '../api/types';

export type Delivery = DeliverySchemas['DeliveryResponse'];
export type DeliveryPage = DeliverySchemas['DeliveryPage'];
export type DeliveryStatus = DeliverySchemas['DeliveryStatus'];
export type ManualStatus = DeliverySchemas['ManualStatus'];

export type DeliveriesFilters = {
  status?: DeliveryStatus[];
  assigned?: boolean;
  late?: boolean;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
};

const base = (restaurantId: string) =>
  `/delivery/v1/back-office/restaurants/${restaurantId}/deliveries`;

export const deliveriesKeys = {
  all: (restaurantId: string) => ['deliveries', restaurantId] as const,
  list: (restaurantId: string, filters: DeliveriesFilters) =>
    [...deliveriesKeys.all(restaurantId), filters] as const,
};

const LIVE = { staleTime: 10_000, refetchInterval: 30_000 } as const;

export function useDeliveries(
  restaurantId: string,
  filters: DeliveriesFilters,
) {
  return useQuery({
    queryKey: deliveriesKeys.list(restaurantId, filters),
    queryFn: ({ signal }) =>
      api.get<DeliveryPage>(
        base(restaurantId),
        { page: 1, limit: 20, ...filters },
        signal,
      ),
    placeholderData: keepPreviousData,
    ...LIVE,
  });
}

/** Nombre de livraisons d'un filtre (une seule ligne demandée). */
export function useDeliveryCount(
  restaurantId: string,
  filters: Omit<DeliveriesFilters, 'page' | 'limit'>,
) {
  return useQuery({
    queryKey: deliveriesKeys.list(restaurantId, { ...filters, limit: 1 }),
    queryFn: ({ signal }) =>
      api.get<DeliveryPage>(
        base(restaurantId),
        { ...filters, page: 1, limit: 1 },
        signal,
      ),
    select: (page) => page.total,
    ...LIVE,
  });
}

function useDeliveryMutation<TVariables, TResult>(
  restaurantId: string,
  mutationFn: (variables: TVariables) => Promise<TResult>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: deliveriesKeys.all(restaurantId),
      }),
  });
}

export function useAssignCourier(restaurantId: string) {
  return useDeliveryMutation(
    restaurantId,
    ({ deliveryId, courierId }: { deliveryId: string; courierId: string }) =>
      api.put<Delivery>(`${base(restaurantId)}/${deliveryId}/courier`, {
        courierId,
      }),
  );
}

export function useUnassignCourier(restaurantId: string) {
  return useDeliveryMutation(restaurantId, (deliveryId: string) =>
    api.delete<Delivery>(`${base(restaurantId)}/${deliveryId}/courier`),
  );
}

export function useChangeDeliveryStatus(restaurantId: string) {
  return useDeliveryMutation(
    restaurantId,
    ({
      deliveryId,
      status,
      reason,
    }: {
      deliveryId: string;
      status: ManualStatus;
      reason?: string | null;
    }) =>
      api.post<Delivery>(`/delivery/v1/deliveries/${deliveryId}/status`, {
        status,
        ...(reason ? { reason } : {}),
      }),
  );
}
