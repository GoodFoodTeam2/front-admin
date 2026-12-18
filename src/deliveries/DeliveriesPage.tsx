import {
  ActionIcon,
  Anchor,
  Badge,
  Card,
  Group,
  Menu,
  Pagination,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Table,
  Text,
  VisuallyHidden,
} from '@mantine/core';
import {
  IconAlarm,
  IconCircleCheck,
  IconDots,
  IconEye,
  IconMotorbike,
  IconUserPlus,
  IconUserX,
  IconUserQuestion,
} from '@tabler/icons-react';
import dayjs from 'dayjs';
import { useState } from 'react';
import { PageHeader } from '../components/PageHeader';
import { QueryState } from '../components/QueryState';
import { StatCard } from '../components/StatCard';
import { formatNumber } from '../lib/format';
import { formatDateTime, formatDuration } from '../lib/time';
import { RestaurantRequired } from '../restaurants/RestaurantRequired';
import { formatPhone } from '../supplies/forms';
import { useDeliveries, useDeliveryCount, type Delivery } from './api';
import { AssignCourierModal } from './AssignCourierModal';
import { DeliveryDrawer } from './DeliveryDrawer';
import { DeliveryStatusBadge } from './DeliveryStatusBadge';
import {
  ACTIVE_STATUSES,
  canChangeCourier,
  contactName,
  DELIVERY_VIEWS,
  MANUAL_STATUS_ACTIONS,
  needsCourier,
  nextStatuses,
  shortId,
  type DeliveryView,
} from './status';
import { useDeliveryActions } from './useDeliveryActions';

const PAGE_SIZE = 20;
const NOWRAP = { whiteSpace: 'nowrap' } as const;

function today() {
  const start = dayjs().startOf('day');
  return {
    from: start.toISOString(),
    to: start.add(1, 'day').toISOString(),
  };
}

function Deliveries({ restaurantId }: { restaurantId: string }) {
  const [view, setView] = useState<DeliveryView>('active');
  const [page, setPage] = useState(1);
  const [openedId, setOpenedId] = useState<string | null>(null);
  const [assigning, setAssigning] = useState<Delivery | null>(null);
  const [day] = useState(today);
  const { setStatus, removeCourier } = useDeliveryActions(restaurantId);

  const deliveries = useDeliveries(restaurantId, {
    ...DELIVERY_VIEWS[view].filters,
    page,
    limit: PAGE_SIZE,
  });
  const unassigned = useDeliveryCount(
    restaurantId,
    DELIVERY_VIEWS.unassigned.filters,
  );
  const onTheRoad = useDeliveryCount(restaurantId, { status: ['in_delivery'] });
  const late = useDeliveryCount(restaurantId, { late: true });
  const deliveredToday = useDeliveryCount(restaurantId, {
    status: ['delivered'],
    ...day,
  });

  const items = deliveries.data?.items ?? [];
  const [lastOpened, setLastOpened] = useState<Delivery | null>(null);
  const opened =
    items.find((delivery) => delivery.id === openedId) ??
    (openedId ? lastOpened : null);
  const open = (delivery: Delivery) => {
    setLastOpened(delivery);
    setOpenedId(delivery.id);
  };

  const viewLabel = (key: DeliveryView) => {
    const count =
      key === 'unassigned'
        ? unassigned.data
        : key === 'late'
          ? late.data
          : undefined;
    return count
      ? `${DELIVERY_VIEWS[key].label} (${count})`
      : DELIVERY_VIEWS[key].label;
  };

  return (
    <>
      <PageHeader
        title="Livraisons"
        description="Créneaux, affectation des livreurs et suivi des tournées"
      />

      <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="lg" mb="xl">
        <StatCard
          label="À affecter"
          value={formatNumber(unassigned.data ?? 0)}
          icon={IconUserQuestion}
          hint="Livraisons sans livreur"
          loading={unassigned.isLoading}
        />
        <StatCard
          label="En route"
          value={formatNumber(onTheRoad.data ?? 0)}
          icon={IconMotorbike}
          hint="Parties avec un livreur"
          loading={onTheRoad.isLoading}
        />
        <StatCard
          label="En retard"
          value={formatNumber(late.data ?? 0)}
          icon={IconAlarm}
          hint="Créneau dépassé, pas encore livrées"
          loading={late.isLoading}
        />
        <StatCard
          label="Livrées aujourd’hui"
          value={formatNumber(deliveredToday.data ?? 0)}
          icon={IconCircleCheck}
          hint="Créneaux du jour"
          loading={deliveredToday.isLoading}
        />
      </SimpleGrid>

      <Card padding={0}>
        <Group p="md" justify="space-between">
          <SegmentedControl
            aria-label="Livraisons affichées"
            value={view}
            onChange={(value) => {
              setView(value as DeliveryView);
              setPage(1);
            }}
            data={(Object.keys(DELIVERY_VIEWS) as DeliveryView[]).map(
              (key) => ({
                value: key,
                label: viewLabel(key),
              }),
            )}
          />
          {deliveries.data && (
            <Text size="sm" c="dimmed">
              {formatNumber(deliveries.data.total)} livraison
              {deliveries.data.total > 1 ? 's' : ''}
            </Text>
          )}
        </Group>

        <QueryState
          isLoading={deliveries.isLoading}
          error={deliveries.error}
          onRetry={() => void deliveries.refetch()}
          isEmpty={items.length === 0}
          emptyMessage={DELIVERY_VIEWS[view].empty}
        >
          <Table.ScrollContainer minWidth={1000}>
            <Table verticalSpacing="sm" horizontalSpacing="lg" highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Créneau</Table.Th>
                  <Table.Th>Commande</Table.Th>
                  <Table.Th>Client</Table.Th>
                  <Table.Th>Adresse</Table.Th>
                  <Table.Th>Livreur</Table.Th>
                  <Table.Th>Statut</Table.Th>
                  <Table.Th w={60}>
                    <VisuallyHidden>Actions</VisuallyHidden>
                  </Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {items.map((delivery) => (
                  <Table.Tr key={delivery.id}>
                    <Table.Td style={NOWRAP}>
                      <Stack gap={2}>
                        <Text fw={600}>
                          {formatDateTime(delivery.scheduledAt)}
                        </Text>
                        {delivery.late && (
                          <Badge
                            color="red"
                            size="sm"
                            leftSection={<IconAlarm size={12} />}
                          >
                            Retard
                            {delivery.delayMinutes
                              ? ` ${formatDuration(delivery.delayMinutes)}`
                              : ''}
                          </Badge>
                        )}
                      </Stack>
                    </Table.Td>
                    <Table.Td style={NOWRAP}>
                      <Anchor
                        component="button"
                        type="button"
                        fw={700}
                        c="inherit"
                        onClick={() => open(delivery)}
                      >
                        {delivery.orderNumber}
                      </Anchor>
                    </Table.Td>
                    <Table.Td style={NOWRAP}>
                      <Text size="sm">{contactName(delivery)}</Text>
                      <Text size="sm" c="dimmed">
                        {formatPhone(delivery.contact.phone)}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm">{delivery.address.line1}</Text>
                      <Text size="sm" c="dimmed">
                        {delivery.address.postalCode} {delivery.address.city}
                      </Text>
                    </Table.Td>
                    <Table.Td style={NOWRAP}>
                      {delivery.courierId ? (
                        <Badge color="night" variant="light">
                          {shortId(delivery.courierId)}
                        </Badge>
                      ) : ACTIVE_STATUSES.includes(delivery.status) ? (
                        <Badge color="orange" variant="light">
                          À affecter
                        </Badge>
                      ) : (
                        <Text c="dimmed">—</Text>
                      )}
                    </Table.Td>
                    <Table.Td style={NOWRAP}>
                      <DeliveryStatusBadge status={delivery.status} />
                    </Table.Td>
                    <Table.Td style={NOWRAP}>
                      <Menu position="bottom-end" shadow="md">
                        <Menu.Target>
                          <ActionIcon
                            variant="subtle"
                            color="gray"
                            aria-label={`Actions pour ${delivery.orderNumber}`}
                          >
                            <IconDots size={18} />
                          </ActionIcon>
                        </Menu.Target>
                        <Menu.Dropdown>
                          <Menu.Item
                            leftSection={<IconEye size={16} />}
                            onClick={() => open(delivery)}
                          >
                            Détail
                          </Menu.Item>
                          {canChangeCourier(delivery) && (
                            <Menu.Item
                              leftSection={<IconUserPlus size={16} />}
                              onClick={() => setAssigning(delivery)}
                            >
                              {delivery.courierId
                                ? 'Changer de livreur'
                                : 'Affecter un livreur'}
                            </Menu.Item>
                          )}
                          {canChangeCourier(delivery) && delivery.courierId && (
                            <Menu.Item
                              leftSection={<IconUserX size={16} />}
                              onClick={() => removeCourier(delivery)}
                            >
                              Retirer le livreur
                            </Menu.Item>
                          )}
                          {nextStatuses(delivery).length > 0 && (
                            <Menu.Divider />
                          )}
                          {nextStatuses(delivery).map((status) => (
                            <Menu.Item
                              key={status}
                              color={status === 'failed' ? 'red' : undefined}
                              disabled={needsCourier(delivery, status)}
                              onClick={() => setStatus(delivery, status)}
                            >
                              {MANUAL_STATUS_ACTIONS[status].label}
                            </Menu.Item>
                          ))}
                        </Menu.Dropdown>
                      </Menu>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
          {deliveries.data && deliveries.data.totalPages > 1 && (
            <Group justify="center" p="md">
              <Pagination
                total={deliveries.data.totalPages}
                value={page}
                onChange={setPage}
              />
            </Group>
          )}
        </QueryState>
      </Card>

      <DeliveryDrawer
        restaurantId={restaurantId}
        delivery={opened}
        onAssign={setAssigning}
        onClose={() => setOpenedId(null)}
      />
      <AssignCourierModal
        restaurantId={restaurantId}
        delivery={assigning}
        onClose={() => setAssigning(null)}
      />
    </>
  );
}

export function DeliveriesPage() {
  return (
    <RestaurantRequired>
      {(restaurantId) => (
        <Deliveries key={restaurantId} restaurantId={restaurantId} />
      )}
    </RestaurantRequired>
  );
}
