import {
  Anchor,
  Badge,
  Button,
  Code,
  Drawer,
  Group,
  Image,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { IconEdit, IconMapPin } from '@tabler/icons-react';
import type { ReactNode } from 'react';
import { QueryState } from '../components/QueryState';
import { formatCents } from '../lib/format';
import { formatPhone } from '../supplies/forms';
import { useRestaurant, type RestaurantDetail } from './api';
import { WEEK_DAYS, formatPriceRange, sortOpeningHours } from './forms';

type RestaurantDetailDrawerProps = {
  restaurantId: string | null;
  onClose: () => void;
  onEdit: (restaurantId: string) => void;
};

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Stack gap={2}>
      <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
        {label}
      </Text>
      <Text component="div" size="sm">
        {children}
      </Text>
    </Stack>
  );
}

/** Créneaux regroupés par jour : « 11:30 – 14:30, 18:30 – 22:30 ». */
function OpeningHoursTable({
  hours,
}: {
  hours: RestaurantDetail['openingHours'];
}) {
  const sorted = sortOpeningHours(hours);
  return (
    <Table withRowBorders={false} verticalSpacing={4}>
      <Table.Tbody>
        {WEEK_DAYS.map((day) => {
          const slots = sorted.filter((slot) => slot.dayOfWeek === day.value);
          return (
            <Table.Tr key={day.value}>
              <Table.Td w={120} fw={500}>
                {day.label}
              </Table.Td>
              <Table.Td c={slots.length ? undefined : 'dimmed'}>
                {slots.length
                  ? slots
                      .map(
                        (slot) =>
                          `${slot.opensAt.slice(0, 5)} – ${slot.closesAt.slice(0, 5)}`,
                      )
                      .join(', ')
                  : 'Fermé'}
              </Table.Td>
            </Table.Tr>
          );
        })}
      </Table.Tbody>
    </Table>
  );
}

function RestaurantSheet({ restaurant }: { restaurant: RestaurantDetail }) {
  const { address } = restaurant;
  const mapUrl = `https://www.openstreetmap.org/?mlat=${address.latitude}&mlon=${address.longitude}#map=17/${address.latitude}/${address.longitude}`;
  return (
    <Stack gap="lg">
      {restaurant.coverImageUrl && (
        <Image
          src={restaurant.coverImageUrl}
          alt=""
          h={160}
          radius="md"
          fit="cover"
        />
      )}
      <Group gap="sm">
        {restaurant.logoUrl && (
          <Image src={restaurant.logoUrl} alt="" w={48} h={48} radius="md" />
        )}
        <Stack gap={4}>
          <Title order={3}>{restaurant.name}</Title>
          <Group gap={6}>
            <Badge color={restaurant.isActive ? 'teal' : 'gray'}>
              {restaurant.isActive ? 'Actif' : 'Inactif'}
            </Badge>
            <Badge variant="light">
              {formatPriceRange(restaurant.priceRange)}
            </Badge>
            {restaurant.cuisineTypes.map((type) => (
              <Badge key={type.slug} variant="outline" color="gray">
                {type.name}
              </Badge>
            ))}
          </Group>
        </Stack>
      </Group>
      {restaurant.description && (
        <Text size="sm">{restaurant.description}</Text>
      )}

      <SimpleGrid cols={2} spacing="md">
        <Field label="Adresse">
          {address.line1}
          {address.line2 && <br />}
          {address.line2}
          <br />
          {address.postalCode} {address.city}, {address.country}
          <br />
          <Anchor href={mapUrl} target="_blank" rel="noreferrer" size="sm">
            <Group gap={4} component="span">
              <IconMapPin size={14} />
              {address.latitude}, {address.longitude}
            </Group>
          </Anchor>
        </Field>
        <Field label="Contact">
          {restaurant.phone ? formatPhone(restaurant.phone) : '—'}
          <br />
          {restaurant.email ?? '—'}
        </Field>
        <Field label="Frais de livraison">
          {formatCents(restaurant.deliveryFeeCents)}
        </Field>
        <Field label="Minimum de commande">
          {formatCents(restaurant.minimumOrderCents)}
        </Field>
        <Field label="Préparation">{restaurant.preparationMinutes} min</Field>
        <Field label="Adresse web">
          <Code>{restaurant.slug}</Code>
        </Field>
        <Field label="Franchisé propriétaire">
          {restaurant.ownerUserId ? (
            <Code>{restaurant.ownerUserId}</Code>
          ) : (
            <Text span c="dimmed" size="sm">
              Aucun
            </Text>
          )}
        </Field>
        <Field label="Fuseau horaire">{restaurant.timezone}</Field>
      </SimpleGrid>

      <Field label="Horaires">
        <OpeningHoursTable hours={restaurant.openingHours} />
      </Field>
    </Stack>
  );
}

export function RestaurantDetailDrawer({
  restaurantId,
  onClose,
  onEdit,
}: RestaurantDetailDrawerProps) {
  const detail = useRestaurant(restaurantId);
  return (
    <Drawer
      opened={restaurantId !== null}
      onClose={onClose}
      position="right"
      size="lg"
      title="Fiche du restaurant"
    >
      <QueryState
        isLoading={detail.isLoading}
        error={detail.error}
        onRetry={() => void detail.refetch()}
      >
        {detail.data && (
          <Stack>
            <RestaurantSheet restaurant={detail.data} />
            <Group justify="flex-end">
              <Button
                leftSection={<IconEdit size={16} />}
                onClick={() => onEdit(detail.data.id)}
              >
                Modifier
              </Button>
            </Group>
          </Stack>
        )}
      </QueryState>
    </Drawer>
  );
}
