import { Badge, Button, Card, Group, Stack, Text } from '@mantine/core';
import { IconAlarm, IconClock } from '@tabler/icons-react';
import { formatCents } from '../lib/format';
import { formatDateTime, formatDuration } from '../lib/time';
import type { Order } from './api';
import {
  customerName,
  isLate,
  itemsSummary,
  NEXT_STEP,
  waitingMinutes,
} from './status';

type OrderCardProps = {
  order: Order;
  now: number;
  onOpen: (order: Order) => void;
  onAdvance?: (order: Order) => void;
  advancing?: boolean;
};

/** Ticket de cuisine : numéro, attente, contenu et action suivante. */
export function OrderCard({
  order,
  now,
  onOpen,
  onAdvance,
  advancing = false,
}: OrderCardProps) {
  const next = NEXT_STEP[order.status];
  const waiting = waitingMinutes(order, now);
  const late = isLate(order, now);

  return (
    <Card
      padding="md"
      radius="md"
      aria-label={`Commande ${order.orderNumber}`}
      role="article"
      style={
        late
          ? { borderColor: 'var(--mantine-color-red-5)', borderWidth: 2 }
          : undefined
      }
    >
      <Stack gap={8}>
        <Group justify="space-between" wrap="nowrap">
          <Text
            fw={700}
            component="button"
            type="button"
            onClick={() => onOpen(order)}
            style={{
              all: 'unset',
              cursor: 'pointer',
              fontWeight: 700,
              whiteSpace: 'nowrap',
            }}
          >
            {order.orderNumber}
          </Text>
          {waiting !== null && (
            <Badge
              color={late ? 'red' : 'gray'}
              variant={late ? 'filled' : 'light'}
              leftSection={
                late ? <IconAlarm size={12} /> : <IconClock size={12} />
              }
              aria-label={`${late ? 'En retard, attente' : 'Attente'} de ${formatDuration(waiting)}`}
              title={late ? 'En retard' : 'Temps d’attente'}
            >
              {formatDuration(waiting)}
            </Badge>
          )}
        </Group>
        <Text size="sm" lineClamp={3}>
          {itemsSummary(order)}
        </Text>
        {order.notes.length > 0 && (
          <Text size="sm" c="goodfood.8" fs="italic" lineClamp={2}>
            « {order.notes.join(' · ')} »
          </Text>
        )}
        <Group justify="space-between" gap="xs">
          <Text size="xs" c="dimmed">
            {customerName(order)}
            {order.requestedDeliveryAt &&
              ` · livraison ${formatDateTime(order.requestedDeliveryAt, now)}`}
          </Text>
          <Text size="sm" fw={700}>
            {formatCents(order.grandTotalCents)}
          </Text>
        </Group>
        {next && onAdvance && (
          <Button
            size="xs"
            variant={order.status === 'paid' ? 'filled' : 'light'}
            color={order.status === 'paid' ? 'goodfood' : 'teal'}
            loading={advancing}
            onClick={() => onAdvance(order)}
          >
            {next.label}
          </Button>
        )}
      </Stack>
    </Card>
  );
}
