import {
  ActionIcon,
  Button,
  Group,
  Input,
  Select,
  Stack,
  Text,
} from '@mantine/core';
import { TimeInput } from '@mantine/dates';
import { IconPlus, IconTrash } from '@tabler/icons-react';
import {
  Controller,
  useFieldArray,
  type Control,
  type FieldErrors,
} from 'react-hook-form';
import { WEEK_DAYS, type RestaurantForm, type RestaurantValues } from './forms';

type OpeningHoursFieldProps = {
  control: Control<RestaurantForm, unknown, RestaurantValues>;
  errors: FieldErrors<RestaurantForm>;
};

const DAY_OPTIONS = WEEK_DAYS.map((day) => ({
  value: String(day.value),
  label: day.label,
}));

/** Créneaux hebdomadaires : un jour peut en compter plusieurs (midi et soir). */
export function OpeningHoursField({ control, errors }: OpeningHoursFieldProps) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'openingHours',
  });

  const addSlot = () => {
    const last = fields.at(-1);
    append({
      dayOfWeek: last ? (last.dayOfWeek % 7) + 1 : 1,
      opensAt: last?.opensAt ?? '11:30',
      closesAt: last?.closesAt ?? '14:30',
    });
  };

  return (
    <Input.Wrapper
      label="Horaires d’ouverture"
      description="Plusieurs créneaux possibles le même jour (midi et soir)"
      error={errors.openingHours?.root?.message ?? errors.openingHours?.message}
    >
      <Stack gap="xs" mt="xs">
        {fields.length === 0 && (
          <Text size="sm" c="dimmed">
            Aucun créneau : le restaurant apparaîtra fermé aux clients.
          </Text>
        )}
        {fields.map((field, index) => {
          const slotErrors = errors.openingHours?.[index];
          return (
            <Group key={field.id} gap="xs" align="flex-start" wrap="nowrap">
              <Controller
                control={control}
                name={`openingHours.${index}.dayOfWeek`}
                render={({ field: day }) => (
                  <Select
                    aria-label={`Jour du créneau ${index + 1}`}
                    data={DAY_OPTIONS}
                    value={String(day.value)}
                    onChange={(value) => day.onChange(Number(value))}
                    allowDeselect={false}
                    w={140}
                  />
                )}
              />
              <Controller
                control={control}
                name={`openingHours.${index}.opensAt`}
                render={({ field: time }) => (
                  <TimeInput
                    aria-label={`Ouverture du créneau ${index + 1}`}
                    value={time.value}
                    onChange={(event) => time.onChange(event.target.value)}
                    onBlur={time.onBlur}
                    error={slotErrors?.opensAt?.message}
                    flex={1}
                  />
                )}
              />
              <Controller
                control={control}
                name={`openingHours.${index}.closesAt`}
                render={({ field: time }) => (
                  <TimeInput
                    aria-label={`Fermeture du créneau ${index + 1}`}
                    value={time.value}
                    onChange={(event) => time.onChange(event.target.value)}
                    onBlur={time.onBlur}
                    error={slotErrors?.closesAt?.message}
                    flex={1}
                  />
                )}
              />
              <ActionIcon
                variant="subtle"
                color="gray"
                size="lg"
                aria-label={`Retirer le créneau ${index + 1}`}
                onClick={() => remove(index)}
              >
                <IconTrash size={16} />
              </ActionIcon>
            </Group>
          );
        })}
        <Button
          variant="light"
          leftSection={<IconPlus size={16} />}
          onClick={addSlot}
          disabled={fields.length >= 28}
          w="fit-content"
        >
          Ajouter un créneau
        </Button>
      </Stack>
    </Input.Wrapper>
  );
}
