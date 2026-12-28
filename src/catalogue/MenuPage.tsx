import {
  ActionIcon,
  Anchor,
  Avatar,
  Badge,
  Button,
  Card,
  Group,
  Menu,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Switch,
  Table,
  Text,
  TextInput,
  Title,
  Tooltip,
  VisuallyHidden,
} from '@mantine/core';
import { useDebouncedValue, useDisclosure } from '@mantine/hooks';
import { modals } from '@mantine/modals';
import {
  IconAdjustmentsHorizontal,
  IconCategory,
  IconCircleCheck,
  IconCircleOff,
  IconDots,
  IconEdit,
  IconEyeOff,
  IconId,
  IconLeaf,
  IconPlus,
  IconSearch,
  IconToolsKitchen2,
  IconTrash,
} from '@tabler/icons-react';
import { useMemo, useState } from 'react';
import { PageHeader } from '../components/PageHeader';
import { QueryState } from '../components/QueryState';
import { StatCard } from '../components/StatCard';
import { formatCents, formatNumber } from '../lib/format';
import { notifyError, notifySuccess } from '../lib/notify';
import { RestaurantRequired } from '../restaurants/RestaurantRequired';
import { ALLERGENS } from './allergens';
import {
  useCategories,
  useDeleteCategory,
  useDeleteProduct,
  useProducts,
  useSaveProduct,
  type Category,
  type ProductSummary,
} from './api';
import { CategoryModal } from './CategoryModal';
import { filterProducts, type AvailabilityFilter } from './filters';
import { ProductDetailDrawer } from './ProductDetailDrawer';
import { ProductDrawer } from './ProductDrawer';
import { ProductOptionsDrawer } from './ProductOptionsDrawer';

function hiddenLabel(categories: Category[]) {
  const hidden = categories.filter((category) => !category.isActive).length;
  if (hidden === 0) return 'Toutes visibles sur la carte';
  return `${hidden} masquée${hidden > 1 ? 's' : ''} aux clients`;
}

function MenuEditor({ restaurantId }: { restaurantId: string }) {
  const categories = useCategories(restaurantId);
  const products = useProducts(restaurantId);
  const saveProduct = useSaveProduct(restaurantId);
  const deleteProduct = useDeleteProduct(restaurantId);
  const deleteCategory = useDeleteCategory(restaurantId);

  const [search, setSearch] = useState('');
  const [debouncedSearch] = useDebouncedValue(search, 200);
  const [availability, setAvailability] = useState<AvailabilityFilter>('all');
  const [categoryModal, categoryModalHandlers] = useDisclosure(false);
  const [editedCategory, setEditedCategory] = useState<Category | undefined>();
  const [productDrawer, productDrawerHandlers] = useDisclosure(false);
  const [editedProduct, setEditedProduct] = useState<
    ProductSummary | undefined
  >();
  const [newProductCategory, setNewProductCategory] = useState<
    string | undefined
  >();
  const [optionsProduct, setOptionsProduct] = useState<ProductSummary | null>(
    null,
  );
  const [detailProduct, setDetailProduct] = useState<ProductSummary | null>(
    null,
  );

  const allProducts = useMemo(() => products.data ?? [], [products.data]);
  const visible = useMemo(
    () => filterProducts(allProducts, debouncedSearch, availability),
    [allProducts, debouncedSearch, availability],
  );
  const categoryList = categories.data ?? [];
  const available = allProducts.filter((product) => product.isAvailable).length;

  const openCategory = (category?: Category) => {
    setEditedCategory(category);
    categoryModalHandlers.open();
  };
  const openProduct = (product?: ProductSummary, categoryId?: string) => {
    setEditedProduct(product);
    setNewProductCategory(categoryId);
    productDrawerHandlers.open();
  };

  const toggleAvailability = (product: ProductSummary) =>
    saveProduct.mutate(
      { id: product.id, input: { isAvailable: !product.isAvailable } },
      {
        onSuccess: () =>
          notifySuccess(
            product.isAvailable
              ? `« ${product.name} » retiré de la vente.`
              : `« ${product.name} » remis en vente.`,
          ),
        onError: (error) => notifyError(error),
      },
    );

  const confirmDeleteProduct = (product: ProductSummary) =>
    modals.openConfirmModal({
      title: 'Supprimer le produit',
      children: (
        <Text size="sm">
          « {product.name} » et ses options seront supprimés définitivement.
          Pour le retirer temporairement de la carte, rendez-le plutôt
          indisponible.
        </Text>
      ),
      labels: { confirm: 'Supprimer', cancel: 'Annuler' },
      confirmProps: { color: 'red' },
      onConfirm: () =>
        deleteProduct.mutate(product.id, {
          onSuccess: () => notifySuccess('Produit supprimé.'),
          onError: (error) => notifyError(error),
        }),
    });

  const confirmDeleteCategory = (category: Category, count: number) =>
    modals.openConfirmModal({
      title: 'Supprimer la catégorie',
      children: (
        <Text size="sm">
          {count > 0
            ? `« ${category.name} » contient encore ${count} produit${count > 1 ? 's' : ''} : déplacez-les ou supprimez-les d’abord.`
            : `Supprimer la catégorie « ${category.name} » ?`}
        </Text>
      ),
      labels: { confirm: 'Supprimer', cancel: 'Annuler' },
      confirmProps: { color: 'red', disabled: count > 0 },
      onConfirm: () =>
        deleteCategory.mutate(category.id, {
          onSuccess: () => notifySuccess('Catégorie supprimée.'),
          onError: (error) => notifyError(error),
        }),
    });

  const filtering = debouncedSearch.trim() !== '' || availability !== 'all';

  return (
    <>
      <PageHeader
        title="Menu & Produits"
        description="Catégories, produits, prix, options et disponibilités de votre carte"
        actions={
          <>
            <Button
              variant="default"
              leftSection={<IconCategory size={18} />}
              onClick={() => openCategory()}
            >
              Nouvelle catégorie
            </Button>
            <Button
              leftSection={<IconPlus size={18} />}
              onClick={() => openProduct()}
              disabled={categoryList.length === 0}
            >
              Nouveau produit
            </Button>
          </>
        }
      />

      <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="lg" mb="xl">
        <StatCard
          label="Produits"
          value={formatNumber(allProducts.length)}
          icon={IconToolsKitchen2}
          hint="Sur l’ensemble de la carte"
          loading={products.isLoading}
        />
        <StatCard
          label="Disponibles"
          value={formatNumber(available)}
          icon={IconCircleCheck}
          hint="Commandables par les clients"
          loading={products.isLoading}
        />
        <StatCard
          label="Indisponibles"
          value={formatNumber(allProducts.length - available)}
          icon={IconCircleOff}
          hint="Retirés temporairement"
          loading={products.isLoading}
        />
        <StatCard
          label="Catégories"
          value={formatNumber(categoryList.length)}
          icon={IconCategory}
          hint={hiddenLabel(categoryList)}
          loading={categories.isLoading}
        />
      </SimpleGrid>

      <Card mb="lg" padding="md">
        <Group justify="space-between" gap="sm">
          <TextInput
            aria-label="Rechercher un produit"
            placeholder="Rechercher un produit..."
            leftSection={<IconSearch size={16} />}
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
            w={{ base: '100%', sm: 320 }}
          />
          <SegmentedControl
            aria-label="Disponibilité"
            value={availability}
            onChange={(value) => setAvailability(value as AvailabilityFilter)}
            data={[
              { value: 'all', label: 'Tous' },
              { value: 'available', label: 'Disponibles' },
              { value: 'unavailable', label: 'Indisponibles' },
            ]}
          />
        </Group>
      </Card>

      <QueryState
        isLoading={categories.isLoading || products.isLoading}
        error={categories.error ?? products.error}
        onRetry={() => {
          void categories.refetch();
          void products.refetch();
        }}
        isEmpty={categoryList.length === 0}
        emptyMessage="Carte vide : commencez par créer une catégorie (Entrées, Plats...)."
      >
        <Stack gap="lg">
          {categoryList.map((category) => {
            const inCategory = allProducts.filter(
              (product) => product.category.id === category.id,
            );
            const shown = visible.filter(
              (product) => product.category.id === category.id,
            );
            if (filtering && shown.length === 0) return null;
            return (
              <Card key={category.id} padding={0}>
                <Group justify="space-between" p="lg" pb="sm" wrap="nowrap">
                  <Stack gap={2}>
                    <Group gap="xs">
                      <Title order={3} fz={20}>
                        {category.name}
                      </Title>
                      <Badge color="gray" variant="light">
                        {inCategory.length} produit
                        {inCategory.length > 1 ? 's' : ''}
                      </Badge>
                      {!category.isActive && (
                        <Badge
                          color="gray"
                          leftSection={<IconEyeOff size={12} />}
                        >
                          Masquée
                        </Badge>
                      )}
                    </Group>
                    {category.description && (
                      <Text size="sm" c="dimmed">
                        {category.description}
                      </Text>
                    )}
                  </Stack>
                  <Group gap={4} wrap="nowrap">
                    <Button
                      size="xs"
                      variant="subtle"
                      leftSection={<IconPlus size={14} />}
                      onClick={() => openProduct(undefined, category.id)}
                    >
                      Produit
                    </Button>
                    <ActionIcon
                      variant="subtle"
                      aria-label={`Modifier la catégorie ${category.name}`}
                      onClick={() => openCategory(category)}
                    >
                      <IconEdit size={18} />
                    </ActionIcon>
                    <ActionIcon
                      variant="subtle"
                      color="red"
                      aria-label={`Supprimer la catégorie ${category.name}`}
                      onClick={() =>
                        confirmDeleteCategory(category, inCategory.length)
                      }
                    >
                      <IconTrash size={18} />
                    </ActionIcon>
                  </Group>
                </Group>

                {shown.length === 0 ? (
                  <Text c="dimmed" size="sm" px="lg" pb="lg">
                    Aucun produit dans cette catégorie.
                  </Text>
                ) : (
                  <Table.ScrollContainer minWidth={760}>
                    <Table
                      layout="fixed"
                      verticalSpacing="sm"
                      horizontalSpacing="lg"
                      highlightOnHover
                    >
                      <Table.Thead>
                        <Table.Tr>
                          <Table.Th>Produit</Table.Th>
                          <Table.Th w={300}>Infos</Table.Th>
                          <Table.Th w={110} ta="right">
                            Prix
                          </Table.Th>
                          <Table.Th w={120} ta="center">
                            Disponible
                          </Table.Th>
                          <Table.Th w={60}>
                            <VisuallyHidden>Actions</VisuallyHidden>
                          </Table.Th>
                        </Table.Tr>
                      </Table.Thead>
                      <Table.Tbody>
                        {shown.map((product) => (
                          <Table.Tr
                            key={product.id}
                            opacity={product.isAvailable ? 1 : 0.6}
                          >
                            <Table.Td>
                              <Group gap="sm" wrap="nowrap">
                                <Avatar
                                  src={product.imageUrl}
                                  radius="md"
                                  size={44}
                                  color="goodfood"
                                  alt=""
                                >
                                  <IconToolsKitchen2 size={20} />
                                </Avatar>
                                <Stack gap={0} miw={0}>
                                  <Anchor
                                    component="button"
                                    type="button"
                                    fw={600}
                                    c="inherit"
                                    ta="left"
                                    onClick={() => setDetailProduct(product)}
                                  >
                                    {product.name}
                                  </Anchor>
                                  {product.description && (
                                    <Text size="sm" c="dimmed" lineClamp={1}>
                                      {product.description}
                                    </Text>
                                  )}
                                </Stack>
                              </Group>
                            </Table.Td>
                            <Table.Td>
                              <Group gap={4}>
                                {product.isVegetarian && (
                                  <Badge
                                    color="teal"
                                    leftSection={<IconLeaf size={12} />}
                                  >
                                    Végétarien
                                  </Badge>
                                )}
                                {product.hasOptions && (
                                  <Badge color="blue">Options</Badge>
                                )}
                                {product.allergens.length > 0 && (
                                  <Tooltip
                                    label={product.allergens
                                      .map(
                                        (allergen) =>
                                          ALLERGENS[
                                            allergen.code as keyof typeof ALLERGENS
                                          ] ?? allergen.name,
                                      )
                                      .join(', ')}
                                  >
                                    <Badge color="orange" variant="outline">
                                      {product.allergens.length} allergène
                                      {product.allergens.length > 1 ? 's' : ''}
                                    </Badge>
                                  </Tooltip>
                                )}
                              </Group>
                            </Table.Td>
                            <Table.Td ta="right" fw={700}>
                              {formatCents(product.priceCents)}
                            </Table.Td>
                            <Table.Td>
                              <Group justify="center">
                                <Switch
                                  checked={product.isAvailable}
                                  onChange={() => toggleAvailability(product)}
                                  aria-label={`${product.name} disponible`}
                                  color="teal"
                                />
                              </Group>
                            </Table.Td>
                            <Table.Td>
                              <Menu position="bottom-end" shadow="md">
                                <Menu.Target>
                                  <ActionIcon
                                    variant="subtle"
                                    color="gray"
                                    aria-label={`Actions pour ${product.name}`}
                                  >
                                    <IconDots size={18} />
                                  </ActionIcon>
                                </Menu.Target>
                                <Menu.Dropdown>
                                  <Menu.Item
                                    leftSection={<IconId size={16} />}
                                    onClick={() => setDetailProduct(product)}
                                  >
                                    Fiche et ingrédients
                                  </Menu.Item>
                                  <Menu.Item
                                    leftSection={<IconEdit size={16} />}
                                    onClick={() => openProduct(product)}
                                  >
                                    Modifier
                                  </Menu.Item>
                                  <Menu.Item
                                    leftSection={
                                      <IconAdjustmentsHorizontal size={16} />
                                    }
                                    onClick={() => setOptionsProduct(product)}
                                  >
                                    Options et suppléments
                                  </Menu.Item>
                                  <Menu.Divider />
                                  <Menu.Item
                                    color="red"
                                    leftSection={<IconTrash size={16} />}
                                    onClick={() =>
                                      confirmDeleteProduct(product)
                                    }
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
                )}
              </Card>
            );
          })}
          {filtering && visible.length === 0 && (
            <Text c="dimmed" ta="center" py="xl">
              Aucun produit ne correspond à la recherche.
            </Text>
          )}
        </Stack>
      </QueryState>

      <CategoryModal
        restaurantId={restaurantId}
        opened={categoryModal}
        category={editedCategory}
        onClose={categoryModalHandlers.close}
      />
      <ProductDrawer
        restaurantId={restaurantId}
        opened={productDrawer}
        categories={categoryList}
        product={editedProduct}
        defaultCategoryId={newProductCategory ?? categoryList[0]?.id}
        onClose={productDrawerHandlers.close}
      />
      <ProductOptionsDrawer
        restaurantId={restaurantId}
        product={optionsProduct}
        onClose={() => setOptionsProduct(null)}
      />
      <ProductDetailDrawer
        restaurantId={restaurantId}
        product={detailProduct}
        onClose={() => setDetailProduct(null)}
        onEdit={(product) => {
          setDetailProduct(null);
          openProduct(product);
        }}
      />
    </>
  );
}

export function MenuPage() {
  return (
    <RestaurantRequired>
      {(restaurantId) => (
        <MenuEditor key={restaurantId} restaurantId={restaurantId} />
      )}
    </RestaurantRequired>
  );
}
