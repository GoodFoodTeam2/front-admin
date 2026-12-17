import { zodResolver } from '@hookform/resolvers/zod';
import {
  Button,
  Center,
  Divider,
  Drawer,
  Group,
  Loader,
  MultiSelect,
  NumberInput,
  SegmentedControl,
  Input,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Textarea,
  TextInput,
} from '@mantine/core';
import { IconCurrencyEuro, IconMapPin } from '@tabler/icons-react';
import { useEffect, useMemo } from 'react';
import { Controller, useForm, useWatch, type Control } from 'react-hook-form';
import { numberInputValue } from '../catalogue/forms';
import { notifyError, notifySuccess } from '../lib/notify';
import {
  useAssignFranchiseOwner,
  useCities,
  useCuisineTypes,
  useRestaurant,
  useSaveRestaurant,
  type RestaurantDetail,
} from './api';
import {
  PRICE_RANGES,
  restaurantFormValues,
  restaurantSchema,
  shouldAssignOwner,
  toRestaurantInput,
  type RestaurantForm,
  type RestaurantValues,
} from './forms';
import { OpeningHoursField } from './OpeningHoursField';

type RestaurantFormDrawerProps = {
  opened: boolean;
  /** Restaurant à modifier ; null pour une création. */
  restaurantId: string | null;
  onClose: () => void;
  /** Appelé après l'enregistrement avec la fiche à jour. */
  onSaved?: (restaurant: RestaurantDetail) => void;
};

export function RestaurantFormDrawer({
  opened,
  restaurantId,
  onClose,
  onSaved,
}: RestaurantFormDrawerProps) {
  const detail = useRestaurant(opened ? restaurantId : null);
  const restaurant = restaurantId ? detail.data : undefined;
  const isEdit = Boolean(restaurantId);

  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position="right"
      size="xl"
      title={
        isEdit
          ? `Modifier « ${restaurant?.name ?? '…'} »`
          : 'Nouveau restaurant'
      }
    >
      {isEdit && !restaurant ? (
        <Center mih={240}>
          <Loader color="goodfood" aria-label="Chargement" />
        </Center>
      ) : (
        <RestaurantFormBody
          key={restaurant?.id ?? 'new'}
          opened={opened}
          restaurant={restaurant}
          onClose={onClose}
          onSaved={onSaved}
        />
      )}
    </Drawer>
  );
}

type RestaurantFormBodyProps = {
  opened: boolean;
  restaurant?: RestaurantDetail;
  onClose: () => void;
  onSaved?: (restaurant: RestaurantDetail) => void;
};

function RestaurantFormBody({
  opened,
  restaurant,
  onClose,
  onSaved,
}: RestaurantFormBodyProps) {
  const cities = useCities();
  const cuisineTypes = useCuisineTypes();
  const save = useSaveRestaurant();
  const assignOwner = useAssignFranchiseOwner();
  const form = useForm<RestaurantForm, unknown, RestaurantValues>({
    resolver: zodResolver(restaurantSchema),
    defaultValues: restaurantFormValues(restaurant),
  });
  const { errors } = form.formState;

  useEffect(() => {
    if (opened) form.reset(restaurantFormValues(restaurant));
  }, [opened, restaurant, form]);

  const cityOptions = useMemo(() => {
    const byCountry = new Map<string, { value: string; label: string }[]>();
    for (const city of cities.data ?? []) {
      const group = byCountry.get(city.country.name) ?? [];
      group.push({ value: city.id, label: city.name });
      byCountry.set(city.country.name, group);
    }
    return [...byCountry].map(([group, items]) => ({ group, items }));
  }, [cities.data]);

  const onSubmit = form.handleSubmit(async (values) => {
    let saved: RestaurantDetail;
    try {
      saved = await save.mutateAsync({
        id: restaurant?.id,
        input: toRestaurantInput(values),
      });
    } catch (error) {
      notifyError(error);
      return;
    }
    notifySuccess(
      restaurant ? 'Restaurant modifié.' : `Restaurant « ${saved.name} » créé.`,
    );
    if (shouldAssignOwner(values, restaurant)) {
      try {
        await assignOwner.mutateAsync({
          userId: values.ownerUserId,
          restaurantId: saved.id,
        });
        notifySuccess('Rôle Franchisé attribué au propriétaire.');
      } catch (error) {
        notifyError(error, 'Rôle du propriétaire non attribué');
      }
    }
    onSaved?.(saved);
    onClose();
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      <Stack>
        <TextInput
          label="Nom"
          placeholder="Aloha Chartrons"
          withAsterisk
          error={errors.name?.message}
          {...form.register('name')}
        />
        <Textarea
          label="Description"
          placeholder="Ce que les clients verront sur la fiche du restaurant"
          autosize
          minRows={2}
          error={errors.description?.message}
          {...form.register('description')}
        />
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <Controller
            control={form.control}
            name="cuisineTypeIds"
            render={({ field }) => (
              <MultiSelect
                label="Types de cuisine"
                placeholder={field.value.length ? undefined : 'Choisir...'}
                data={(cuisineTypes.data ?? []).map((type) => ({
                  value: type.id,
                  label: type.name,
                }))}
                value={field.value}
                onChange={field.onChange}
                searchable
                clearable
              />
            )}
          />
          <Controller
            control={form.control}
            name="priceRange"
            render={({ field }) => (
              <Input.Wrapper label="Gamme de prix">
                <SegmentedControl
                  fullWidth
                  mt={4}
                  aria-label="Gamme de prix"
                  data={PRICE_RANGES.map((range) => ({
                    value: range.value,
                    label: range.label,
                  }))}
                  value={field.value}
                  onChange={field.onChange}
                />
              </Input.Wrapper>
            )}
          />
        </SimpleGrid>

        <Divider label="Adresse" labelPosition="left" mt="xs" />
        <TextInput
          label="Adresse"
          placeholder="58 rue Notre-Dame"
          withAsterisk
          error={errors.addressLine1?.message}
          {...form.register('addressLine1')}
        />
        <TextInput
          label="Complément d’adresse"
          error={errors.addressLine2?.message}
          {...form.register('addressLine2')}
        />
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <TextInput
            label="Code postal"
            withAsterisk
            error={errors.postalCode?.message}
            {...form.register('postalCode')}
          />
          <Controller
            control={form.control}
            name="cityId"
            render={({ field }) => (
              <Select
                label="Ville"
                withAsterisk
                placeholder={cities.isLoading ? 'Chargement...' : 'Choisir...'}
                data={cityOptions}
                value={field.value || null}
                onChange={(value) => field.onChange(value ?? '')}
                onBlur={field.onBlur}
                error={errors.cityId?.message}
                searchable
                allowDeselect={false}
                nothingFoundMessage="Ville non desservie"
              />
            )}
          />
        </SimpleGrid>
        <TextInput
          label="Coordonnées GPS"
          description="Latitude, longitude : clic droit sur le lieu dans une carte en ligne, puis copier"
          placeholder="44.852, -0.5705"
          withAsterisk
          leftSection={<IconMapPin size={16} />}
          error={errors.coordinates?.message}
          {...form.register('coordinates')}
        />

        <Divider label="Contact et visuels" labelPosition="left" mt="xs" />
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <TextInput
            label="Téléphone"
            type="tel"
            placeholder="05 56 00 12 34"
            error={errors.phone?.message}
            {...form.register('phone')}
          />
          <TextInput
            label="E-mail"
            type="email"
            placeholder="contact@restaurant.fr"
            error={errors.email?.message}
            {...form.register('email')}
          />
          <TextInput
            label="Logo (adresse web)"
            placeholder="https://..."
            error={errors.logoUrl?.message}
            {...form.register('logoUrl')}
          />
          <TextInput
            label="Image de couverture (adresse web)"
            placeholder="https://..."
            error={errors.coverImageUrl?.message}
            {...form.register('coverImageUrl')}
          />
        </SimpleGrid>

        <Divider label="Livraison" labelPosition="left" mt="xs" />
        <SimpleGrid cols={{ base: 1, sm: 3 }}>
          <Controller
            control={form.control}
            name="deliveryFee"
            render={({ field }) => (
              <NumberInput
                label="Frais de livraison"
                rightSection={<IconCurrencyEuro size={16} />}
                decimalScale={2}
                fixedDecimalScale
                decimalSeparator=","
                min={0}
                value={field.value ?? ''}
                onChange={(value) => field.onChange(numberInputValue(value))}
                onBlur={field.onBlur}
                error={errors.deliveryFee?.message}
              />
            )}
          />
          <Controller
            control={form.control}
            name="minimumOrder"
            render={({ field }) => (
              <NumberInput
                label="Minimum de commande"
                rightSection={<IconCurrencyEuro size={16} />}
                decimalScale={2}
                fixedDecimalScale
                decimalSeparator=","
                min={0}
                value={field.value ?? ''}
                onChange={(value) => field.onChange(numberInputValue(value))}
                onBlur={field.onBlur}
                error={errors.minimumOrder?.message}
              />
            )}
          />
          <Controller
            control={form.control}
            name="preparationMinutes"
            render={({ field }) => (
              <NumberInput
                label="Préparation (minutes)"
                allowDecimal={false}
                min={1}
                max={240}
                value={field.value ?? ''}
                onChange={(value) => field.onChange(numberInputValue(value))}
                onBlur={field.onBlur}
                error={errors.preparationMinutes?.message}
              />
            )}
          />
        </SimpleGrid>

        <Divider mt="xs" />
        <OpeningHoursField control={form.control} errors={errors} />

        <Divider label="Franchise" labelPosition="left" mt="xs" />
        <TextInput
          label="Compte du franchisé propriétaire"
          description="Identifiant (UUID) du compte, affiché dans la fiche utilisateur du service d’authentification"
          placeholder="01a181e3-dd30-7db8-8a61-..."
          error={errors.ownerUserId?.message}
          {...form.register('ownerUserId')}
        />
        <OwnerRoleSwitch
          control={form.control}
          currentOwnerId={restaurant?.ownerUserId ?? null}
        />
        <Controller
          control={form.control}
          name="isActive"
          render={({ field }) => (
            <Switch
              label="Restaurant actif"
              description="Un restaurant inactif n’apparaît plus aux clients ; rien n’est supprimé"
              checked={field.value}
              onChange={(event) => field.onChange(event.currentTarget.checked)}
              onBlur={field.onBlur}
            />
          )}
        />

        <Group justify="flex-end" mt="md">
          <Button variant="default" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" loading={form.formState.isSubmitting}>
            {restaurant ? 'Enregistrer' : 'Créer le restaurant'}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

type OwnerRoleSwitchProps = {
  control: Control<RestaurantForm, unknown, RestaurantValues>;
  currentOwnerId: string | null;
};

/**
 * Proposé seulement quand le propriétaire change. Isolé pour que la saisie de
 * l'identifiant ne redessine pas tout le formulaire.
 */
function OwnerRoleSwitch({ control, currentOwnerId }: OwnerRoleSwitchProps) {
  const ownerUserId = useWatch({ control, name: 'ownerUserId' }).trim();
  if (!ownerUserId || ownerUserId === currentOwnerId) return null;
  return (
    <Controller
      control={control}
      name="assignOwnerRole"
      render={({ field }) => (
        <Switch
          label="Donner à ce compte le rôle Franchisé sur ce restaurant"
          description="Le franchisé y aura accès à sa prochaine connexion"
          checked={field.value}
          onChange={(event) => field.onChange(event.currentTarget.checked)}
          onBlur={field.onBlur}
        />
      )}
    />
  );
}
