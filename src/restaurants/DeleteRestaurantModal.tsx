import {
  Alert,
  Button,
  Group,
  Modal,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import { IconAlertTriangle } from '@tabler/icons-react';
import { useState } from 'react';
import { notifyError, notifySuccess } from '../lib/notify';
import { useDeleteRestaurant, type ManagedRestaurant } from './api';

type DeleteRestaurantModalProps = {
  restaurant: ManagedRestaurant | null;
  onClose: () => void;
  /** Proposé à la place de la suppression : retirer le restaurant sans rien perdre. */
  onDeactivate: (restaurant: ManagedRestaurant) => void;
};

/** Suppression définitive : le nom du restaurant est à recopier pour confirmer. */
export function DeleteRestaurantModal({
  restaurant,
  onClose,
  onDeactivate,
}: DeleteRestaurantModalProps) {
  const remove = useDeleteRestaurant();
  const [typed, setTyped] = useState('');
  const confirmed = restaurant !== null && typed.trim() === restaurant.name;

  const close = () => {
    setTyped('');
    onClose();
  };

  const onDelete = () => {
    if (!restaurant) return;
    remove.mutate(restaurant.id, {
      onSuccess: () => {
        notifySuccess(`Restaurant « ${restaurant.name} » supprimé.`);
        close();
      },
      onError: (error) => notifyError(error),
    });
  };

  return (
    <Modal
      opened={restaurant !== null}
      onClose={close}
      title="Supprimer le restaurant"
      centered
    >
      {restaurant && (
        <Stack>
          <Alert
            color="red"
            icon={<IconAlertTriangle size={18} />}
            title="Suppression définitive"
          >
            {`La carte, les horaires, les fournisseurs et les ingrédients de « ${restaurant.name} » seront effacés. `}
            Pour le retirer de l’application sans rien perdre, désactivez-le
            plutôt.
          </Alert>
          <TextInput
            label={`Recopiez « ${restaurant.name} » pour confirmer`}
            value={typed}
            onChange={(event) => setTyped(event.currentTarget.value)}
            data-autofocus
          />
          <Group justify="space-between">
            {restaurant.isActive ? (
              <Button
                variant="subtle"
                onClick={() => {
                  onDeactivate(restaurant);
                  close();
                }}
              >
                Désactiver plutôt
              </Button>
            ) : (
              <Text />
            )}
            <Group gap="sm">
              <Button variant="default" onClick={close}>
                Annuler
              </Button>
              <Button
                color="red"
                disabled={!confirmed}
                loading={remove.isPending}
                onClick={onDelete}
              >
                Supprimer
              </Button>
            </Group>
          </Group>
        </Stack>
      )}
    </Modal>
  );
}
