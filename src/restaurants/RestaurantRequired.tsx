import { Center, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import { IconBuildingStore } from '@tabler/icons-react';
import type { ReactNode } from 'react';
import { useRestaurantScope } from './useRestaurantScope';

type RestaurantRequiredProps = {
  /** Contenu pour le restaurant sélectionné. */
  children: (restaurantId: string) => ReactNode;
};

/**
 * Pages propres à un restaurant (carte, fournisseurs, commandes...) : un administrateur en
 * vue « Tous les restaurants » est invité à en choisir un.
 */
export function RestaurantRequired({ children }: RestaurantRequiredProps) {
  const { restaurantId } = useRestaurantScope();
  if (restaurantId) return children(restaurantId);

  return (
    <Center mih={360}>
      <Stack align="center" gap="sm" maw={440} ta="center">
        <ThemeIcon size={64} radius="xl" variant="light">
          <IconBuildingStore size={32} />
        </ThemeIcon>
        <Title order={3}>Choisissez un restaurant</Title>
        <Text c="dimmed">
          Cette page concerne un seul restaurant : sélectionnez-le en haut de
          page.
        </Text>
      </Stack>
    </Center>
  );
}
