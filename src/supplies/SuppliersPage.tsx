import {
  ActionIcon,
  Anchor,
  Badge,
  Button,
  Card,
  Group,
  Menu,
  SimpleGrid,
  Stack,
  Table,
  Text,
  TextInput,
  VisuallyHidden,
} from '@mantine/core';
import { useDebouncedValue, useDisclosure } from '@mantine/hooks';
import { modals } from '@mantine/modals';
import {
  IconAlertOctagon,
  IconAlertTriangle,
  IconDots,
  IconEdit,
  IconFileImport,
  IconId,
  IconPackages,
  IconPlus,
  IconSearch,
  IconTrash,
  IconTruckDelivery,
} from '@tabler/icons-react';
import { useMemo, useState } from 'react';
import { PageHeader } from '../components/PageHeader';
import { QueryState } from '../components/QueryState';
import { StatCard } from '../components/StatCard';
import { formatNumber } from '../lib/format';
import { notifyError, notifySuccess } from '../lib/notify';
import { RestaurantRequired } from '../restaurants/RestaurantRequired';
import {
  useDeleteSupplier,
  useRestaurantIngredients,
  useSuppliers,
  type RestaurantIngredient,
  type Supplier,
} from './api';
import { filterSuppliers } from './filters';
import { formatPhone } from './forms';
import { ImportSuppliersModal } from './ImportSuppliersModal';
import { stockSummary } from './stock';
import { SupplierDrawer } from './SupplierDrawer';
import { SupplierModal } from './SupplierModal';

function groupBySupplier(ingredients: RestaurantIngredient[]) {
  const groups = new Map<string, RestaurantIngredient[]>();
  for (const ingredient of ingredients) {
    const list = groups.get(ingredient.supplier.id) ?? [];
    list.push(ingredient);
    groups.set(ingredient.supplier.id, list);
  }
  return groups;
}

function Suppliers({ restaurantId }: { restaurantId: string }) {
  const suppliers = useSuppliers(restaurantId);
  const ingredients = useRestaurantIngredients(restaurantId);
  const remove = useDeleteSupplier(restaurantId);

  const [search, setSearch] = useState('');
  const [debouncedSearch] = useDebouncedValue(search, 200);
  const [importOpened, importHandlers] = useDisclosure(false);
  const [formOpened, formHandlers] = useDisclosure(false);
  const [edited, setEdited] = useState<Supplier | undefined>();
  const [detailId, setDetailId] = useState<string | null>(null);

  const list = useMemo(() => suppliers.data ?? [], [suppliers.data]);
  const visible = useMemo(
    () => filterSuppliers(list, debouncedSearch),
    [list, debouncedSearch],
  );
  const bySupplier = useMemo(
    () => groupBySupplier(ingredients.data ?? []),
    [ingredients.data],
  );
  const summary = stockSummary(ingredients.data ?? []);
  const detail = list.find((supplier) => supplier.id === detailId) ?? null;

  const openForm = (supplier?: Supplier) => {
    setEdited(supplier);
    formHandlers.open();
  };

  const confirmDelete = (supplier: Supplier) => {
    const count = bySupplier.get(supplier.id)?.length ?? 0;
    modals.openConfirmModal({
      title: 'Supprimer le fournisseur',
      children: (
        <Text size="sm">
          {count > 0
            ? `« ${supplier.name} » fournit encore ${count} ingrédient${count > 1 ? 's' : ''} : supprimez-les d’abord depuis sa fiche.`
            : `Supprimer « ${supplier.name} » ?`}
        </Text>
      ),
      labels: { confirm: 'Supprimer', cancel: 'Annuler' },
      confirmProps: { color: 'red', disabled: count > 0 },
      onConfirm: () =>
        remove.mutate(supplier.id, {
          onSuccess: () => notifySuccess('Fournisseur supprimé.'),
          onError: (error) => notifyError(error),
        }),
    });
  };

  return (
    <>
      <PageHeader
        title="Fournisseurs"
        description="Coordonnées, ingrédients fournis et état des stocks"
        actions={
          <>
            <Button
              variant="default"
              leftSection={<IconFileImport size={18} />}
              onClick={importHandlers.open}
            >
              Importer un CSV
            </Button>
            <Button
              leftSection={<IconPlus size={18} />}
              onClick={() => openForm()}
            >
              Nouveau fournisseur
            </Button>
          </>
        }
      />

      <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="lg" mb="xl">
        <StatCard
          label="Fournisseurs"
          value={formatNumber(list.length)}
          icon={IconTruckDelivery}
          hint="Référencés pour ce restaurant"
          loading={suppliers.isLoading}
        />
        <StatCard
          label="Ingrédients suivis"
          value={formatNumber(summary.total)}
          icon={IconPackages}
          hint="Tous fournisseurs confondus"
          loading={ingredients.isLoading}
        />
        <StatCard
          label="Stock bas"
          value={formatNumber(summary.low)}
          icon={IconAlertTriangle}
          hint="Moins de 5 pièces"
          loading={ingredients.isLoading}
        />
        <StatCard
          label="Ruptures"
          value={formatNumber(summary.outOfStock)}
          icon={IconAlertOctagon}
          hint="Plus aucune pièce"
          loading={ingredients.isLoading}
        />
      </SimpleGrid>

      <Card padding={0}>
        <Group p="md">
          <TextInput
            aria-label="Rechercher un fournisseur"
            placeholder="Rechercher un fournisseur..."
            leftSection={<IconSearch size={16} />}
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
            w={{ base: '100%', sm: 320 }}
          />
        </Group>
        <QueryState
          isLoading={suppliers.isLoading}
          error={suppliers.error}
          onRetry={() => void suppliers.refetch()}
          isEmpty={visible.length === 0}
          emptyMessage={
            list.length === 0
              ? 'Aucun fournisseur : ajoutez-en un ou importez un fichier CSV.'
              : 'Aucun fournisseur ne correspond à la recherche.'
          }
        >
          <Table.ScrollContainer minWidth={720}>
            <Table verticalSpacing="sm" horizontalSpacing="lg" highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Fournisseur</Table.Th>
                  <Table.Th>Coordonnées</Table.Th>
                  <Table.Th ta="right">Ingrédients</Table.Th>
                  <Table.Th>Stocks</Table.Th>
                  <Table.Th w={60}>
                    <VisuallyHidden>Actions</VisuallyHidden>
                  </Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {visible.map((supplier) => {
                  const supplied = bySupplier.get(supplier.id) ?? [];
                  const stocks = stockSummary(supplied);
                  return (
                    <Table.Tr key={supplier.id}>
                      <Table.Td>
                        <Stack gap={0}>
                          <Anchor
                            component="button"
                            type="button"
                            fw={600}
                            c="inherit"
                            ta="left"
                            onClick={() => setDetailId(supplier.id)}
                          >
                            {supplier.name}
                          </Anchor>
                          <Text size="sm" c="dimmed">
                            {supplier.contactName ?? 'Contact non renseigné'}
                          </Text>
                        </Stack>
                      </Table.Td>
                      <Table.Td>
                        <Stack gap={0}>
                          <Text size="sm">{supplier.email ?? '—'}</Text>
                          <Text size="sm" c="dimmed">
                            {supplier.phone ? formatPhone(supplier.phone) : '—'}
                          </Text>
                        </Stack>
                      </Table.Td>
                      <Table.Td ta="right">
                        {formatNumber(supplied.length)}
                      </Table.Td>
                      <Table.Td>
                        <Group gap={4}>
                          {stocks.outOfStock > 0 && (
                            <Badge
                              color="red"
                              leftSection={<IconAlertOctagon size={12} />}
                            >
                              {stocks.outOfStock} rupture
                              {stocks.outOfStock > 1 ? 's' : ''}
                            </Badge>
                          )}
                          {stocks.low > 0 && (
                            <Badge
                              color="orange"
                              leftSection={<IconAlertTriangle size={12} />}
                            >
                              {stocks.low} bas
                            </Badge>
                          )}
                          {stocks.total === 0 && <Text c="dimmed">—</Text>}
                          {stocks.total > 0 && stocks.toRestock === 0 && (
                            <Badge color="teal" variant="light">
                              Suffisants
                            </Badge>
                          )}
                        </Group>
                      </Table.Td>
                      <Table.Td>
                        <Menu position="bottom-end" shadow="md">
                          <Menu.Target>
                            <ActionIcon
                              variant="subtle"
                              color="gray"
                              aria-label={`Actions pour ${supplier.name}`}
                            >
                              <IconDots size={18} />
                            </ActionIcon>
                          </Menu.Target>
                          <Menu.Dropdown>
                            <Menu.Item
                              leftSection={<IconId size={16} />}
                              onClick={() => setDetailId(supplier.id)}
                            >
                              Fiche et ingrédients
                            </Menu.Item>
                            <Menu.Item
                              leftSection={<IconEdit size={16} />}
                              onClick={() => openForm(supplier)}
                            >
                              Modifier
                            </Menu.Item>
                            <Menu.Divider />
                            <Menu.Item
                              color="red"
                              leftSection={<IconTrash size={16} />}
                              onClick={() => confirmDelete(supplier)}
                            >
                              Supprimer
                            </Menu.Item>
                          </Menu.Dropdown>
                        </Menu>
                      </Table.Td>
                    </Table.Tr>
                  );
                })}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </QueryState>
      </Card>

      <SupplierModal
        restaurantId={restaurantId}
        opened={formOpened}
        supplier={edited}
        onClose={formHandlers.close}
      />
      <ImportSuppliersModal
        restaurantId={restaurantId}
        opened={importOpened}
        onClose={importHandlers.close}
      />
      <SupplierDrawer
        restaurantId={restaurantId}
        supplier={detail}
        onClose={() => setDetailId(null)}
      />
    </>
  );
}

export function SuppliersPage() {
  return (
    <RestaurantRequired>
      {(restaurantId) => (
        <Suppliers key={restaurantId} restaurantId={restaurantId} />
      )}
    </RestaurantRequired>
  );
}
