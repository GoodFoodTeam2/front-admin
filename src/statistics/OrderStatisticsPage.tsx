import { BarChart } from '@mantine/charts';
import { SimpleGrid, Stack } from '@mantine/core';
import {
  IconBasket,
  IconCircleCheck,
  IconCircleX,
  IconShoppingBag,
} from '@tabler/icons-react';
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
import { useActivity, usePreferences } from './api';
import { PRIMARY_SERIES, SERIES_COLORS } from './colors';
import { ChartCard } from './components/ChartCard';
import { PeriodFilter } from './components/PeriodFilter';
import {
  granularityFor,
  periodLabel,
  previousRange,
  formatRange,
} from './period';
import { useStatisticsRange } from './useStatisticsRange';
import { weekdayLabel } from './metrics';

const VS_PREVIOUS = 'vs période précédente';
export function OrderStatisticsPage() {
  const [range, setRange] = useStatisticsRange();
  const granularity = granularityFor(range);
  const current = useActivity(range, granularity);
  const previous = useActivity(previousRange(range), granularity);
  const preferences = usePreferences(range);

  const totals = current.data?.totals?.orders;
  const before = previous.data?.totals?.orders;
  const placed = totals?.placed ?? 0;

  const periods = (current.data?.periods ?? []).map((period) => ({
    label: periodLabel(period.start ?? '', granularity),
    payees: period.orders?.paid ?? 0,
    terminees: period.orders?.completed ?? 0,
    annulees: period.orders?.cancelled ?? 0,
  }));
  const weekdays = (preferences.data?.weekdays ?? []).map((item) => ({
    jour: weekdayLabel(item.day),
    commandes: item.orders ?? 0,
  }));
  const hours = (preferences.data?.hours ?? []).map((item) => ({
    heure: `${item.hour} h`,
    commandes: item.orders ?? 0,
  }));

  return (
    <>
      <PageHeader
        title="Statistiques Commandes"
        description={`Volume, statuts et moments de commande · ${formatRange(range)}`}
        actions={<PeriodFilter value={range} onChange={setRange} />}
      />
      <QueryState
        isLoading={false}
        error={current.error}
        onRetry={() => void current.refetch()}
      >
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="lg" mb="xl">
          <StatCard
            label="Commandes passées"
            value={formatNumber(placed)}
            icon={IconShoppingBag}
            change={percentChange(placed, before?.placed ?? 0)}
            changeLabel={VS_PREVIOUS}
            loading={current.isLoading}
          />
          <StatCard
            label="Commandes terminées"
            value={formatNumber(totals?.completed)}
            icon={IconCircleCheck}
            change={percentChange(
              totals?.completed ?? 0,
              before?.completed ?? 0,
            )}
            changeLabel={VS_PREVIOUS}
            loading={current.isLoading}
          />
          <StatCard
            label="Taux d'annulation"
            value={formatPercent(ratio(totals?.cancelled ?? 0, placed))}
            icon={IconCircleX}
            change={percentChange(
              totals?.cancelled ?? 0,
              before?.cancelled ?? 0,
            )}
            changeLabel={VS_PREVIOUS}
            lowerIsBetter
            loading={current.isLoading}
          />
          <StatCard
            label="Panier moyen"
            value={formatCents(totals?.averageBasketCents)}
            icon={IconBasket}
            change={percentChange(
              totals?.averageBasketCents ?? 0,
              before?.averageBasketCents ?? 0,
            )}
            changeLabel={VS_PREVIOUS}
            loading={current.isLoading}
          />
        </SimpleGrid>
      </QueryState>

      <Stack gap="xl">
        <ChartCard
          title="Commandes par statut"
          description="Commandes payées, terminées et annulées sur chaque période"
          table={{
            columns: ['Période', 'Payées', 'Terminées', 'Annulées'],
            rows: periods.map((row) => [
              row.label,
              row.payees,
              row.terminees,
              row.annulees,
            ]),
          }}
        >
          <QueryState
            isLoading={current.isLoading}
            error={current.error}
            onRetry={() => void current.refetch()}
            minHeight={300}
          >
            <BarChart
              h={300}
              data={periods}
              dataKey="label"
              series={[
                { name: 'payees', label: 'Payées', color: SERIES_COLORS[0] },
                {
                  name: 'terminees',
                  label: 'Terminées',
                  color: SERIES_COLORS[1],
                },
                {
                  name: 'annulees',
                  label: 'Annulées',
                  color: SERIES_COLORS[2],
                },
              ]}
              withLegend
              legendProps={{ verticalAlign: 'top', height: 40 }}
              gridAxis="y"
              strokeDasharray="4 4"
              barProps={{ radius: [4, 4, 0, 0] }}
              yAxisProps={{ allowDecimals: false }}
              valueFormatter={(value) => formatNumber(value)}
            />
          </QueryState>
        </ChartCard>

        <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="lg">
          <ChartCard
            title="Jours de commande"
            description="Répartition des commandes par jour de la semaine"
            table={{
              columns: ['Jour', 'Commandes'],
              rows: weekdays.map((row) => [row.jour, row.commandes]),
            }}
          >
            <QueryState
              isLoading={preferences.isLoading}
              error={preferences.error}
              onRetry={() => void preferences.refetch()}
              isEmpty={weekdays.every((row) => row.commandes === 0)}
              minHeight={260}
            >
              <BarChart
                h={260}
                data={weekdays}
                dataKey="jour"
                series={[
                  {
                    name: 'commandes',
                    label: 'Commandes',
                    color: PRIMARY_SERIES,
                  },
                ]}
                gridAxis="y"
                strokeDasharray="4 4"
                barProps={{ radius: [4, 4, 0, 0] }}
                yAxisProps={{ allowDecimals: false }}
              />
            </QueryState>
          </ChartCard>
          <ChartCard
            title="Heures de commande"
            description="Les heures de pointe pour organiser la cuisine"
            table={{
              columns: ['Heure', 'Commandes'],
              rows: hours.map((row) => [row.heure, row.commandes]),
            }}
          >
            <QueryState
              isLoading={preferences.isLoading}
              error={preferences.error}
              onRetry={() => void preferences.refetch()}
              isEmpty={hours.every((row) => row.commandes === 0)}
              minHeight={260}
            >
              <BarChart
                h={260}
                data={hours}
                dataKey="heure"
                series={[
                  {
                    name: 'commandes',
                    label: 'Commandes',
                    color: PRIMARY_SERIES,
                  },
                ]}
                gridAxis="y"
                strokeDasharray="4 4"
                barProps={{ radius: [4, 4, 0, 0] }}
                yAxisProps={{ allowDecimals: false }}
              />
            </QueryState>
          </ChartCard>
        </SimpleGrid>
      </Stack>
    </>
  );
}
