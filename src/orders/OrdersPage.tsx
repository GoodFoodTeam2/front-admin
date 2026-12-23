import {
  Badge,
  Card,
  Group,
  Pagination,
  ScrollArea,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Table,
  Tabs,
  Text,
  Title,
} from '@mantine/core';
import {
  IconAlarm,
  IconChefHat,
  IconCircleCheck,
  IconHistory,
  IconLayoutKanban,
  IconReceipt,
} from '@tabler/icons-react';
import { useMemo, useState } from 'react';
import { PageHeader } from '../components/PageHeader';
import { QueryState } from '../components/QueryState';
import { StatCard } from '../components/StatCard';
import { formatCents, formatNumber } from '../lib/format';
import { notifyError, notifySuccess } from '../lib/notify';
import { formatDateTime, isToday, useNow } from '../lib/time';
import { RestaurantRequired } from '../restaurants/RestaurantRequired';
import {
  useOrders,
  useUpdatePreparation,
  type Order,
  type OrderStatus,
} from './api';
import { OrderCard } from './OrderCard';
import { OrderDrawer } from './OrderDrawer';
import { OrderStatusBadge } from './OrderStatusBadge';
import {
  customerName,
  isLate,
  itemsCount,
  NEXT_STEP,
  ORDER_STATUS_OPTIONS,
  waitingMinutes,
} from './status';

const PAGE_SIZE = 20;

/** Les plus anciennes d'abord : la cuisine traite dans l'ordre d'arrivée. */
function oldestFirst(orders: Order[]) {
  return [...orders].sort(
    (a, b) =>
      new Date(a.paidAt ?? a.submittedAt).getTime() -
      new Date(b.paidAt ?? b.submittedAt).getTime(),
  );
}

function Kitchen({
  restaurantId,
  onOpen,
}: {
  restaurantId: string;
  onOpen: (order: Order) => void;
}) {
  const now = useNow();
  const active = useOrders(restaurantId, {
    status: ['paid', 'preparing'],
    limit: 100,
  });
  const done = useOrders(restaurantId, {
    status: ['completed', 'delivered'],
    limit: 100,
  });
  const advance = useUpdatePreparation(restaurantId);

  const orders = useMemo(() => active.data?.items ?? [], [active.data]);
  const toPrepare = oldestFirst(orders.filter((o) => o.status === 'paid'));
  const preparing = oldestFirst(orders.filter((o) => o.status === 'preparing'));
  const completedToday = (done.data?.items ?? []).filter((order) =>
    isToday(order.completedAt, now),
  );
  const late = orders.filter((order) => isLate(order, now)).length;
  const waits = toPrepare
    .map((order) => waitingMinutes(order, now))
    .filter((minutes): minutes is number => minutes !== null);

  const onAdvance = (order: Order) => {
    const next = NEXT_STEP[order.status]!;
    advance.mutate(
      { orderId: order.id, status: next.status },
      {
        onSuccess: () => notifySuccess(`${next.done} : ${order.orderNumber}.`),
        onError: (error) => notifyError(error),
      },
    );
  };

  const column = (
    title: string,
    color: string,
    items: Order[],
    empty: string,
    withAction = true,
  ) => (
    <Card padding="md" bg="var(--mantine-color-gray-0)" shadow="none">
      <Group justify="space-between" mb="sm">
        <Title order={2} size="h4" fz="md">
          {title}
        </Title>
        <Badge
          color={color}
          variant="filled"
          aria-label={`${items.length} ${title}`}
        >
          {items.length}
        </Badge>
      </Group>
      <ScrollArea.Autosize mah={620} type="auto" offsetScrollbars>
        <Stack gap="sm">
          {items.length === 0 && (
            <Text size="sm" c="dimmed" ta="center" py="lg">
              {empty}
            </Text>
          )}
          {items.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              now={now}
              onOpen={onOpen}
              onAdvance={withAction ? onAdvance : undefined}
              advancing={
                advance.isPending && advance.variables?.orderId === order.id
              }
            />
          ))}
        </Stack>
      </ScrollArea.Autosize>
    </Card>
  );

  return (
    <>
      <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="lg" mb="xl">
        <StatCard
          label="À préparer"
          value={formatNumber(toPrepare.length)}
          icon={IconReceipt}
          hint={
            waits.length > 0
              ? `La plus ancienne attend depuis ${Math.max(...waits)} min`
              : 'Aucune commande en attente'
          }
          loading={active.isLoading}
        />
        <StatCard
          label="En préparation"
          value={formatNumber(preparing.length)}
          icon={IconChefHat}
          hint="En cuisine actuellement"
          loading={active.isLoading}
        />
        <StatCard
          label="En retard"
          value={formatNumber(late)}
          icon={IconAlarm}
          hint="Plus de 10 min d’attente ou 30 min de préparation"
          loading={active.isLoading}
        />
        <StatCard
          label="Prêtes aujourd’hui"
          value={formatNumber(completedToday.length)}
          icon={IconCircleCheck}
          hint="Préparations terminées"
          loading={done.isLoading}
        />
      </SimpleGrid>

      <QueryState
        isLoading={active.isLoading}
        error={active.error}
        onRetry={() => void active.refetch()}
      >
        <SimpleGrid cols={{ base: 1, md: 3 }} spacing="lg">
          {column(
            'À préparer',
            'goodfood',
            toPrepare,
            'Aucune commande à préparer.',
          )}
          {column('En préparation', 'blue', preparing, 'Rien en cuisine.')}
          {column(
            'Prêtes',
            'teal',
            completedToday
              .filter((order) => order.status === 'completed')
              .slice(0, 10),
            'Aucune commande terminée aujourd’hui.',
            false,
          )}
        </SimpleGrid>
      </QueryState>
    </>
  );
}

function History({
  restaurantId,
  onOpen,
}: {
  restaurantId: string;
  onOpen: (order: Order) => void;
}) {
  const [status, setStatus] = useState<OrderStatus | 'all'>('all');
  const [page, setPage] = useState(1);
  const orders = useOrders(restaurantId, {
    status: status === 'all' ? undefined : [status],
    page,
    limit: PAGE_SIZE,
  });
  const data = orders.data;

  return (
    <Card padding={0}>
      <Group p="md" justify="space-between">
        <SegmentedControl
          aria-label="Statut"
          value={status}
          onChange={(value) => {
            setStatus(value as OrderStatus | 'all');
            setPage(1);
          }}
          data={[{ value: 'all', label: 'Toutes' }, ...ORDER_STATUS_OPTIONS]}
        />
        {data && (
          <Text size="sm" c="dimmed">
            {formatNumber(data.total)} commande{data.total > 1 ? 's' : ''}
          </Text>
        )}
      </Group>
      <QueryState
        isLoading={orders.isLoading}
        error={orders.error}
        onRetry={() => void orders.refetch()}
        isEmpty={(data?.items ?? []).length === 0}
        emptyMessage="Aucune commande."
      >
        <Table.ScrollContainer minWidth={760}>
          <Table verticalSpacing="sm" horizontalSpacing="lg" highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Commande</Table.Th>
                <Table.Th>Passée</Table.Th>
                <Table.Th>Client</Table.Th>
                <Table.Th ta="right">Articles</Table.Th>
                <Table.Th ta="right">Total</Table.Th>
                <Table.Th>Statut</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {data?.items.map((order) => (
                <Table.Tr
                  key={order.id}
                  onClick={() => onOpen(order)}
                  style={{ cursor: 'pointer' }}
                >
                  <Table.Td fw={700}>{order.orderNumber}</Table.Td>
                  <Table.Td>{formatDateTime(order.submittedAt)}</Table.Td>
                  <Table.Td>{customerName(order)}</Table.Td>
                  <Table.Td ta="right">{itemsCount(order)}</Table.Td>
                  <Table.Td ta="right" fw={600}>
                    {formatCents(order.grandTotalCents)}
                  </Table.Td>
                  <Table.Td>
                    <OrderStatusBadge status={order.status} />
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        {data && data.totalPages > 1 && (
          <Group justify="center" p="md">
            <Pagination
              total={data.totalPages}
              value={page}
              onChange={setPage}
              aria-label="Pages"
            />
          </Group>
        )}
      </QueryState>
    </Card>
  );
}

function Orders({ restaurantId }: { restaurantId: string }) {
  const [openedId, setOpenedId] = useState<string | null>(null);
  const open = (order: Order) => setOpenedId(order.id);

  return (
    <>
      <PageHeader
        title="Commandes"
        description="Préparation en cuisine et historique, mis à jour en direct"
      />
      <Tabs defaultValue="kitchen" keepMounted={false}>
        <Tabs.List mb="lg">
          <Tabs.Tab
            value="kitchen"
            leftSection={<IconLayoutKanban size={16} />}
          >
            Suivi en cuisine
          </Tabs.Tab>
          <Tabs.Tab value="history" leftSection={<IconHistory size={16} />}>
            Historique
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="kitchen">
          <Kitchen restaurantId={restaurantId} onOpen={open} />
        </Tabs.Panel>
        <Tabs.Panel value="history">
          <History restaurantId={restaurantId} onOpen={open} />
        </Tabs.Panel>
      </Tabs>
      <OrderDrawer
        restaurantId={restaurantId}
        orderId={openedId}
        onClose={() => setOpenedId(null)}
      />
    </>
  );
}

export function OrdersPage() {
  return (
    <RestaurantRequired>
      {(restaurantId) => (
        <Orders key={restaurantId} restaurantId={restaurantId} />
      )}
    </RestaurantRequired>
  );
}
