import { Alert, Anchor, Group, MultiSelect, Text } from '@mantine/core';
import { IconAlertOctagon, IconPackages } from '@tabler/icons-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { useRestaurantIngredients } from '../supplies/api';
import { StockBadge } from '../supplies/StockBadge';

type IngredientsFieldProps = {
  restaurantId: string;
  value: string[];
  onChange: (ingredientIds: string[]) => void;
  onBlur?: () => void;
  error?: string;
};

/**
 * Composition d'un plat : ingrédients des fournisseurs du restaurant, groupés par
 * fournisseur, avec leur état de stock.
 */
export function IngredientsField({
  restaurantId,
  value,
  onChange,
  onBlur,
  error,
}: IngredientsFieldProps) {
  const ingredients = useRestaurantIngredients(restaurantId);
  const list = useMemo(() => ingredients.data ?? [], [ingredients.data]);
  const byId = useMemo(
    () => new Map(list.map((ingredient) => [ingredient.id, ingredient])),
    [list],
  );

  const data = useMemo(() => {
    const groups = new Map<string, { value: string; label: string }[]>();
    for (const ingredient of list) {
      const items = groups.get(ingredient.supplier.name) ?? [];
      items.push({ value: ingredient.id, label: ingredient.name });
      groups.set(ingredient.supplier.name, items);
    }
    return [...groups]
      .sort(([a], [b]) => a.localeCompare(b, 'fr'))
      .map(([group, items]) => ({
        group,
        items: items.sort((a, b) => a.label.localeCompare(b.label, 'fr')),
      }));
  }, [list]);

  const outOfStock = value
    .map((id) => byId.get(id))
    .filter((ingredient) => ingredient?.stockStatus === 'out_of_stock')
    .map((ingredient) => ingredient!.name);

  if (ingredients.isSuccess && list.length === 0) {
    return (
      <Alert
        color="orange"
        icon={<IconPackages size={18} />}
        title="Aucun ingrédient disponible"
      >
        Un plat se compose des ingrédients de vos fournisseurs : ajoutez-en
        depuis la page{' '}
        <Anchor component={Link} to="/fournisseurs" fw={600}>
          Fournisseurs
        </Anchor>
        , puis revenez composer ce plat.
        {error && (
          <Text c="red" size="sm" mt={4}>
            {error}
          </Text>
        )}
      </Alert>
    );
  }

  return (
    <>
      <MultiSelect
        label="Ingrédients"
        description="Ce qu’il faut pour préparer le plat, groupé par fournisseur"
        withAsterisk
        placeholder={
          ingredients.isLoading
            ? 'Chargement...'
            : value.length
              ? undefined
              : 'Choisir les ingrédients...'
        }
        data={data}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        error={error}
        searchable
        clearable
        hidePickedOptions
        nothingFoundMessage="Aucun ingrédient de ce nom"
        renderOption={({ option }) => {
          const ingredient = byId.get(option.value);
          return (
            <Group justify="space-between" wrap="nowrap" w="100%">
              <Text size="sm">{option.label}</Text>
              {ingredient && <StockBadge status={ingredient.stockStatus} />}
            </Group>
          );
        }}
      />
      {outOfStock.length > 0 && (
        <Text size="sm" c="red" mt={-8}>
          <IconAlertOctagon
            size={14}
            style={{ verticalAlign: 'middle', marginRight: 4 }}
          />
          En rupture : {outOfStock.join(', ')}. Le plat ne pourra être préparé
          qu’après réapprovisionnement.
        </Text>
      )}
    </>
  );
}
