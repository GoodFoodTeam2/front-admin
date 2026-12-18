import {
  ActionIcon,
  Anchor,
  Badge,
  Button,
  Card,
  Drawer,
  Group,
  Stack,
  Table,
  Text,
  Title,
  VisuallyHidden,
} from '@mantine/core';
import { modals } from '@mantine/modals';
import {
  IconEdit,
  IconMail,
  IconPackageImport,
  IconPhone,
  IconPlus,
  IconTrash,
  IconUser,
} from '@tabler/icons-react';
import { useState } from 'react';
import { QueryState } from '../components/QueryState';
import { formatNumber } from '../lib/format';
import { notifyError, notifySuccess } from '../lib/notify';
import {
  useDeleteIngredient,
  useSupplierIngredients,
  useSupplierProducts,
  type Ingredient,
  type Supplier,
} from './api';
import { formatPhone } from './forms';
import { IngredientModal } from './IngredientModal';
import { StockBadge } from './StockBadge';
import { sortByUrgency } from './stock';

type SupplierDrawerProps = {
  restaurantId: string;
  supplier: Supplier | null;
  onClose: () => void;
};

/** Fiche d'un fournisseur : coordonnées, ingrédients avec leur stock, plats approvisionnés. */
export function SupplierDrawer({
  restaurantId,
  supplier,
  onClose,
}: SupplierDrawerProps) {
  const supplierId = supplier?.id ?? null;
  const ingredients = useSupplierIngredients(restaurantId, supplierId);
  const products = useSupplierProducts(restaurantId, supplierId);
  const remove = useDeleteIngredient(restaurantId);
  const [editing, setEditing] = useState<Ingredient | 'new' | null>(null);

  const confirmDelete = (ingredient: Ingredient) =>
    modals.openConfirmModal({
      title: 'Supprimer l’ingrédient',
      children: (
        <Text size="sm">
          Supprimer « {ingredient.name} » ? Les plats qui l’utilisent ne seront
          plus liés à ce fournisseur.
        </Text>
      ),
      labels: { confirm: 'Supprimer', cancel: 'Annuler' },
      confirmProps: { color: 'red' },
      onConfirm: () =>
        remove.mutate(
          { supplierId: supplierId!, id: ingredient.id },
          {
            onSuccess: () => notifySuccess('Ingrédient supprimé.'),
            onError: (error) => notifyError(error),
          },
        ),
    });

  const sorted = sortByUrgency(ingredients.data ?? []);

  return (
    <Drawer
      opened={supplier !== null}
      onClose={onClose}
      position="right"
      size="xl"
      title={supplier?.name ?? ''}
    >
      {supplier && (
        <Stack gap="lg">
          <Card padding="md">
            <Stack gap={6}>
              <Contact icon={IconUser} value={supplier.contactName} />
              <Contact
                icon={IconMail}
                value={supplier.email}
                href={supplier.email ? `mailto:${supplier.email}` : undefined}
              />
              <Contact
                icon={IconPhone}
                value={supplier.phone && formatPhone(supplier.phone)}
                href={supplier.phone ? `tel:${supplier.phone}` : undefined}
              />
              {supplier.notes && (
                <Text size="sm" c="dimmed" style={{ whiteSpace: 'pre-line' }}>
                  {supplier.notes}
                </Text>
              )}
            </Stack>
          </Card>

          <Stack gap="sm">
            <Group justify="space-between">
              <Title order={4}>Ingrédients et stock</Title>
              <Button
                size="xs"
                variant="light"
                leftSection={<IconPlus size={14} />}
                onClick={() => setEditing('new')}
              >
                Ingrédient
              </Button>
            </Group>
            <QueryState
              isLoading={ingredients.isLoading}
              error={ingredients.error}
              onRetry={() => void ingredients.refetch()}
              isEmpty={sorted.length === 0}
              emptyMessage="Aucun ingrédient suivi chez ce fournisseur."
              minHeight={100}
            >
              <Table verticalSpacing="xs" highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Ingrédient</Table.Th>
                    <Table.Th ta="right">Stock</Table.Th>
                    <Table.Th>État</Table.Th>
                    <Table.Th w={80}>
                      <VisuallyHidden>Actions</VisuallyHidden>
                    </Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {sorted.map((ingredient) => (
                    <Table.Tr key={ingredient.id}>
                      <Table.Td fw={600}>{ingredient.name}</Table.Td>
                      <Table.Td ta="right">
                        {formatNumber(ingredient.stockQuantity)}
                      </Table.Td>
                      <Table.Td>
                        <StockBadge status={ingredient.stockStatus} />
                      </Table.Td>
                      <Table.Td>
                        <Group gap={2} wrap="nowrap">
                          <ActionIcon
                            variant="subtle"
                            aria-label={`Mettre à jour le stock de ${ingredient.name}`}
                            onClick={() => setEditing(ingredient)}
                          >
                            <IconEdit size={16} />
                          </ActionIcon>
                          <ActionIcon
                            variant="subtle"
                            color="red"
                            aria-label={`Supprimer ${ingredient.name}`}
                            onClick={() => confirmDelete(ingredient)}
                          >
                            <IconTrash size={16} />
                          </ActionIcon>
                        </Group>
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </QueryState>
          </Stack>

          <Stack gap="sm">
            <Group gap="xs">
              <IconPackageImport size={18} />
              <Title order={4}>Plats approvisionnés</Title>
            </Group>
            <QueryState
              isLoading={products.isLoading}
              error={products.error}
              onRetry={() => void products.refetch()}
              isEmpty={(products.data ?? []).length === 0}
              emptyMessage="Aucun plat n’utilise encore ses ingrédients."
              minHeight={80}
            >
              <Group gap={6}>
                {(products.data ?? []).map((product) => (
                  <Badge
                    key={product.id}
                    variant="outline"
                    color={product.isAvailable ? 'night' : 'gray'}
                  >
                    {product.name} · {product.category.name}
                  </Badge>
                ))}
              </Group>
            </QueryState>
          </Stack>

          <IngredientModal
            restaurantId={restaurantId}
            supplierId={supplier.id}
            ingredient={editing === 'new' ? undefined : (editing ?? undefined)}
            opened={editing !== null}
            onClose={() => setEditing(null)}
          />
        </Stack>
      )}
    </Drawer>
  );
}

function Contact({
  icon: Icon,
  value,
  href,
}: {
  icon: typeof IconUser;
  value: string | null;
  href?: string;
}) {
  return (
    <Group gap="xs" wrap="nowrap">
      <Icon size={16} color="var(--mantine-color-dimmed)" />
      {value ? (
        href ? (
          <Anchor href={href} size="sm">
            {value}
          </Anchor>
        ) : (
          <Text size="sm">{value}</Text>
        )
      ) : (
        <Text size="sm" c="dimmed">
          Non renseigné
        </Text>
      )}
    </Group>
  );
}
