import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { api } from '../api/http';
import type { OrderSchemas } from '../api/types';

export type Order = OrderSchemas['OrderResponseDto'];
export type OrderPage = OrderSchemas['OrderPageResponseDto'];
export type OrderStatus = Order['status'];
export type PreparationStatus =
  OrderSchemas['UpdatePreparationStatusDto']['status'];
export type Payment = OrderSchemas['PaymentResponseDto'];

const base = (restaurantId: string) =>
  `/order/v1/back-office/restaurants/${restaurantId}/orders`;

export const ordersKeys = {
  all: (restaurantId: string) => ['orders', restaurantId] as const,
  list: (restaurantId: string, filters: OrdersFilters) =>
    [...ordersKeys.all(restaurantId), 'list', filters] as const,
  detail: (restaurantId: string, orderId: string) =>
    [...ordersKeys.all(restaurantId), 'detail', orderId] as const,
};

export type OrdersFilters = {
  status?: OrderStatus[];
  page?: number;
  limit?: number;
};

/** La cuisine suit les commandes en direct : rafraîchissement toutes les 20 s. */
const LIVE = { staleTime: 10_000, refetchInterval: 20_000 } as const;

export function useOrders(restaurantId: string, filters: OrdersFilters) {
  return useQuery({
    queryKey: ordersKeys.list(restaurantId, filters),
    queryFn: ({ signal }) =>
      api.get<OrderPage>(
        base(restaurantId),
        { page: 1, limit: 20, ...filters },
        signal,
      ),
    placeholderData: keepPreviousData,
    ...LIVE,
  });
}

export function useOrder(restaurantId: string, orderId: string | null) {
  return useQuery({
    queryKey: ordersKeys.detail(restaurantId, orderId ?? ''),
    queryFn: ({ signal }) =>
      api.get<Order>(`${base(restaurantId)}/${orderId}`, undefined, signal),
    enabled: Boolean(orderId),
    ...LIVE,
  });
}

/** Une commande change : listes, détail, et livraisons qui en dépendent. */
function useOrderMutation<TVariables, TResult>(
  restaurantId: string,
  mutationFn: (variables: TVariables) => Promise<TResult>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: ordersKeys.all(restaurantId),
        }),
        queryClient.invalidateQueries({
          queryKey: ['deliveries', restaurantId],
        }),
      ]),
  });
}

/** Franchisé ou administrateur : prise en charge puis fin de préparation. */
export function useUpdatePreparation(restaurantId: string) {
  return useOrderMutation(
    restaurantId,
    ({ orderId, status }: { orderId: string; status: PreparationStatus }) =>
      api.patch<Order>(`${base(restaurantId)}/${orderId}/status`, { status }),
  );
}

/** Administrateur : annulation d'une commande pas encore payée. */
export function useCancelOrder(restaurantId: string) {
  return useOrderMutation(restaurantId, (orderId: string) =>
    api.patch<Order>(`/order/v1/back-office/orders/${orderId}/status`, {
      status: 'cancelled',
    }),
  );
}

/** Administrateur : remboursement intégral (annule la commande si elle n'est pas terminée). */
export function useRefundOrder(restaurantId: string) {
  return useOrderMutation(restaurantId, (orderId: string) =>
    api.post<Payment>(`/order/v1/back-office/orders/${orderId}/refund`),
  );
}
