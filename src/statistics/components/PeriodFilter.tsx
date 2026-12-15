import { Group, SegmentedControl } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { IconCalendar } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { useState } from 'react';
import {
  lastDays,
  MAX_RANGE_DAYS,
  PRESETS,
  toDay,
  type DateRange,
} from '../period';

type PeriodFilterProps = {
  value: DateRange;
  onChange: (range: DateRange) => void;
};

const CUSTOM = 'custom';

function presetOf(range: DateRange): string {
  const preset = PRESETS.find((item) => {
    const candidate = lastDays(Number(item.value));
    return candidate.from === range.from && candidate.to === range.to;
  });
  return preset?.value ?? CUSTOM;
}

/** Période d'analyse : raccourcis (7, 30, 90 jours, 12 mois) ou dates choisies. */
export function PeriodFilter({ value, onChange }: PeriodFilterProps) {
  const [custom, setCustom] = useState<[string | null, string | null]>([
    value.from,
    value.to,
  ]);
  const [mode, setMode] = useState(() => presetOf(value));

  return (
    <Group gap="sm" wrap="wrap">
      <SegmentedControl
        aria-label="Période"
        value={mode}
        onChange={(next) => {
          setMode(next);
          if (next !== CUSTOM) onChange(lastDays(Number(next)));
          else setCustom([value.from, value.to]);
        }}
        data={[...PRESETS, { value: CUSTOM, label: 'Personnalisée' }]}
        color="goodfood"
      />
      {mode === CUSTOM && (
        <DatePickerInput
          type="range"
          aria-label="Dates de la période"
          leftSection={<IconCalendar size={16} />}
          value={custom}
          valueFormat="D MMM YYYY"
          maxDate={new Date()}
          allowSingleDateInRange
          w={260}
          onChange={(next) => {
            setCustom(next);
            const [from, to] = next;
            if (
              from &&
              to &&
              dayjs(to).diff(dayjs(from), 'day') < MAX_RANGE_DAYS
            ) {
              onChange({ from: toDay(from), to: toDay(to) });
            }
          }}
        />
      )}
    </Group>
  );
}
