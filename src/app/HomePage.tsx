import { Card, Group, Stack, Text, Title } from '@mantine/core';
import { IconBuildingStore, IconShieldCheck } from '@tabler/icons-react';
import { useCurrentUser } from '../auth/useAuth';
import { ROLE_LABELS } from '../auth/session';
import { IconTile } from '../components/IconTile';
import { PageHeader } from '../components/PageHeader';
import { useRestaurantScope } from '../restaurants/useRestaurantScope';

export function HomePage() {
  const user = useCurrentUser();
  const { restaurant, restaurants } = useRestaurantScope();
  const isAdmin = user.role === 'Admin';

  return (
    <>
      <PageHeader
        title={`Bonjour ${user.firstName || ''}`.trim()}
        description="Vue d'ensemble de votre plateforme de livraison"
      />
      <Group grow align="stretch">
        <Card>
          <Group wrap="nowrap" align="flex-start">
            <IconTile icon={IconShieldCheck} />
            <Stack gap={4}>
              <Text c="dimmed">Rôle</Text>
              <Title order={3}>{ROLE_LABELS[user.role]}</Title>
              <Text size="sm" c="dimmed">
                {isAdmin
                  ? 'Accès à tous les restaurants et à l’administration de la plateforme.'
                  : 'Accès limité à votre restaurant.'}
              </Text>
            </Stack>
          </Group>
        </Card>
        <Card>
          <Group wrap="nowrap" align="flex-start">
            <IconTile icon={IconBuildingStore} />
            <Stack gap={4}>
              <Text c="dimmed">{isAdmin ? 'Restaurants' : 'Restaurant'}</Text>
              <Title order={3}>
                {isAdmin ? restaurants.length : (restaurant?.name ?? '—')}
              </Title>
              <Text size="sm" c="dimmed">
                {isAdmin
                  ? 'Choisissez un restaurant en haut de page pour filtrer les données.'
                  : restaurant?.city}
              </Text>
            </Stack>
          </Group>
        </Card>
      </Group>
    </>
  );
}
