import { AreaChart, BarChart } from '@mantine/charts';
import { Card, SimpleGrid, Stack, Table, Text, Title } from '@mantine/core';
import {
  IconCash,
  IconCreditCardRefund,
  IconReceipt,
  IconWallet,
} from '@tabler/icons-react';
import { useCurrentUser } from '../auth/useAuth';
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
import { useActivity, useRestaurantStatistics } from './api';
import { PRIMARY_SERIES } from './colors';
import { ChartCard } from './components/ChartCard';
import { PeriodFilter } from './components/PeriodFilter';
import {
  formatRange,
  granularityFor,
  periodLabel,
  previousRange,
} from './period';
import { useStatisticsRange } from './useStatisticsRange';

const VS_PREVIOUS = 'vs période précédente';

export function FinanceStatisticsPage() {
  const user = useCurrentUser();
  const [range, setRange] = useStatisticsRange();
  const granularity = granularityFor(range);
  const current = useActivity(range, granularity);
  const previous = useActivity(previousRange(range), granularity);
  const byRestaurant = useRestaurantStatistics(range);

  const payments = current.data?.totals?.payments;
  const before = previous.data?.totals?.payments;
  const attempts = (payments?.accepted ?? 0) + (payments?.refused ?? 0);
  const revenue = (current.data?.periods ?? []).map((period) => ({
    label: periodLabel(period.start ?? '', granularity),
    net: (period.payments?.netRevenueCents ?? 0) / 100,
  }));
  const restaurants = [...(byRestaurant.data?.restaurants ?? [])].sort(
    (a, b) =>
      (b.payments?.netRevenueCents ?? 0) - (a.payments?.netRevenueCents ?? 0),
  );

  return (
    <>
      <PageHeader
        title="Statistiques Financières"
        description={`Chiffre d'affaires, paiements et remboursements · ${formatRange(range)}`}
        actions={<PeriodFilter value={range} onChange={setRange} />}
      />
      <QueryState
        isLoading={false}
        error={current.error}
        onRetry={() => void current.refetch()}
      >
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="lg" mb="xl">
          <StatCard
            label="Chiffre d'affaires net"
            value={formatCents(payments?.netRevenueCents, true)}
            icon={IconWallet}
            change={percentChange(
              payments?.netRevenueCents ?? 0,
              before?.netRevenueCents ?? 0,
            )}
            changeLabel={VS_PREVIOUS}
            loading={current.isLoading}
          />
          <StatCard
            label="Paiements encaissés"
            value={formatCents(payments?.acceptedAmountCents, true)}
            icon={IconCash}
            change={percentChange(
              payments?.acceptedAmountCents ?? 0,
              before?.acceptedAmountCents ?? 0,
            )}
            changeLabel={VS_PREVIOUS}
            loading={current.isLoading}
          />
          <StatCard
            label="Remboursements"
            value={formatCents(payments?.refundedAmountCents, true)}
            icon={IconCreditCardRefund}
            change={percentChange(
              payments?.refundedAmountCents ?? 0,
              before?.refundedAmountCents ?? 0,
            )}
            changeLabel={VS_PREVIOUS}
            lowerIsBetter
            loading={current.isLoading}
          />
          <StatCard
            label="Paiements refusés"
            value={formatPercent(ratio(payments?.refused ?? 0, attempts))}
            icon={IconReceipt}
            hint={`${formatNumber(payments?.refused ?? 0)} sur ${formatNumber(attempts)} tentatives`}
            loading={current.isLoading}
          />
        </SimpleGrid>
      </QueryState>

      <Stack gap="xl">
        <ChartCard
          title="Évolution du chiffre d'affaires"
          description="Paiements acceptés moins remboursements"
          table={{
            columns: ['Période', "Chiffre d'affaires net"],
            rows: revenue.map((row) => [row.label, formatCents(row.net * 100)]),
          }}
        >
          <QueryState
            isLoading={current.isLoading}
            error={current.error}
            onRetry={() => void current.refetch()}
            minHeight={300}
          >
            <AreaChart
              h={300}
              data={revenue}
              dataKey="label"
              series={[
                {
                  name: 'net',
                  label: "Chiffre d'affaires net",
                  color: PRIMARY_SERIES,
                },
              ]}
              curveType="monotone"
              strokeWidth={2}
              fillOpacity={0.15}
              gridAxis="xy"
              strokeDasharray="4 4"
              valueFormatter={(value) => formatCents(value * 100, true)}
            />
          </QueryState>
        </ChartCard>

        {user.role === 'Admin' && restaurants.length > 1 && (
          <ChartCard
            title="Chiffre d'affaires par restaurant"
            table={{
              columns: ['Restaurant', "Chiffre d'affaires net"],
              rows: restaurants.map((row) => [
                row.restaurantName ?? '—',
                formatCents(row.payments?.netRevenueCents),
              ]),
            }}
          >
            <BarChart
              h={Math.max(restaurants.length * 44, 200)}
              data={restaurants.map((row) => ({
                restaurant: row.restaurantName ?? '—',
                net: (row.payments?.netRevenueCents ?? 0) / 100,
              }))}
              dataKey="restaurant"
              orientation="vertical"
              yAxisProps={{ width: 190 }}
              series={[
                {
                  name: 'net',
                  label: "Chiffre d'affaires net",
                  color: PRIMARY_SERIES,
                },
              ]}
              gridAxis="x"
              strokeDasharray="4 4"
              barProps={{ radius: [0, 4, 4, 0] }}
              valueFormatter={(value) => formatCents(value * 100, true)}
            />
          </ChartCard>
        )}

        <Card>
          <Title order={3} fz={22} mb={4}>
            Détail par restaurant
          </Title>
          <Text c="dimmed" size="sm" mb="lg">
            Du plus gros chiffre d'affaires au plus petit
          </Text>
          <QueryState
            isLoading={byRestaurant.isLoading}
            error={byRestaurant.error}
            onRetry={() => void byRestaurant.refetch()}
            isEmpty={restaurants.length === 0}
          >
            <Table.ScrollContainer minWidth={720}>
              <Table striped highlightOnHover verticalSpacing="sm">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Restaurant</Table.Th>
                    <Table.Th ta="right">Commandes payées</Table.Th>
                    <Table.Th ta="right">Panier moyen</Table.Th>
                    <Table.Th ta="right">Encaissé</Table.Th>
                    <Table.Th ta="right">Remboursé</Table.Th>
                    <Table.Th ta="right">Net</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {restaurants.map((row) => (
                    <Table.Tr key={row.restaurantId}>
                      <Table.Td fw={600}>{row.restaurantName}</Table.Td>
                      <Table.Td ta="right">
                        {formatNumber(row.orders?.paid)}
                      </Table.Td>
                      <Table.Td ta="right">
                        {formatCents(row.orders?.averageBasketCents)}
                      </Table.Td>
                      <Table.Td ta="right">
                        {formatCents(row.payments?.acceptedAmountCents)}
                      </Table.Td>
                      <Table.Td ta="right">
                        {formatCents(row.payments?.refundedAmountCents)}
                      </Table.Td>
                      <Table.Td ta="right" fw={700}>
                        {formatCents(row.payments?.netRevenueCents)}
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </QueryState>
        </Card>
      </Stack>
    </>
  );
}
