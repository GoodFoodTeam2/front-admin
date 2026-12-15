import { DonutChart } from '@mantine/charts';
import {
  Card,
  Group,
  Progress,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import {
  IconHeart,
  IconRepeat,
  IconUserPlus,
  IconUsers,
} from '@tabler/icons-react';
import { PageHeader } from '../components/PageHeader';
import { QueryState } from '../components/QueryState';
import { StatCard } from '../components/StatCard';
import { formatNumber, formatPercent, percentChange } from '../lib/format';
import { usePreferences, useProductInsights } from './api';
import { SERIES_COLORS } from './colors';
import { ChartCard } from './components/ChartCard';
import { PeriodFilter } from './components/PeriodFilter';
import { formatRange, previousRange } from './period';
import { useStatisticsRange } from './useStatisticsRange';

const VS_PREVIOUS = 'vs période précédente';

export function CustomerStatisticsPage() {
  const [range, setRange] = useStatisticsRange();
  const current = usePreferences(range);
  const previous = usePreferences(previousRange(range));
  const products = useProductInsights(range, 10);

  const customers = current.data?.customers;
  const before = previous.data?.customers;
  const total = customers?.total ?? 0;
  const returning = customers?.returning ?? 0;
  const newcomers = Math.max(total - returning, 0);
  const loyal = (products.data?.products ?? [])
    .filter((product) => (product.repeatCustomers ?? 0) > 0)
    .sort((a, b) => (b.repeatCustomers ?? 0) - (a.repeatCustomers ?? 0))
    .slice(0, 5);

  return (
    <>
      <PageHeader
        title="Statistiques Clients"
        description={`Fidélité et préférences de vos clients · ${formatRange(range)}`}
        actions={<PeriodFilter value={range} onChange={setRange} />}
      />
      <QueryState
        isLoading={false}
        error={current.error}
        onRetry={() => void current.refetch()}
      >
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="lg" mb="xl">
          <StatCard
            label="Clients actifs"
            value={formatNumber(total)}
            icon={IconUsers}
            change={percentChange(total, before?.total ?? 0)}
            changeLabel={VS_PREVIOUS}
            loading={current.isLoading}
          />
          <StatCard
            label="Nouveaux clients"
            value={formatNumber(newcomers)}
            icon={IconUserPlus}
            change={percentChange(
              newcomers,
              Math.max((before?.total ?? 0) - (before?.returning ?? 0), 0),
            )}
            changeLabel={VS_PREVIOUS}
            loading={current.isLoading}
          />
          <StatCard
            label="Taux de fidélité"
            value={formatPercent(customers?.returningRatePercent)}
            icon={IconHeart}
            change={percentChange(
              customers?.returningRatePercent ?? 0,
              before?.returningRatePercent ?? 0,
            )}
            changeLabel={VS_PREVIOUS}
            loading={current.isLoading}
          />
          <StatCard
            label="Commandes par client"
            value={formatNumber(customers?.averageOrdersPerCustomer, true)}
            icon={IconRepeat}
            change={percentChange(
              customers?.averageOrdersPerCustomer ?? 0,
              before?.averageOrdersPerCustomer ?? 0,
            )}
            changeLabel={VS_PREVIOUS}
            loading={current.isLoading}
          />
        </SimpleGrid>
      </QueryState>

      <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="lg" mb="lg">
        <ChartCard
          title="Nouveaux et fidèles"
          description="Clients ayant commandé sur la période"
          table={{
            columns: ['Clients', 'Nombre'],
            rows: [
              ['Nouveaux', newcomers],
              ['Fidèles (déjà clients)', returning],
            ],
          }}
        >
          <QueryState
            isLoading={current.isLoading}
            error={current.error}
            onRetry={() => void current.refetch()}
            isEmpty={total === 0}
            emptyMessage="Aucun client sur la période."
            minHeight={240}
          >
            <Group justify="center" gap="xl">
              <DonutChart
                size={200}
                thickness={28}
                paddingAngle={2}
                withTooltip
                tooltipDataSource="segment"
                chartLabel={`${formatNumber(total)} client${total > 1 ? 's' : ''}`}
                data={[
                  {
                    name: 'Nouveaux',
                    value: newcomers,
                    color: SERIES_COLORS[0],
                  },
                  {
                    name: 'Fidèles',
                    value: returning,
                    color: SERIES_COLORS[1],
                  },
                ]}
              />
              <Stack gap="sm">
                {[
                  {
                    label: 'Nouveaux',
                    value: newcomers,
                    color: SERIES_COLORS[0],
                  },
                  {
                    label: 'Fidèles',
                    value: returning,
                    color: SERIES_COLORS[1],
                  },
                ].map((item) => (
                  <Group key={item.label} gap="xs">
                    <span
                      aria-hidden
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: 3,
                        background: item.color,
                      }}
                    />
                    <Text>
                      {item.label} : <b>{formatNumber(item.value)}</b>
                    </Text>
                  </Group>
                ))}
              </Stack>
            </Group>
          </QueryState>
        </ChartCard>

        <Card>
          <Title order={3} fz={22} mb={4}>
            Produits qui fidélisent
          </Title>
          <Text c="dimmed" size="sm" mb="lg">
            Produits recommandés par des clients déjà venus
          </Text>
          <QueryState
            isLoading={products.isLoading}
            error={products.error}
            onRetry={() => void products.refetch()}
            isEmpty={loyal.length === 0}
            emptyMessage="Pas encore de produit recommandé."
          >
            <Table verticalSpacing="sm">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Produit</Table.Th>
                  <Table.Th ta="right">Clients fidèles</Table.Th>
                  <Table.Th ta="right">Clients</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {loyal.map((product) => (
                  <Table.Tr key={product.productId}>
                    <Table.Td fw={600}>{product.name}</Table.Td>
                    <Table.Td ta="right">
                      {formatNumber(product.repeatCustomers)}
                    </Table.Td>
                    <Table.Td ta="right">
                      {formatNumber(product.customers)}
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </QueryState>
        </Card>
      </SimpleGrid>

      <Card>
        <Title order={3} fz={22} mb={4}>
          Choix préférés
        </Title>
        <Text c="dimmed" size="sm" mb="lg">
          Les options les plus demandées (cuisson, taille, accompagnement...)
        </Text>
        <QueryState
          isLoading={current.isLoading}
          error={current.error}
          onRetry={() => void current.refetch()}
          isEmpty={(current.data?.options ?? []).length === 0}
          emptyMessage="Aucune option choisie sur la période."
        >
          <SimpleGrid cols={{ base: 1, md: 2, xl: 3 }} spacing="xl">
            {(current.data?.options ?? []).map((option) => (
              <Stack key={option.option} gap="xs">
                <Text fw={700}>
                  {option.option}{' '}
                  <Text span c="dimmed" fw={400} size="sm">
                    ({formatNumber(option.quantity)} choix)
                  </Text>
                </Text>
                {(option.choices ?? []).slice(0, 4).map((choice) => (
                  <div key={choice.label}>
                    <Group justify="space-between" mb={4}>
                      <Text size="sm">{choice.label}</Text>
                      <Text size="sm" c="dimmed">
                        {formatPercent(choice.sharePercent)}
                      </Text>
                    </Group>
                    <Progress
                      value={choice.sharePercent ?? 0}
                      color="goodfood.6"
                      radius="xl"
                      aria-label={`${option.option} ${choice.label} : ${choice.sharePercent} %`}
                    />
                  </div>
                ))}
              </Stack>
            ))}
          </SimpleGrid>
        </QueryState>
      </Card>
    </>
  );
}
