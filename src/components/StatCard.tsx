import { Card, Group, Skeleton, Stack, Text } from '@mantine/core';
import type { Icon } from '@tabler/icons-react';
import { formatChange } from '../lib/format';
import { IconTile } from './IconTile';

type StatCardProps = {
  label: string;
  value: string;
  icon: Icon;
  /** Variation en % par rapport à la référence (null : non calculable). */
  change?: number | null;
  /** Référence de la variation (« vs hier », « vs période précédente »). */
  changeLabel?: string;
  /** Une baisse est une bonne nouvelle (annulations, retards...). */
  lowerIsBetter?: boolean;
  /** Précision affichée à la place de la variation (« — vs hier » sinon). */
  hint?: string;
  loading?: boolean;
};

/** Indicateur clé de la maquette : libellé, grande valeur, variation colorée. */
export function StatCard({
  label,
  value,
  icon,
  change,
  changeLabel = 'vs hier',
  lowerIsBetter = false,
  hint,
  loading = false,
}: StatCardProps) {
  const hasChange =
    change !== undefined && change !== null && !Number.isNaN(change);
  const good = hasChange && (lowerIsBetter ? change < 0 : change > 0);
  const bad = hasChange && (lowerIsBetter ? change > 0 : change < 0);

  return (
    <Card h="100%" aria-label={label} role="group">
      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="md">
        <Stack gap={8} miw={0}>
          <Text c="dimmed" size="md" lh={1.35}>
            {label}
          </Text>
          {loading ? (
            <Skeleton h={34} w={110} />
          ) : (
            <Text fz={30} fw={700} lh={1.1} c="night.9">
              {value}
            </Text>
          )}
        </Stack>
        <IconTile icon={icon} size={52} />
      </Group>
      <Group gap={6} mt="md" mih={22}>
        {loading ? (
          <Skeleton h={16} w={120} />
        ) : hasChange ? (
          <>
            <Text fw={600} c={good ? 'teal.8' : bad ? 'red.8' : 'dimmed'}>
              {formatChange(change)}
            </Text>
            <Text c="dimmed">{changeLabel}</Text>
          </>
        ) : hint ? (
          <Text c="dimmed" size="sm">
            {hint}
          </Text>
        ) : (
          <>
            <Text fw={600} c="dimmed">
              —
            </Text>
            <Text c="dimmed">{changeLabel}</Text>
          </>
        )}
      </Group>
    </Card>
  );
}
