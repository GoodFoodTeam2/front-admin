import { zodResolver } from '@hookform/resolvers/zod';
import {
  Button,
  Group,
  Modal,
  Stack,
  Switch,
  Textarea,
  TextInput,
} from '@mantine/core';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { notifyError, notifySuccess } from '../lib/notify';
import { useSaveCategory, type Category } from './api';
import {
  categoryFormValues,
  categorySchema,
  toCategoryInput,
  type CategoryForm,
} from './forms';

type CategoryModalProps = {
  restaurantId: string;
  opened: boolean;
  /** Catégorie à modifier ; absente pour une création. */
  category?: Category;
  onClose: () => void;
};

export function CategoryModal({
  restaurantId,
  opened,
  category,
  onClose,
}: CategoryModalProps) {
  const save = useSaveCategory(restaurantId);
  const form = useForm<
    CategoryForm,
    unknown,
    ReturnType<typeof categorySchema.parse>
  >({
    resolver: zodResolver(categorySchema),
    defaultValues: categoryFormValues(category),
  });

  useEffect(() => {
    if (opened) form.reset(categoryFormValues(category));
  }, [opened, category, form]);

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await save.mutateAsync({
        id: category?.id,
        input: toCategoryInput(values),
      });
      notifySuccess(category ? 'Catégorie modifiée.' : 'Catégorie créée.');
      onClose();
    } catch (error) {
      notifyError(error);
    }
  });

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={category ? 'Modifier la catégorie' : 'Nouvelle catégorie'}
      centered
    >
      <form onSubmit={onSubmit} noValidate>
        <Stack>
          <TextInput
            label="Nom"
            placeholder="Entrées, Plats, Desserts..."
            withAsterisk
            error={form.formState.errors.name?.message}
            {...form.register('name')}
          />
          <Textarea
            label="Description"
            autosize
            minRows={2}
            error={form.formState.errors.description?.message}
            {...form.register('description')}
          />
          <Switch
            label="Visible sur la carte"
            description="Une catégorie masquée cache ses produits aux clients"
            {...form.register('isActive')}
          />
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
