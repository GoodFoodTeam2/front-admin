import {
  Alert,
  Anchor,
  Badge,
  Button,
  Drawer,
  Group,
  SimpleGrid,
  Stack,
  Text,
  Timeline,
  Title,
} from '@mantine/core';
import { IconAlarm, IconMapPin, IconPhone } from '@tabler/icons-react';
import { formatCents } from '../lib/format';
import { formatDateTime, formatDuration } from '../lib/time';
import { formatPhone } from '../supplies/forms';
import type { Delivery } from './api';
import { DeliveryStatusBadge } from './DeliveryStatusBadge';
import {
  canChangeCourier,
  contactName,
  DELIVERY_STATUS,
  MANUAL_STATUS_ACTIONS,
  needsCourier,
  nextStatuses,
  shortId,
} from './status';
import { useDeliveryActions } from './useDeliveryActions';

type DeliveryDrawerProps = {
  restaurantId: string;
  delivery: Delivery | null;
  onAssign: (delivery: Delivery) => void;
  onClose: () => void;
};

/** Fiche logistique d'une livraison : client, adresse, livreur et historique. */
export function DeliveryDrawer({
  restaurantId,
  delivery,
  onAssign,
  onClose,
}: DeliveryDrawerProps) {
  const { setStatus, removeCourier } = useDeliveryActions(restaurantId);

  return (
    <Drawer
      opened={delivery !== null}
      onClose={onClose}
      position="right"
      size="lg"
      title={delivery ? `Livraison ${delivery.orderNumber}` : ''}
    >
      {delivery && (
        <Stack gap="lg">
          <Group justify="space-between">
            <DeliveryStatusBadge status={delivery.status} />
            <Text size="sm" c="dimmed">
              Créneau {formatDateTime(delivery.scheduledAt)}
            </Text>
          </Group>

          {delivery.late && (
            <Alert color="red" icon={<IconAlarm size={18} />} title="En retard">
              Créneau dépassé
              {delivery.delayMinutes
                ? ` de ${formatDuration(delivery.delayMinutes)}`
                : ''}
              .
            </Alert>
          )}

          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <Stack gap={4}>
              <Title order={5}>Client</Title>
              <Text size="sm">{contactName(delivery)}</Text>
              <Group gap={6}>
                <IconPhone size={14} />
                <Anchor size="sm" href={`tel:${delivery.contact.phone}`}>
                  {formatPhone(delivery.contact.phone)}
                </Anchor>
              </Group>
            </Stack>
            <Stack gap={4}>
              <Title order={5}>Adresse</Title>
              <Group gap={6} align="flex-start" wrap="nowrap">
                <IconMapPin size={14} style={{ marginTop: 3 }} />
                <Text size="sm">
                  {delivery.address.line1}
                  {delivery.address.line2 && `, ${delivery.address.line2}`}
                  <br />
                  {delivery.address.postalCode} {delivery.address.city}
                </Text>
              </Group>
              {delivery.address.instructions && (
                <Text size="sm" c="dimmed" fs="italic">
                  {delivery.address.instructions}
                </Text>
              )}
            </Stack>
          </SimpleGrid>

          <Stack gap="xs">
            <Title order={5}>Livreur</Title>
            {delivery.courierId ? (
              <Group gap="xs">
                <Badge color="night" variant="light">
                  Livreur {shortId(delivery.courierId)}
                </Badge>
                {delivery.courierAssignedAt && (
                  <Text size="sm" c="dimmed">
                    affecté {formatDateTime(delivery.courierAssignedAt)}
                  </Text>
                )}
              </Group>
            ) : (
              <Badge color="orange" variant="light">
                À affecter
              </Badge>
            )}
            {canChangeCourier(delivery) && (
              <Group gap="xs">
                <Button
                  size="xs"
                  variant="light"
                  onClick={() => onAssign(delivery)}
                >
                  {delivery.courierId
                    ? 'Changer de livreur'
                    : 'Affecter un livreur'}
                </Button>
                {delivery.courierId && (
                  <Button
                    size="xs"
                    variant="subtle"
                    color="red"
                    onClick={() => removeCourier(delivery)}
                  >
                    Retirer le livreur
                  </Button>
                )}
              </Group>
            )}
          </Stack>

          {nextStatuses(delivery).length > 0 && (
            <Group gap="xs">
              {nextStatuses(delivery).map((status) => (
                <Button
                  key={status}
                  color={status === 'failed' ? 'red' : 'goodfood'}
                  variant={status === 'failed' ? 'light' : 'filled'}
                  disabled={needsCourier(delivery, status)}
                  title={
                    needsCourier(delivery, status)
                      ? 'Affectez un livreur avant le départ'
                      : undefined
                  }
                  onClick={() => setStatus(delivery, status)}
                >
                  {MANUAL_STATUS_ACTIONS[status].label}
                </Button>
              ))}
            </Group>
          )}

          <Stack gap="xs">
            <Title order={5}>Historique</Title>
            <Timeline
              active={delivery.statusHistory.length - 1}
              bulletSize={18}
              lineWidth={2}
              color="goodfood"
            >
              {delivery.statusHistory.map((entry, index) => (
                <Timeline.Item
                  key={`${entry.status}-${index}`}
                  title={DELIVERY_STATUS[entry.status].label}
                  color={entry.status === 'failed' ? 'red' : undefined}
                >
                  <Text size="xs" c="dimmed">
                    {formatDateTime(entry.at)}
                  </Text>
                  {entry.reason && <Text size="sm">{entry.reason}</Text>}
                </Timeline.Item>
              ))}
            </Timeline>
          </Stack>

          <Text size="sm" c="dimmed">
            Frais de livraison : {formatCents(delivery.deliveryFeeCents)}
          </Text>
        </Stack>
      )}
    </Drawer>
  );
}
