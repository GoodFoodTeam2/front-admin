import {
  ActionIcon,
  Alert,
  Button,
  Card,
  Group,
  SegmentedControl,
  Select,
  SimpleGrid,
  Table,
  Text,
  TextInput,
  Tooltip,
  VisuallyHidden,
} from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import {
  IconAlertOctagon,
  IconAlertTriangle,
  IconCircleCheck,
  IconEdit,
  IconPackages,
  IconSearch,
} from '@tabler/icons-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { PageHeader } from '../components/PageHeader';
import { QueryState } from '../components/QueryState';
import { StatCard } from '../components/StatCard';
import { formatNumber } from '../lib/format';
import { RestaurantRequired } from '../restaurants/RestaurantRequired';
import { useRestaurantIngredients, type RestaurantIngredient } from './api';
import { filterIngredients, type StockFilter } from './filters';
import { IngredientModal } from './IngredientModal';
import { StockBadge } from './StockBadge';
import { sortByUrgency, stockAlertMessage, stockSummary } from './stock';

function Stocks({ restaurantId }: { restaurantId: string }) {
  const ingredients = useRestaurantIngredients(restaurantId);
  const [search, setSearch] = useState('');
  const [debouncedSearch] = useDebouncedValue(search, 200);
  const [stock, setStock] = useState<StockFilter>('all');
  const [supplierId, setSupplierId] = useState<string | null>(null);
  const [editing, setEditing] = useState<RestaurantIngredient | null>(null);

  const all = useMemo(() => ingredients.data ?? [], [ingredients.data]);
  const summary = stockSummary(all);
  const alert = stockAlertMessage(summary);
  const suppliers = useMemo(
    () =>
      [
        ...new Map(
          all.map((item) => [item.supplier.id, item.supplier]),
        ).values(),
      ]
        .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
        .map((supplier) => ({ value: supplier.id, label: supplier.name })),
    [all],
  );
  const visible = useMemo(
    () =>
      sortByUrgency(
        filterIngredients(all, { search: debouncedSearch, supplierId, stock }),
      ),
    [all, debouncedSearch, supplierId, stock],
  );

  return (
    <>
      <PageHeader
        title="Stocks"
        description="Stock des ingrédients en pièces (une pièce = un plat), par fournisseur"
        actions={
          <Button component={Link} to="/fournisseurs" variant="default">
            Gérer les fournisseurs
          </Button>
        }
      />

      {alert && (
        <Alert
          mb="lg"
          color={summary.outOfStock > 0 ? 'red' : 'orange'}
          variant="light"
          icon={
            summary.outOfStock > 0 ? (
              <IconAlertOctagon size={20} />
            ) : (
              <IconAlertTriangle size={20} />
            )
          }
          title={`À réapprovisionner : ${alert}`}
        >
          <Group justify="space-between" gap="xs">
            <Text size="sm">
              {summary.outOfStock > 0
                ? 'Les plats qui utilisent un ingrédient en rupture ne peuvent plus être préparés.'
                : 'Pensez à passer commande avant la rupture.'}
            </Text>
            {stock === 'all' && (
              <Button
                size="xs"
                variant="white"
                color={summary.outOfStock > 0 ? 'red' : 'orange'}
                onClick={() => setStock('restock')}
              >
                Afficher la liste
              </Button>
            )}
          </Group>
        </Alert>
      )}

      <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="lg" mb="xl">
        <StatCard
          label="Ingrédients suivis"
          value={formatNumber(summary.total)}
          icon={IconPackages}
          hint={`${suppliers.length} fournisseur${suppliers.length > 1 ? 's' : ''}`}
          loading={ingredients.isLoading}
        />
        <StatCard
          label="En stock"
          value={formatNumber(summary.total - summary.toRestock)}
          icon={IconCircleCheck}
          hint="5 pièces ou plus"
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
        <Group justify="space-between" gap="sm" p="md">
          <Group gap="sm">
            <TextInput
              aria-label="Rechercher un ingrédient"
              placeholder="Rechercher un ingrédient..."
              leftSection={<IconSearch size={16} />}
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              w={{ base: '100%', sm: 260 }}
            />
            <Select
              aria-label="Fournisseur"
              placeholder="Tous les fournisseurs"
              data={suppliers}
              value={supplierId}
              onChange={setSupplierId}
              clearable
              searchable
              w={{ base: '100%', sm: 240 }}
            />
          </Group>
          <SegmentedControl
            aria-label="État du stock"
            value={stock}
            onChange={(value) => setStock(value as StockFilter)}
            data={[
              { value: 'all', label: 'Tous' },
              {
                value: 'restock',
                label: `À réapprovisionner (${summary.toRestock})`,
              },
            ]}
          />
        </Group>

        <QueryState
          isLoading={ingredients.isLoading}
          error={ingredients.error}
          onRetry={() => void ingredients.refetch()}
          isEmpty={visible.length === 0}
          emptyMessage={
            all.length === 0
              ? 'Aucun ingrédient suivi : ajoutez-les depuis la fiche de chaque fournisseur.'
              : stock === 'restock' && !debouncedSearch && !supplierId
                ? 'Tous les stocks sont suffisants.'
                : 'Aucun ingrédient ne correspond aux filtres.'
          }
        >
          <Table.ScrollContainer minWidth={640}>
            <Table verticalSpacing="sm" horizontalSpacing="lg" highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Ingrédient</Table.Th>
                  <Table.Th>Fournisseur</Table.Th>
                  <Table.Th ta="right">Stock</Table.Th>
                  <Table.Th>État</Table.Th>
                  <Table.Th w={60}>
                    <VisuallyHidden>Actions</VisuallyHidden>
                  </Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {visible.map((ingredient) => (
                  <Table.Tr key={ingredient.id}>
                    <Table.Td fw={600}>{ingredient.name}</Table.Td>
                    <Table.Td c="dimmed">{ingredient.supplier.name}</Table.Td>
                    <Table.Td ta="right" fw={700}>
                      {formatNumber(ingredient.stockQuantity)}
                    </Table.Td>
                    <Table.Td>
                      <StockBadge status={ingredient.stockStatus} />
                    </Table.Td>
                    <Table.Td>
                      <Tooltip label="Mettre à jour le stock">
                        <ActionIcon
                          variant="subtle"
                          aria-label={`Mettre à jour le stock de ${ingredient.name}`}
                          onClick={() => setEditing(ingredient)}
                        >
                          <IconEdit size={18} />
                        </ActionIcon>
                      </Tooltip>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </QueryState>
      </Card>

      <IngredientModal
        restaurantId={restaurantId}
        supplierId={editing?.supplier.id ?? ''}
        ingredient={editing ?? undefined}
        opened={editing !== null}
        onClose={() => setEditing(null)}
      />
    </>
  );
}

export function StocksPage() {
  return (
    <RestaurantRequired>
      {(restaurantId) => (
        <Stocks key={restaurantId} restaurantId={restaurantId} />
      )}
    </RestaurantRequired>
  );
}
