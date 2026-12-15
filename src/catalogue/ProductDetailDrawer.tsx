import {
  Alert,
  Badge,
  Button,
  Drawer,
  Group,
  Image,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import {
  IconAlertTriangle,
  IconEdit,
  IconLeaf,
  IconPackages,
} from '@tabler/icons-react';
import { QueryState } from '../components/QueryState';
import { formatCents } from '../lib/format';
import { sortByUrgency } from '../supplies/stock';
import { StockBadge } from '../supplies/StockBadge';
import { ALLERGENS } from './allergens';
import { useProductIngredients, type ProductSummary } from './api';

type ProductDetailDrawerProps = {
  restaurantId: string;
  product: ProductSummary | null;
  onClose: () => void;
  onEdit: (product: ProductSummary) => void;
};

/** Fiche d'un plat : présentation, allergènes et composition par fournisseur. */
export function ProductDetailDrawer({
  restaurantId,
  product,
  onClose,
  onEdit,
}: ProductDetailDrawerProps) {
  const ingredients = useProductIngredients(restaurantId, product?.id ?? null);
  const list = sortByUrgency(ingredients.data ?? []);
  const missing = list.filter(
    (ingredient) => ingredient.stockStatus === 'out_of_stock',
  );

  return (
    <Drawer
      opened={product !== null}
      onClose={onClose}
      position="right"
      size="lg"
      title="Fiche du plat"
    >
      {product && (
        <Stack gap="lg">
          {product.imageUrl && (
            <Image
              src={product.imageUrl}
              alt=""
              h={180}
              radius="md"
              fit="cover"
            />
          )}
          <Stack gap={4}>
            <Group justify="space-between" align="flex-start" wrap="nowrap">
              <Title order={3}>{product.name}</Title>
              <Text fw={700} size="lg">
                {formatCents(product.priceCents)}
              </Text>
            </Group>
            <Group gap={6}>
              <Badge variant="light">{product.category.name}</Badge>
              <Badge color={product.isAvailable ? 'teal' : 'gray'}>
                {product.isAvailable ? 'Disponible' : 'Indisponible'}
              </Badge>
              {product.isVegetarian && (
                <Badge color="teal" leftSection={<IconLeaf size={12} />}>
                  Végétarien
                </Badge>
              )}
            </Group>
          </Stack>
          {product.description && <Text size="sm">{product.description}</Text>}
          <Text size="sm">
            <Text span fw={600}>
              Allergènes :{' '}
            </Text>
            {product.allergens.length
              ? product.allergens
                  .map(
                    (allergen) =>
                      ALLERGENS[allergen.code as keyof typeof ALLERGENS] ??
                      allergen.name,
                  )
                  .join(', ')
              : 'aucun déclaré'}
          </Text>

          <Stack gap="xs">
            <Group gap="xs">
              <IconPackages size={18} />
              <Title order={4}>Ingrédients</Title>
            </Group>
            <QueryState
              isLoading={ingredients.isLoading}
              error={ingredients.error}
              onRetry={() => void ingredients.refetch()}
              minHeight={80}
            >
              {list.length === 0 ? (
                <Alert
                  color="orange"
                  icon={<IconAlertTriangle size={18} />}
                  title="Composition à renseigner"
                >
                  Ce plat n’a encore aucun ingrédient : modifiez-le pour
                  indiquer ce qu’il faut pour le préparer.
                </Alert>
              ) : (
                <>
                  {missing.length > 0 && (
                    <Alert
                      color="red"
                      icon={<IconAlertTriangle size={18} />}
                      title="Ingrédient en rupture"
                    >
                      {missing.map((ingredient) => ingredient.name).join(', ')}{' '}
                      : à réapprovisionner pour préparer ce plat.
                    </Alert>
                  )}
                  <Table verticalSpacing="xs" layout="fixed">
                    <Table.Thead>
                      <Table.Tr>
                        <Table.Th>Ingrédient</Table.Th>
                        <Table.Th>Fournisseur</Table.Th>
                        <Table.Th w={130}>Stock</Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {list.map((ingredient) => (
                        <Table.Tr key={ingredient.id}>
                          <Table.Td fw={500}>{ingredient.name}</Table.Td>
                          <Table.Td>{ingredient.supplier.name}</Table.Td>
                          <Table.Td style={{ whiteSpace: 'nowrap' }}>
                            <StockBadge status={ingredient.stockStatus} />
                          </Table.Td>
                        </Table.Tr>
                      ))}
                    </Table.Tbody>
                  </Table>
                </>
              )}
            </QueryState>
          </Stack>

          <Group justify="flex-end">
            <Button
              leftSection={<IconEdit size={16} />}
              onClick={() => onEdit(product)}
            >
              Modifier
            </Button>
          </Group>
        </Stack>
      )}
    </Drawer>
  );
}
