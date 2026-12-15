import { zodResolver } from '@hookform/resolvers/zod';
import {
  Button,
  Drawer,
  Group,
  Image,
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
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { notifyError, notifySuccess } from '../lib/notify';
import { ALLERGEN_OPTIONS } from './allergens';
import { useSaveProduct, type Category, type ProductSummary } from './api';
import {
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

export function ProductDrawer({
  restaurantId,
  opened,
  categories,
  product,
  defaultCategoryId,
  onClose,
}: ProductDrawerProps) {
  const save = useSaveProduct(restaurantId);
  const form = useForm<
    ProductForm,
    unknown,
    ReturnType<typeof productSchema.parse>
  >({
    resolver: zodResolver(productSchema),
    defaultValues: productFormValues(product, defaultCategoryId),
  });
  const imageUrl = form.watch('imageUrl');

  useEffect(() => {
    if (opened) form.reset(productFormValues(product, defaultCategoryId));
  }, [opened, product, defaultCategoryId, form]);

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await save.mutateAsync({
        id: product?.id,
        input: toProductInput(values),
      });
      notifySuccess(
        product ? 'Produit modifié.' : 'Produit ajouté à la carte.',
      );
      onClose();
    } catch (error) {
      notifyError(error);
    }
  });

  const errors = form.formState.errors;

  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position="right"
      size="lg"
      title={product ? `Modifier « ${product.name} »` : 'Nouveau produit'}
    >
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
    </Drawer>
  );
}
