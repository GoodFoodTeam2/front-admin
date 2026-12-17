import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Group, Modal, Stack, Text, TextInput } from '@mantine/core';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { notifyError, notifySuccess } from '../lib/notify';
import { useAssignCourier, type Delivery } from './api';
import { courierSchema, type CourierForm } from './forms';

type AssignCourierModalProps = {
  restaurantId: string;
  delivery: Delivery | null;
  onClose: () => void;
};

export function AssignCourierModal({
  restaurantId,
  delivery,
  onClose,
}: AssignCourierModalProps) {
  const assign = useAssignCourier(restaurantId);
  const form = useForm<CourierForm, unknown, z.output<typeof courierSchema>>({
    resolver: zodResolver(courierSchema),
    defaultValues: { courierId: '' },
  });

  useEffect(() => {
    if (delivery) form.reset({ courierId: delivery.courierId ?? '' });
  }, [delivery, form]);

  const onSubmit = form.handleSubmit(async ({ courierId }) => {
    try {
      await assign.mutateAsync({ deliveryId: delivery!.id, courierId });
      notifySuccess(`Livreur affecté à la commande ${delivery!.orderNumber}.`);
      onClose();
    } catch (error) {
      notifyError(error);
    }
  });

  return (
    <Modal
      opened={delivery !== null}
      onClose={onClose}
      title={delivery?.courierId ? 'Changer de livreur' : 'Affecter un livreur'}
      centered
    >
      <form onSubmit={onSubmit} noValidate>
        <Stack>
          <Text size="sm" c="dimmed">
            Commande {delivery?.orderNumber}. Les livreurs peuvent aussi prendre
            eux-mêmes une livraison depuis leur application.
          </Text>
          <TextInput
            label="Identifiant du livreur"
            description="Identifiant du compte livreur, communiqué par l’administration"
            placeholder="0198f4c2-…"
            withAsterisk
            error={form.formState.errors.courierId?.message}
            {...form.register('courierId')}
          />
          <Group justify="flex-end" mt="sm">
            <Button variant="default" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" loading={form.formState.isSubmitting}>
              Affecter
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
