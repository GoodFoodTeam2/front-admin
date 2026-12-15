import {
  Badge,
  Card,
  Group,
  SimpleGrid,
  Stack,
  Table,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import {
  IconAlertOctagon,
  IconAlertTriangle,
  IconCircleCheck,
  IconTrendingDown,
  IconTrendingUp,
} from '@tabler/icons-react';
import { useCurrentUser } from '../auth/useAuth';
import { PageHeader } from '../components/PageHeader';
import { QueryState } from '../components/QueryState';
import { formatCents, formatChange, formatNumber } from '../lib/format';
import { useRestaurantScope } from '../restaurants/useRestaurantScope';
import {
  useActivity,
  useProductInsights,
  useRestaurantStatistics,
} from './api';
import { PeriodFilter } from './components/PeriodFilter';
import { decisionAlerts, TREND_LABELS, type AlertLevel } from './metrics';
import { formatRange } from './period';
import { useStatisticsRange } from './useStatisticsRange';

const LEVELS: Record<
  AlertLevel,
  { color: string; icon: typeof IconAlertOctagon; label: string }
> = {
  critical: { color: 'red', icon: IconAlertOctagon, label: 'Critique' },
  warning: { color: 'orange', icon: IconAlertTriangle, label: 'À surveiller' },
  good: { color: 'teal', icon: IconCircleCheck, label: 'Bon' },
};

export function InsightsPage() {
  const user = useCurrentUser();
  const [range, setRange] = useStatisticsRange();
  const activity = useActivity(range, 'month');
  const products = useProductInsights(range, 50);
  const restaurants = useRestaurantStatistics(range);

  const productList = products.data?.products ?? [];
  const { restaurants: managed, restaurantId } = useRestaurantScope();
  // Restaurants actifs sans commande (administrateur, vue « tous les restaurants »)
  const withOrders = new Set(
    (restaurants.data?.restaurants ?? [])
      .filter((row) => (row.orders?.placed ?? 0) > 0)
      .map((row) => row.restaurantId),
  );
  const idle =
    user.role === 'Admin' && !restaurantId && restaurants.data
      ? managed
          .filter((item) => item.isActive && !withOrders.has(item.id))
          .map((item) => item.name)
      : [];
  const alerts = decisionAlerts({
    totals: activity.data?.totals ?? {},
    products: productList,
    idleRestaurants: idle,
  });
  const rising = productList
    .filter((product) => product.trend === 'up')
    .slice(0, 5);
  const falling = productList
    .filter((product) => product.trend === 'down')
    .slice(0, 5);

  return (
    <>
      <PageHeader
        title="Indicateurs Décisionnels"
        description={`Points d'attention et tendances de la carte · ${formatRange(range)}`}
        actions={<PeriodFilter value={range} onChange={setRange} />}
      />

      <Stack gap="xl">
        <Card>
          <Title order={3} fz={22} mb="lg">
            Points d'attention
          </Title>
          <QueryState
            isLoading={activity.isLoading || products.isLoading}
            error={activity.error ?? products.error}
            onRetry={() => {
              void activity.refetch();
              void products.refetch();
            }}
            isEmpty={alerts.length === 0}
            emptyMessage="Pas assez d'activité sur la période pour calculer des indicateurs."
          >
            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
              {alerts.map((alert) => {
                const level = LEVELS[alert.level];
                return (
                  <Card
                    key={alert.id}
                    withBorder
                    shadow="none"
                    padding="md"
                    radius="md"
                  >
                    <Group align="flex-start" wrap="nowrap" gap="md">
                      <ThemeIcon
                        color={level.color}
                        variant="light"
                        size={40}
                        radius="md"
                      >
                        <level.icon size={22} />
                      </ThemeIcon>
                      <Stack gap={4} miw={0}>
                        <Group gap="xs">
                          <Text fw={700}>{alert.title}</Text>
                          <Badge color={level.color}>{level.label}</Badge>
                        </Group>
                        <Text size="sm" c="dimmed">
                          {alert.detail}
                        </Text>
                        <Text size="sm">{alert.advice}</Text>
                      </Stack>
                    </Group>
                  </Card>
                );
              })}
            </SimpleGrid>
          </QueryState>
        </Card>

        <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="lg">
          {[
            {
              title: 'Produits en hausse',
              items: rising,
              icon: IconTrendingUp,
              color: 'teal',
            },
            {
              title: 'Produits en baisse',
              items: falling,
              icon: IconTrendingDown,
              color: 'red',
            },
          ].map((block) => (
            <Card key={block.title}>
              <Group gap="sm" mb="lg">
                <ThemeIcon color={block.color} variant="light" radius="md">
                  <block.icon size={18} />
                </ThemeIcon>
                <Title order={3} fz={22}>
                  {block.title}
                </Title>
              </Group>
              <QueryState
                isLoading={products.isLoading}
                error={products.error}
                isEmpty={block.items.length === 0}
                emptyMessage="Aucun produit dans ce cas, comparé à la période précédente."
                minHeight={120}
              >
                <Stack gap="sm">
                  {block.items.map((product) => (
                    <Group
                      key={product.productId}
                      justify="space-between"
                      wrap="nowrap"
                    >
                      <Text fw={600} truncate>
                        {product.name}
                      </Text>
                      <Text c={`${block.color}.8`} fw={700}>
                        {formatChange(product.quantityChangePercent ?? null)}
                      </Text>
                    </Group>
                  ))}
                </Stack>
              </QueryState>
            </Card>
          ))}
        </SimpleGrid>

        <Card>
          <Title order={3} fz={22} mb={4}>
            Performance des produits
          </Title>
          <Text c="dimmed" size="sm" mb="lg">
            Comparée à la période précédente de même durée
          </Text>
          <QueryState
            isLoading={products.isLoading}
            error={products.error}
            onRetry={() => void products.refetch()}
            isEmpty={productList.length === 0}
            emptyMessage="Aucune vente sur la période."
          >
            <Table.ScrollContainer minWidth={760}>
              <Table striped highlightOnHover verticalSpacing="sm">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Produit</Table.Th>
                    <Table.Th ta="right">Vendus</Table.Th>
                    <Table.Th ta="right">Évolution</Table.Th>
                    <Table.Th>Tendance</Table.Th>
                    <Table.Th ta="right">Chiffre d'affaires</Table.Th>
                    <Table.Th ta="right">Clients fidèles</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {productList.map((product) => {
                    const trend =
                      TREND_LABELS[product.trend ?? ''] ?? TREND_LABELS.stable;
                    return (
                      <Table.Tr key={product.productId}>
                        <Table.Td fw={600}>{product.name}</Table.Td>
                        <Table.Td ta="right">
                          {formatNumber(product.quantity)}
                        </Table.Td>
                        <Table.Td ta="right">
                          {formatChange(product.quantityChangePercent ?? null)}
                        </Table.Td>
                        <Table.Td>
                          <Badge color={trend.color}>{trend.label}</Badge>
                        </Table.Td>
                        <Table.Td ta="right">
                          {formatCents(product.revenueCents)}
                        </Table.Td>
                        <Table.Td ta="right">
                          {formatNumber(product.repeatCustomers)} /{' '}
                          {formatNumber(product.customers)}
                        </Table.Td>
                      </Table.Tr>
                    );
                  })}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </QueryState>
        </Card>
      </Stack>
    </>
  );
}
