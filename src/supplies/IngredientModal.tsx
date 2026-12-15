import { zodResolver } from '@hookform/resolvers/zod';
import {
  Button,
  Group,
  Modal,
  NumberInput,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { numberInputValue } from '../catalogue/forms';
import { notifyError, notifySuccess } from '../lib/notify';
import { useSaveIngredient, type Ingredient } from './api';
import {
  ingredientFormValues,
  ingredientSchema,
  type IngredientForm,
} from './forms';
import { LOW_STOCK_THRESHOLD } from './stock';

type IngredientModalProps = {
  restaurantId: string;
  supplierId: string;
  /** Ingrédient à modifier ; absent pour un ajout. */
  ingredient?: Ingredient;
  opened: boolean;
  onClose: () => void;
};

const QUICK_ADDS = [10, 25, 50];

/** Ajout d'un ingrédient ou mise à jour de son stock (réapprovisionnement). */
export function IngredientModal({
  restaurantId,
  supplierId,
  ingredient,
  opened,
  onClose,
}: IngredientModalProps) {
  const save = useSaveIngredient(restaurantId);
  const form = useForm<
    IngredientForm,
    unknown,
    ReturnType<typeof ingredientSchema.parse>
  >({
    resolver: zodResolver(ingredientSchema),
    defaultValues: ingredientFormValues(ingredient),
  });
  const { errors } = form.formState;

  useEffect(() => {
    if (opened) form.reset(ingredientFormValues(ingredient));
  }, [opened, ingredient, form]);

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await save.mutateAsync({ supplierId, id: ingredient?.id, input: values });
      notifySuccess(
        ingredient
          ? `Stock de « ${values.name} » mis à jour.`
          : `« ${values.name} » ajouté.`,
      );
      onClose();
    } catch (error) {
      notifyError(error);
    }
  });

  const addToStock = (amount: number) => {
    const current = Number(form.getValues('stockQuantity')) || 0;
    form.setValue('stockQuantity', current + amount, { shouldValidate: true });
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        ingredient ? `Stock de « ${ingredient.name} »` : 'Nouvel ingrédient'
      }
      centered
    >
      <form onSubmit={onSubmit} noValidate>
        <Stack>
          <TextInput
            label="Nom"
            placeholder="Tomates, mozzarella..."
            withAsterisk
            error={errors.name?.message}
            {...form.register('name')}
          />
          <Controller
            control={form.control}
            name="stockQuantity"
            render={({ field }) => (
              <NumberInput
                label="Stock (pièces)"
                description={`Une pièce permet de préparer un plat. Stock bas en dessous de ${LOW_STOCK_THRESHOLD}.`}
                withAsterisk
                min={0}
                allowDecimal={false}
                thousandSeparator=" "
                value={field.value ?? ''}
                onChange={(value) => field.onChange(numberInputValue(value))}
                onBlur={field.onBlur}
                error={errors.stockQuantity?.message}
              />
            )}
          />
          <Group gap="xs">
            <Text size="sm" c="dimmed">
              Réception :
            </Text>
            {QUICK_ADDS.map((amount) => (
              <Button
                key={amount}
                size="compact-sm"
                variant="light"
                onClick={() => addToStock(amount)}
              >
                +{amount}
              </Button>
            ))}
          </Group>
          <Group justify="flex-end" mt="sm">
            <Button variant="default" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" loading={form.formState.isSubmitting}>
              Enregistrer
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
