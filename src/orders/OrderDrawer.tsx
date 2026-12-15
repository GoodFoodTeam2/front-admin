import {
  Alert,
  Button,
  Divider,
  Drawer,
  Group,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Timeline,
  Title,
} from '@mantine/core';
import { modals } from '@mantine/modals';
import {
  IconCash,
  IconChefHat,
  IconCircleCheck,
  IconCircleX,
  IconNote,
  IconReceipt,
} from '@tabler/icons-react';
import { useCurrentUser } from '../auth/useAuth';
import { QueryState } from '../components/QueryState';
import { formatCents } from '../lib/format';
import { notifyError, notifySuccess } from '../lib/notify';
import { formatDateTime } from '../lib/time';
import { formatPhone } from '../supplies/forms';
import {
  useCancelOrder,
  useOrder,
  useRefundOrder,
  useUpdatePreparation,
  type Order,
} from './api';
import { OrderStatusBadge } from './OrderStatusBadge';
import { canCancel, canRefund, customerName, NEXT_STEP } from './status';

type OrderDrawerProps = {
  restaurantId: string;
  orderId: string | null;
  onClose: () => void;
};

const STEPS = [
  { field: 'submittedAt', label: 'Commande passée', icon: IconReceipt },
  { field: 'paidAt', label: 'Paiement accepté', icon: IconCash },
  { field: 'preparingAt', label: 'Préparation lancée', icon: IconChefHat },
  {
    field: 'completedAt',
    label: 'Préparation terminée',
    icon: IconCircleCheck,
  },
  { field: 'cancelledAt', label: 'Annulée', icon: IconCircleX },
] as const;

/** Détail d'une commande : suivi, contenu, client, et actions selon le rôle. */
export function OrderDrawer({
  restaurantId,
  orderId,
  onClose,
}: OrderDrawerProps) {
  const order = useOrder(restaurantId, orderId);
  return (
    <Drawer
      opened={orderId !== null}
      onClose={onClose}
      position="right"
      size="lg"
      title={order.data ? `Commande ${order.data.orderNumber}` : 'Commande'}
    >
      <QueryState
        isLoading={order.isLoading}
        error={order.error}
        onRetry={() => void order.refetch()}
      >
        {order.data && (
          <OrderDetail restaurantId={restaurantId} order={order.data} />
        )}
      </QueryState>
    </Drawer>
  );
}

function OrderDetail({
  restaurantId,
  order,
}: {
  restaurantId: string;
  order: Order;
}) {
  const user = useCurrentUser();
  const isAdmin = user.role === 'Admin';
  const advance = useUpdatePreparation(restaurantId);
  const cancel = useCancelOrder(restaurantId);
  const refund = useRefundOrder(restaurantId);
  const next = NEXT_STEP[order.status];
  const steps = STEPS.filter((step) => order[step.field]);
  const address = order.shippingAddress;

  const onAdvance = () =>
    advance.mutate(
      { orderId: order.id, status: next!.status },
      {
        onSuccess: () => notifySuccess(`${next!.done} : ${order.orderNumber}.`),
        onError: (error) => notifyError(error),
      },
    );

  const confirm = (kind: 'cancel' | 'refund') =>
    modals.openConfirmModal({
      title:
        kind === 'cancel' ? 'Annuler la commande' : 'Rembourser la commande',
      children: (
        <Text size="sm">
          {kind === 'cancel'
            ? `La commande ${order.orderNumber}, pas encore payée, sera annulée.`
            : `${formatCents(order.grandTotalCents)} seront remboursés à ${customerName(order)}. ${
                order.status === 'completed'
                  ? 'La commande, déjà terminée, reste terminée.'
                  : 'La commande sera annulée.'
              }`}
        </Text>
      ),
      labels: {
        confirm: kind === 'cancel' ? 'Annuler la commande' : 'Rembourser',
        cancel: 'Retour',
      },
      confirmProps: { color: 'red' },
      onConfirm: () =>
        (kind === 'cancel' ? cancel : refund).mutate(order.id, {
          onSuccess: () =>
            notifySuccess(
              kind === 'cancel'
                ? `Commande ${order.orderNumber} annulée.`
                : `Remboursement de la commande ${order.orderNumber} demandé.`,
            ),
          onError: (error) => notifyError(error),
        }),
    });

  return (
    <Stack gap="lg">
      <Group justify="space-between">
        <OrderStatusBadge status={order.status} />
        <Text fw={800} fz="xl">
          {formatCents(order.grandTotalCents)}
        </Text>
      </Group>

      {next && (
        <Button
          size="md"
          color={order.status === 'paid' ? 'goodfood' : 'teal'}
          loading={advance.isPending}
          onClick={onAdvance}
        >
          {next.label}
        </Button>
      )}

      {order.notes.length > 0 && (
        <Alert
          color="goodfood"
          icon={<IconNote size={18} />}
          title="Note du client"
        >
          {order.notes.join(' · ')}
        </Alert>
      )}

      <Stack gap="xs">
        <Title order={5}>Contenu</Title>
        <Table verticalSpacing={6}>
          <Table.Tbody>
            {order.items.map((item, index) => (
              <Table.Tr key={`${item.productId}-${index}`}>
                <Table.Td w={48} fw={700}>
                  {item.quantity} ×
                </Table.Td>
                <Table.Td>
                  <Text fw={600}>{item.name}</Text>
                  {item.choices.length > 0 && (
                    <Text size="sm" c="dimmed">
                      {item.choices
                        .map(
                          (choice) => `${choice.optionLabel} : ${choice.label}`,
                        )
                        .join(' · ')}
                    </Text>
                  )}
                </Table.Td>
                <Table.Td ta="right">
                  {formatCents(item.lineTotalCents)}
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
        <Stack gap={2} ml="auto" w={240}>
          <Line label="Articles" value={order.itemsTotalCents} />
          <Line label="Livraison" value={order.shippingTotalCents} />
          {order.discountTotalCents > 0 && (
            <Line
              label={
                order.promotions
                  .map((promotion) => promotion.label)
                  .join(', ') || 'Remise'
              }
              value={-order.discountTotalCents}
            />
          )}
          <Divider my={4} />
          <Line label="Total TTC" value={order.grandTotalCents} bold />
        </Stack>
      </Stack>

      <SimpleGrid cols={{ base: 1, sm: 2 }}>
        <Stack gap={2}>
          <Title order={5}>Client</Title>
          <Text size="sm">{customerName(order)}</Text>
          <Text size="sm" c="dimmed">
            {formatPhone(order.customer.phone)}
          </Text>
          <Text size="sm" c="dimmed">
            {order.customer.email}
          </Text>
        </Stack>
        <Stack gap={2}>
          <Title order={5}>Livraison</Title>
          <Text size="sm">
            {address.line1}
            {address.line2 && `, ${address.line2}`}
          </Text>
          <Text size="sm">
            {address.postalCode} {address.city}
          </Text>
          {address.instructions && (
            <Text size="sm" c="dimmed" fs="italic">
              {address.instructions}
            </Text>
          )}
          <Text size="sm" c="dimmed">
            {order.requestedDeliveryAt
              ? `Souhaitée ${formatDateTime(order.requestedDeliveryAt)}`
              : 'Dès que possible'}
          </Text>
        </Stack>
      </SimpleGrid>

      <Stack gap="xs">
        <Title order={5}>Suivi</Title>
        <Timeline active={steps.length - 1} bulletSize={26} lineWidth={2}>
          {steps.map(({ field, label, icon: Icon }) => (
            <Timeline.Item
              key={field}
              title={label}
              bullet={<Icon size={14} />}
              color={field === 'cancelledAt' ? 'red' : 'goodfood'}
            >
              <Text size="xs" c="dimmed">
                {formatDateTime(order[field]!)}
              </Text>
            </Timeline.Item>
          ))}
        </Timeline>
      </Stack>

      {isAdmin && (canCancel(order) || canRefund(order)) && (
        <Group justify="flex-end">
          {canCancel(order) && (
            <Button
              variant="light"
              color="red"
              loading={cancel.isPending}
              onClick={() => confirm('cancel')}
            >
              Annuler la commande
            </Button>
          )}
          {canRefund(order) && (
            <Button
              variant="light"
              color="red"
              loading={refund.isPending}
              onClick={() => confirm('refund')}
            >
              Rembourser
            </Button>
          )}
        </Group>
      )}
    </Stack>
  );
}

function Line({
  label,
  value,
  bold = false,
}: {
  label: string;
  value: number;
  bold?: boolean;
}) {
  return (
    <Group justify="space-between">
      <Text size="sm" fw={bold ? 700 : 400}>
        {label}
      </Text>
      <Text size="sm" fw={bold ? 700 : 400}>
        {formatCents(value)}
      </Text>
    </Group>
  );
}
