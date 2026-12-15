import { Text } from '@mantine/core';
import { modals } from '@mantine/modals';
import { notifyError, notifySuccess } from '../lib/notify';
import {
  useChangeDeliveryStatus,
  useUnassignCourier,
  type Delivery,
  type ManualStatus,
} from './api';
import { FailureReason } from './FailureReason';
import { MANUAL_STATUS_ACTIONS } from './status';

/** Changements de statut et retrait du livreur, avec confirmation. */
export function useDeliveryActions(restaurantId: string) {
  const changeStatus = useChangeDeliveryStatus(restaurantId);
  const unassign = useUnassignCourier(restaurantId);

  const setStatus = (delivery: Delivery, status: ManualStatus) => {
    const action = MANUAL_STATUS_ACTIONS[status];
    const send = (reason?: string) =>
      changeStatus.mutate(
        { deliveryId: delivery.id, status, reason: reason?.trim() || null },
        {
          onSuccess: () =>
            notifySuccess(
              `Livraison de la commande ${delivery.orderNumber} ${action.done}.`,
            ),
          onError: (error) => notifyError(error),
        },
      );

    if (status !== 'failed') {
      send();
      return;
    }
    let reason = '';
    modals.openConfirmModal({
      title: `Échec de la livraison ${delivery.orderNumber}`,
      children: <FailureReason onChange={(value) => (reason = value)} />,
      labels: { confirm: 'Signaler l’échec', cancel: 'Annuler' },
      confirmProps: { color: 'red' },
      onConfirm: () => send(reason),
    });
  };

  const removeCourier = (delivery: Delivery) =>
    modals.openConfirmModal({
      title: 'Retirer le livreur',
      children: (
        <Text size="sm">
          La livraison de la commande {delivery.orderNumber} redeviendra à
          affecter.
        </Text>
      ),
      labels: { confirm: 'Retirer', cancel: 'Annuler' },
      confirmProps: { color: 'red' },
      onConfirm: () =>
        unassign.mutate(delivery.id, {
          onSuccess: () => notifySuccess('Livreur retiré.'),
          onError: (error) => notifyError(error),
        }),
    });

  return { setStatus, removeCourier };
}
