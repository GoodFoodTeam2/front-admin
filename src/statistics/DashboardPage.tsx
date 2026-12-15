import { AreaChart } from '@mantine/charts';
import {
  Card,
  Group,
  Progress,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import {
  IconCurrencyEuro,
  IconShoppingBag,
  IconTruckDelivery,
  IconUsers,
} from '@tabler/icons-react';
import dayjs from 'dayjs';
import { useState } from 'react';
import { PageHeader } from '../components/PageHeader';
import { QueryState } from '../components/QueryState';
import { StatCard } from '../components/StatCard';
import {
  formatCents,
  formatNumber,
  formatPercent,
  percentChange,
  ratio,
} from '../lib/format';
import { useRestaurantScope } from '../restaurants/useRestaurantScope';
import { useActivity, usePreferences, useProductInsights } from './api';
import { deliverySuccessRate } from './metrics';
import { PRIMARY_SERIES } from './colors';
import { ChartCard } from './components/ChartCard';
import { lastDays, periodLabel, toDay, type Granularity } from './period';

const VOLUME_WINDOWS: Record<Granularity, { label: string; days: number }> = {
  day: { label: 'Jour', days: 14 },
  week: { label: 'Semaine', days: 84 },
  month: { label: 'Mois', days: 365 },
};

function newCustomers(
  customers: { total?: number; returning?: number } | undefined,
): number {
  return Math.max((customers?.total ?? 0) - (customers?.returning ?? 0), 0);
}

function useTodayIndicators() {
  const today = toDay(new Date());
  const yesterday = toDay(dayjs().subtract(1, 'day'));
  const activity = useActivity({ from: yesterday, to: today }, 'day');
  const preferencesToday = usePreferences({ from: today, to: today });
  const preferencesYesterday = usePreferences({
    from: yesterday,
    to: yesterday,
  });

  const periods = activity.data?.periods ?? [];
  const before = periods.find((period) => period.start === yesterday);
  const current = periods.find((period) => period.start === today);
  const ordersToday = current?.orders?.placed ?? 0;
  const revenueToday = current?.payments?.netRevenueCents ?? 0;
  const newToday = newCustomers(preferencesToday.data?.customers);
  const deliveryRate = deliverySuccessRate(current);
  const deliveryRateBefore = deliverySuccessRate(before);

  return {
    activity,
    loadingCustomers:
      preferencesToday.isLoading || preferencesYesterday.isLoading,
    orders: {
      value: ordersToday,
      change: percentChange(ordersToday, before?.orders?.placed ?? 0),
    },
    revenue: {
      value: revenueToday,
      change: percentChange(
        revenueToday,
        before?.payments?.netRevenueCents ?? 0,
      ),
    },
    customers: {
      value: newToday,
      change: percentChange(
        newToday,
        newCustomers(preferencesYesterday.data?.customers),
      ),
    },
    delivery: {
      value: deliveryRate,
      change:
        deliveryRate !== null && deliveryRateBefore !== null
          ? percentChange(deliveryRate, deliveryRateBefore)
          : null,
    },
  };
}

function OrderVolumeCard() {
  const [granularity, setGranularity] = useState<Granularity>('day');
  const range = lastDays(VOLUME_WINDOWS[granularity].days);
  const { data, isLoading, error, refetch } = useActivity(range, granularity);
  const points = (data?.periods ?? []).map((period) => ({
    label: periodLabel(period.start ?? '', granularity),
    commandes: period.orders?.placed ?? 0,
    revenu: (period.payments?.netRevenueCents ?? 0) / 100,
  }));

  return (
    <ChartCard
      title="Volume des commandes"
      description={`${formatNumber(data?.totals?.orders?.placed)} commandes · ${formatCents(
        data?.totals?.payments?.netRevenueCents,
        true,
      )} encaissés`}
      actions={
        <SegmentedControl
          aria-label="Découpage"
          value={granularity}
          onChange={(value) => setGranularity(value as Granularity)}
          data={Object.entries(VOLUME_WINDOWS).map(([value, item]) => ({
            value,
            label: item.label,
          }))}
        />
      }
      table={{
        columns: ['Période', 'Commandes', 'Revenu net'],
        rows: points.map((point) => [
          point.label,
          point.commandes,
          formatCents(point.revenu * 100),
        ]),
      }}
    >
      <QueryState
        isLoading={isLoading}
        error={error}
        onRetry={() => void refetch()}
        minHeight={300}
      >
        <AreaChart
          h={300}
          data={points}
          dataKey="label"
          series={[
            { name: 'commandes', label: 'Commandes', color: PRIMARY_SERIES },
          ]}
          curveType="monotone"
          strokeWidth={2}
          withDots
          dotProps={{ r: 4, strokeWidth: 2, fill: '#fff' }}
          activeDotProps={{ r: 6, strokeWidth: 2, fill: '#fff' }}
          fillOpacity={0.15}
          gridAxis="xy"
          strokeDasharray="4 4"
          tickLine="y"
          valueFormatter={(value) => formatNumber(value)}
          yAxisProps={{ allowDecimals: false }}
        />
      </QueryState>
    </ChartCard>
  );
}

function TopProductsCard() {
  const range = lastDays(30);
  const { data, isLoading, error, refetch } = useProductInsights(range, 5);
  const products = data?.products ?? [];
  const max = Math.max(...products.map((product) => product.quantity ?? 0), 1);

  return (
    <Card>
      <Title order={3} fz={22} mb={4}>
        Produits les plus vendus
      </Title>
      <Text c="dimmed" size="sm" mb="lg">
        30 derniers jours
      </Text>
      <QueryState
        isLoading={isLoading}
        error={error}
        onRetry={() => void refetch()}
        isEmpty={products.length === 0}
        emptyMessage="Aucune vente sur la période."
      >
        <Stack gap="md">
          {products.map((product, index) => (
            <div key={product.productId ?? index}>
              <Group justify="space-between" mb={6} wrap="nowrap">
                <Text fw={600} truncate>
                  {index + 1}. {product.name}
                </Text>
                <Text size="sm" c="dimmed" style={{ whiteSpace: 'nowrap' }}>
                  {formatNumber(product.quantity)} vendus ·{' '}
                  {formatCents(product.revenueCents, true)}
                </Text>
              </Group>
              <Progress
                value={((product.quantity ?? 0) / max) * 100}
                color="goodfood.6"
                size="md"
                radius="xl"
                aria-label={`${product.name} : ${product.quantity} vendus`}
              />
            </div>
          ))}
        </Stack>
      </QueryState>
    </Card>
  );
}

function OrderStatusCard() {
  const { data, isLoading, error, refetch } = useActivity(
    lastDays(30),
    'month',
  );
  const orders = data?.totals?.orders;
  const placed = orders?.placed ?? 0;
  const rows = [
    { label: 'Payées', value: orders?.paid ?? 0, color: 'goodfood.6' },
    { label: 'Terminées', value: orders?.completed ?? 0, color: 'teal.7' },
    { label: 'Annulées', value: orders?.cancelled ?? 0, color: 'gray.5' },
  ];

  return (
    <Card>
      <Title order={3} fz={22} mb={4}>
        Suivi des commandes
      </Title>
      <Text c="dimmed" size="sm" mb="lg">
        30 derniers jours · panier moyen{' '}
        {formatCents(orders?.averageBasketCents)}
      </Text>
      <QueryState
        isLoading={isLoading}
        error={error}
        onRetry={() => void refetch()}
        isEmpty={placed === 0}
        emptyMessage="Aucune commande sur la période."
      >
        <Stack gap="md">
          {rows.map((row) => (
            <div key={row.label}>
              <Group justify="space-between" mb={6}>
                <Text fw={600}>{row.label}</Text>
                <Text size="sm" c="dimmed">
                  {formatNumber(row.value)} sur {formatNumber(placed)} ·{' '}
                  {formatPercent(ratio(row.value, placed))}
                </Text>
              </Group>
              <Progress
                value={ratio(row.value, placed) ?? 0}
                color={row.color}
                size="md"
                radius="xl"
                aria-label={`${row.label} : ${row.value} sur ${placed}`}
              />
            </div>
          ))}
        </Stack>
      </QueryState>
    </Card>
  );
}

export function DashboardPage() {
  const { restaurant, restaurantId } = useRestaurantScope();
  const indicators = useTodayIndicators();
  const loading = indicators.activity.isLoading;

  return (
    <>
      <PageHeader
        title="Tableau de bord"
        description={`Vue d'ensemble de votre plateforme de livraison · ${
          restaurantId
            ? (restaurant?.name ?? 'Mon restaurant')
            : 'Tous les restaurants'
        }`}
      />

      <QueryState
        isLoading={false}
        error={indicators.activity.error}
        onRetry={() => void indicators.activity.refetch()}
      >
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="lg" mb="xl">
          <StatCard
            label="Commandes aujourd'hui"
            value={formatNumber(indicators.orders.value)}
            icon={IconShoppingBag}
            change={indicators.orders.change}
            loading={loading}
          />
          <StatCard
            label="Revenu du jour"
            value={formatCents(indicators.revenue.value, true)}
            icon={IconCurrencyEuro}
            change={indicators.revenue.change}
            loading={loading}
          />
          <StatCard
            label="Nouveaux clients"
            value={formatNumber(indicators.customers.value)}
            icon={IconUsers}
            change={indicators.customers.change}
            loading={indicators.loadingCustomers}
          />
          <StatCard
            label="Livraisons réussies"
            value={formatPercent(indicators.delivery.value)}
            icon={IconTruckDelivery}
            change={indicators.delivery.change}
            hint={
              indicators.delivery.value === null
                ? 'Aucune livraison terminée aujourd’hui'
                : undefined
            }
            loading={loading}
          />
        </SimpleGrid>
      </QueryState>

      <Stack gap="xl">
        <OrderVolumeCard />
        <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="lg">
          <TopProductsCard />
          <OrderStatusCard />
        </SimpleGrid>
      </Stack>
    </>
  );
}
