import { zodResolver } from '@hookform/resolvers/zod';
import {
  Button,
  Group,
  Modal,
  SimpleGrid,
  Stack,
  Textarea,
  TextInput,
} from '@mantine/core';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { notifyError, notifySuccess } from '../lib/notify';
import { useSaveSupplier, type Supplier } from './api';
import {
  supplierFormValues,
  supplierSchema,
  toSupplierInput,
  type SupplierForm,
} from './forms';

type SupplierModalProps = {
  restaurantId: string;
  opened: boolean;
  /** Fournisseur à modifier ; absent pour une création. */
  supplier?: Supplier;
  onClose: () => void;
};

export function SupplierModal({
  restaurantId,
  opened,
  supplier,
  onClose,
}: SupplierModalProps) {
  const save = useSaveSupplier(restaurantId);
  const form = useForm<
    SupplierForm,
    unknown,
    ReturnType<typeof supplierSchema.parse>
  >({
    resolver: zodResolver(supplierSchema),
    defaultValues: supplierFormValues(supplier),
  });
  const { errors } = form.formState;

  useEffect(() => {
    if (opened) form.reset(supplierFormValues(supplier));
  }, [opened, supplier, form]);

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await save.mutateAsync({
        id: supplier?.id,
        input: toSupplierInput(values),
      });
      notifySuccess(supplier ? 'Fournisseur modifié.' : 'Fournisseur ajouté.');
      onClose();
    } catch (error) {
      notifyError(error);
    }
  });

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={supplier ? 'Modifier le fournisseur' : 'Nouveau fournisseur'}
      size="lg"
      centered
    >
      <form onSubmit={onSubmit} noValidate>
        <Stack>
          <TextInput
            label="Nom"
            placeholder="Primeurs Martin"
            withAsterisk
            error={errors.name?.message}
            {...form.register('name')}
          />
          <TextInput
            label="Contact"
            placeholder="Nom de l’interlocuteur"
            error={errors.contactName?.message}
            {...form.register('contactName')}
          />
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <TextInput
              label="E-mail"
              type="email"
              placeholder="commandes@fournisseur.fr"
              error={errors.email?.message}
              {...form.register('email')}
            />
            <TextInput
              label="Téléphone"
              type="tel"
              placeholder="01 99 00 12 34"
              error={errors.phone?.message}
              {...form.register('phone')}
            />
          </SimpleGrid>
          <Textarea
            label="Notes"
            placeholder="Jours de livraison, minimum de commande..."
            autosize
            minRows={2}
            error={errors.notes?.message}
            {...form.register('notes')}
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
