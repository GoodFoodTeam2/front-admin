import { Badge, Group, Select, Text } from '@mantine/core';
import { IconBuildingStore } from '@tabler/icons-react';
import { useRestaurantScope } from './useRestaurantScope';

export const ALL_RESTAURANTS = '__all__';

/** Choix du restaurant (administrateur) ou rappel du restaurant du franchisé. */
export function RestaurantSwitcher() {
  const {
    restaurantId,
    restaurant,
    restaurants,
    canSwitch,
    setRestaurantId,
    isLoading,
  } = useRestaurantScope();

  if (!canSwitch) {
    return (
      <Group gap="xs" wrap="nowrap">
        <IconBuildingStore size={20} color="var(--mantine-color-goodfood-6)" />
        <Text fw={600} truncate>
          {restaurant?.name ?? 'Mon restaurant'}
        </Text>
        {restaurant && !restaurant.isActive && (
          <Badge color="gray">Inactif</Badge>
        )}
      </Group>
    );
  }

  return (
    <Select
      aria-label="Restaurant"
      w={{ base: 200, sm: 300 }}
      leftSection={<IconBuildingStore size={18} />}
      data={[
        { value: ALL_RESTAURANTS, label: 'Tous les restaurants' },
        ...restaurants.map((item) => ({
          value: item.id,
          label: `${item.name} — ${item.city}`,
        })),
      ]}
      value={restaurantId ?? ALL_RESTAURANTS}
      onChange={(value) =>
        setRestaurantId(!value || value === ALL_RESTAURANTS ? null : value)
      }
      searchable
      allowDeselect={false}
      disabled={isLoading}
      nothingFoundMessage="Aucun restaurant"
      comboboxProps={{ shadow: 'md' }}
    />
  );
}
