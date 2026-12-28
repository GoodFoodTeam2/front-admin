import {
  ActionIcon,
  Anchor,
  Badge,
  Button,
  Card,
  Group,
  Menu,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Table,
  Text,
  TextInput,
  VisuallyHidden,
} from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import {
  IconBuildingStore,
  IconCircleCheck,
  IconCircleOff,
  IconDots,
  IconEdit,
  IconId,
  IconMapPin,
  IconPlayerPause,
  IconPlayerPlay,
  IconPlus,
  IconSearch,
  IconToolsKitchen2,
  IconTrash,
} from '@tabler/icons-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { PageHeader } from '../components/PageHeader';
import { QueryState } from '../components/QueryState';
import { StatCard } from '../components/StatCard';
import { formatNumber } from '../lib/format';
import { notifyError, notifySuccess } from '../lib/notify';
import {
  useManagedRestaurants,
  useSetRestaurantActive,
  type ManagedRestaurant,
} from './api';
import { DeleteRestaurantModal } from './DeleteRestaurantModal';
import { filterRestaurants, type ActivityFilter } from './filters';
import { RestaurantDetailDrawer } from './RestaurantDetailDrawer';
import { RestaurantFormDrawer } from './RestaurantFormDrawer';
import { useRestaurantScope } from './useRestaurantScope';

type FormState = { opened: boolean; restaurantId: string | null };

/** Réseau de franchises (administrateur) : liste, fiches, création et suppression. */
export function RestaurantsPage() {
  const restaurants = useManagedRestaurants();
  const setActive = useSetRestaurantActive();
  const { setRestaurantId } = useRestaurantScope();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [debouncedSearch] = useDebouncedValue(search, 200);
  const [activity, setActivity] = useState<ActivityFilter>('all');
  const [form, setForm] = useState<FormState>({
    opened: false,
    restaurantId: null,
  });
  const [detailId, setDetailId] = useState<string | null>(null);
  const [deleted, setDeleted] = useState<ManagedRestaurant | null>(null);

  const list = useMemo(() => restaurants.data ?? [], [restaurants.data]);
  const visible = useMemo(
    () => filterRestaurants(list, { search: debouncedSearch, activity }),
    [list, debouncedSearch, activity],
  );
  const active = list.filter((restaurant) => restaurant.isActive).length;
  const cities = new Set(list.map((restaurant) => restaurant.city)).size;

  const openForm = (restaurantId: string | null = null) => {
    setDetailId(null);
    setForm({ opened: true, restaurantId });
  };

  const toggleActive = (restaurant: ManagedRestaurant) =>
    setActive.mutate(
      { id: restaurant.id, isActive: !restaurant.isActive },
      {
        onSuccess: () =>
          notifySuccess(
            restaurant.isActive
              ? `« ${restaurant.name} » est désactivé : il n’apparaît plus aux clients.`
              : `« ${restaurant.name} » est de nouveau visible des clients.`,
          ),
        onError: (error) => notifyError(error),
      },
    );

  const manage = (restaurant: ManagedRestaurant) => {
    setRestaurantId(restaurant.id);
    void navigate('/menu');
  };

  return (
    <>
      <PageHeader
        title="Restaurants"
        description="Le réseau de franchises GoodFood"
        actions={
          <Button
            leftSection={<IconPlus size={18} />}
            onClick={() => openForm()}
          >
            Nouveau restaurant
          </Button>
        }
      />

      <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="lg" mb="xl">
        <StatCard
          label="Restaurants"
          value={formatNumber(list.length)}
          icon={IconBuildingStore}
          hint="Dans le réseau"
          loading={restaurants.isLoading}
        />
        <StatCard
          label="Actifs"
          value={formatNumber(active)}
          icon={IconCircleCheck}
          hint="Visibles des clients"
          loading={restaurants.isLoading}
        />
        <StatCard
          label="Inactifs"
          value={formatNumber(list.length - active)}
          icon={IconCircleOff}
          hint="Retirés de l’application"
          loading={restaurants.isLoading}
        />
        <StatCard
          label="Villes"
          value={formatNumber(cities)}
          icon={IconMapPin}
          hint="Couvertes par le réseau"
          loading={restaurants.isLoading}
        />
      </SimpleGrid>

      <Card padding={0}>
        <Group p="md" justify="space-between">
          <TextInput
            aria-label="Rechercher un restaurant"
            placeholder="Rechercher un restaurant ou une ville..."
            leftSection={<IconSearch size={16} />}
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
            w={{ base: '100%', sm: 320 }}
          />
          <SegmentedControl
            aria-label="Statut"
            data={[
              { value: 'all', label: 'Tous' },
              { value: 'active', label: 'Actifs' },
              { value: 'inactive', label: 'Inactifs' },
            ]}
            value={activity}
            onChange={(value) => setActivity(value as ActivityFilter)}
          />
        </Group>
        <QueryState
          isLoading={restaurants.isLoading}
          error={restaurants.error}
          onRetry={() => void restaurants.refetch()}
          isEmpty={visible.length === 0}
          emptyMessage={
            list.length === 0
              ? 'Aucun restaurant : créez le premier du réseau.'
              : 'Aucun restaurant ne correspond à la recherche.'
          }
        >
          <Table.ScrollContainer minWidth={640}>
            <Table
              verticalSpacing="sm"
              horizontalSpacing="lg"
              highlightOnHover
              layout="fixed"
            >
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Restaurant</Table.Th>
                  <Table.Th w={200}>Ville</Table.Th>
                  <Table.Th w={120}>Statut</Table.Th>
                  <Table.Th w={60}>
                    <VisuallyHidden>Actions</VisuallyHidden>
                  </Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {visible.map((restaurant) => (
                  <Table.Tr key={restaurant.id}>
                    <Table.Td>
                      <Stack gap={0}>
                        <Anchor
                          component="button"
                          type="button"
                          fw={600}
                          c="inherit"
                          ta="left"
                          onClick={() => setDetailId(restaurant.id)}
                        >
                          {restaurant.name}
                        </Anchor>
                        <Text size="sm" c="dimmed" truncate>
                          {restaurant.slug}
                        </Text>
                      </Stack>
                    </Table.Td>
                    <Table.Td>{restaurant.city}</Table.Td>
                    <Table.Td style={{ whiteSpace: 'nowrap' }}>
                      <Badge color={restaurant.isActive ? 'teal' : 'gray'}>
                        {restaurant.isActive ? 'Actif' : 'Inactif'}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Menu position="bottom-end" shadow="md">
                        <Menu.Target>
                          <ActionIcon
                            variant="subtle"
                            color="gray"
                            aria-label={`Actions pour ${restaurant.name}`}
                          >
                            <IconDots size={18} />
                          </ActionIcon>
                        </Menu.Target>
                        <Menu.Dropdown>
                          <Menu.Item
                            leftSection={<IconId size={16} />}
                            onClick={() => setDetailId(restaurant.id)}
                          >
                            Fiche
                          </Menu.Item>
                          <Menu.Item
                            leftSection={<IconEdit size={16} />}
                            onClick={() => openForm(restaurant.id)}
                          >
                            Modifier
                          </Menu.Item>
                          <Menu.Item
                            leftSection={<IconToolsKitchen2 size={16} />}
                            onClick={() => manage(restaurant)}
                          >
                            Gérer sa carte
                          </Menu.Item>
                          <Menu.Item
                            leftSection={
                              restaurant.isActive ? (
                                <IconPlayerPause size={16} />
                              ) : (
                                <IconPlayerPlay size={16} />
                              )
                            }
                            onClick={() => toggleActive(restaurant)}
                          >
                            {restaurant.isActive ? 'Désactiver' : 'Réactiver'}
                          </Menu.Item>
                          <Menu.Divider />
                          <Menu.Item
                            color="red"
                            leftSection={<IconTrash size={16} />}
                            onClick={() => setDeleted(restaurant)}
                          >
                            Supprimer
                          </Menu.Item>
                        </Menu.Dropdown>
                      </Menu>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </QueryState>
      </Card>

      <RestaurantFormDrawer
        opened={form.opened}
        restaurantId={form.restaurantId}
        onClose={() => setForm((state) => ({ ...state, opened: false }))}
      />
      <RestaurantDetailDrawer
        restaurantId={detailId}
        onClose={() => setDetailId(null)}
        onEdit={(id) => openForm(id)}
      />
      <DeleteRestaurantModal
        restaurant={deleted}
        onClose={() => setDeleted(null)}
        onDeactivate={toggleActive}
      />
    </>
  );
}
