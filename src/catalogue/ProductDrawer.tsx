import { zodResolver } from '@hookform/resolvers/zod';
import {
  Button,
  Center,
  Drawer,
  Group,
  Image,
  Loader,
  MultiSelect,
  NumberInput,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Textarea,
  TextInput,
} from '@mantine/core';
import { IconCurrencyEuro } from '@tabler/icons-react';
import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { notifyError, notifySuccess } from '../lib/notify';
import { ALLERGEN_OPTIONS } from './allergens';
import { IngredientsField } from './IngredientsField';
import {
  useProductIngredients,
  useSaveProduct,
  useSetProductIngredients,
  type Category,
  type ProductSummary,
} from './api';
import {
  ingredientsChanged,
  numberInputValue,
  productFormValues,
  productSchema,
  toProductInput,
  type ProductForm,
} from './forms';

type ProductDrawerProps = {
  restaurantId: string;
  opened: boolean;
  categories: Category[];
  /** Produit à modifier ; absent pour une création. */
  product?: ProductSummary;
  /** Catégorie proposée pour un nouveau produit. */
  defaultCategoryId?: string;
  onClose: () => void;
};

const NO_INGREDIENTS: string[] = [];

export function ProductDrawer({
  restaurantId,
  opened,
  categories,
  product,
  defaultCategoryId,
  onClose,
}: ProductDrawerProps) {
  const composition = useProductIngredients(
    restaurantId,
    opened && product ? product.id : null,
  );
  const savedIngredientIds = useMemo(
    () =>
      composition.data?.map((ingredient) => ingredient.id) ?? NO_INGREDIENTS,
    [composition.data],
  );

  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position="right"
      size="lg"
      title={product ? `Modifier « ${product.name} »` : 'Nouveau produit'}
    >
      {product && composition.isLoading ? (
        <Center mih={240}>
          <Loader color="goodfood" aria-label="Chargement" />
        </Center>
      ) : (
        <ProductForm
          restaurantId={restaurantId}
          opened={opened}
          categories={categories}
          product={product}
          defaultCategoryId={defaultCategoryId}
          savedIngredientIds={savedIngredientIds}
          onClose={onClose}
        />
      )}
    </Drawer>
  );
}

type ProductFormProps = Omit<ProductDrawerProps, 'opened'> & {
  opened: boolean;
  /** Composition enregistrée du produit (vide pour une création). */
  savedIngredientIds: string[];
};

function ProductForm({
  restaurantId,
  opened,
  categories,
  product,
  defaultCategoryId,
  savedIngredientIds,
  onClose,
}: ProductFormProps) {
  const save = useSaveProduct(restaurantId);
  const setIngredients = useSetProductIngredients(restaurantId);
  /** Produit créé dont la composition n'a pas pu être enregistrée : on le complète. */
  const [createdId, setCreatedId] = useState<string | null>(null);
  const form = useForm<
    ProductForm,
    unknown,
    ReturnType<typeof productSchema.parse>
  >({
    resolver: zodResolver(productSchema),
    defaultValues: productFormValues(
      product,
      defaultCategoryId,
      savedIngredientIds,
    ),
  });
  const imageUrl = form.watch('imageUrl');

  useEffect(() => {
    if (!opened) return;
    form.reset(
      productFormValues(product, defaultCategoryId, savedIngredientIds),
    );
    setCreatedId(null);
  }, [opened, product, defaultCategoryId, savedIngredientIds, form]);

  const onSubmit = form.handleSubmit(async (values) => {
    let productId = product?.id ?? createdId;
    try {
      const saved = await save.mutateAsync({
        id: productId ?? undefined,
        input: toProductInput(values),
      });
      productId = saved.id;
    } catch (error) {
      notifyError(error);
      return;
    }

    const previous = createdId ? NO_INGREDIENTS : savedIngredientIds;
    if (ingredientsChanged(values.ingredientIds, previous)) {
      try {
        await setIngredients.mutateAsync({
          productId,
          ingredientIds: values.ingredientIds,
        });
      } catch (error) {
        // Produit enregistré sans sa composition : un nouvel essai le complète.
        if (!product) setCreatedId(productId);
        notifyError(error, 'Ingrédients non enregistrés');
        return;
      }
    }

    notifySuccess(product ? 'Produit modifié.' : 'Produit ajouté à la carte.');
    onClose();
  });

  const errors = form.formState.errors;

  return (
    <form onSubmit={onSubmit} noValidate>
      <Stack>
        <TextInput
          label="Nom"
          withAsterisk
          error={errors.name?.message}
          {...form.register('name')}
        />
        <Textarea
          label="Description"
          autosize
          minRows={2}
          error={errors.description?.message}
          {...form.register('description')}
        />
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <Controller
            control={form.control}
            name="categoryId"
            render={({ field }) => (
              <Select
                label="Catégorie"
                withAsterisk
                data={categories.map((category) => ({
                  value: category.id,
                  label: category.name,
                }))}
                value={field.value || null}
                onChange={(value) => field.onChange(value ?? '')}
                onBlur={field.onBlur}
                error={errors.categoryId?.message}
                allowDeselect={false}
              />
            )}
          />
          <Controller
            control={form.control}
            name="price"
            render={({ field }) => (
              <NumberInput
                label="Prix"
                withAsterisk
                rightSection={<IconCurrencyEuro size={16} />}
                decimalScale={2}
                fixedDecimalScale
                decimalSeparator=","
                min={0}
                value={field.value ?? ''}
                onChange={(value) => field.onChange(numberInputValue(value))}
                onBlur={field.onBlur}
                error={errors.price?.message}
              />
            )}
          />
        </SimpleGrid>
        <Controller
          control={form.control}
          name="allergens"
          render={({ field }) => (
            <MultiSelect
              label="Allergènes"
              placeholder={
                field.value.length ? undefined : 'Aucun allergène déclaré'
              }
              data={ALLERGEN_OPTIONS}
              value={field.value}
              onChange={field.onChange}
              searchable
              clearable
            />
          )}
        />
        <Controller
          control={form.control}
          name="ingredientIds"
          render={({ field }) => (
            <IngredientsField
              restaurantId={restaurantId}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              error={errors.ingredientIds?.message}
            />
          )}
        />
        <TextInput
          label="Image (adresse web)"
          placeholder="https://..."
          error={errors.imageUrl?.message}
          {...form.register('imageUrl')}
        />
        {imageUrl && /^https?:\/\//.test(imageUrl) && (
          <Image src={imageUrl} alt="" h={140} radius="md" fit="cover" />
        )}
        <Group>
          <Switch label="Végétarien" {...form.register('isVegetarian')} />
          <Switch
            label="Disponible à la commande"
            {...form.register('isAvailable')}
          />
        </Group>
        <Group justify="flex-end" mt="md">
          <Button variant="default" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" loading={form.formState.isSubmitting}>
            Enregistrer
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
