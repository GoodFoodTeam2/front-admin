import { Badge } from '@mantine/core';
import { useRestaurantScope } from '../restaurants/useRestaurantScope';
import { useRestaurantIngredients } from './api';
import { stockAlertMessage, stockSummary } from './stock';

type StockAlertBadgeProps = {
  /** Barre latérale repliée : une pastille sans nombre. */
  compact?: boolean;
};

/** Nombre d'ingrédients à réapprovisionner, affiché dans la navigation. */
export function StockAlertBadge({ compact = false }: StockAlertBadgeProps) {
  const { restaurantId } = useRestaurantScope();
  if (!restaurantId) return null;
  return <Count restaurantId={restaurantId} compact={compact} />;
}

function Count({
  restaurantId,
  compact,
}: {
  restaurantId: string;
  compact: boolean;
}) {
  const ingredients = useRestaurantIngredients(restaurantId);
  const summary = stockSummary(ingredients.data ?? []);
  if (summary.toRestock === 0) return null;

  const label = `À réapprovisionner : ${stockAlertMessage(summary)}`;
  const color = summary.outOfStock > 0 ? 'red' : 'orange';
  if (compact) {
    return (
      <Badge
        color={color}
        circle
        size="xs"
        pos="absolute"
        top={6}
        right={6}
        aria-label={label}
        title={label}
      >
        {' '}
      </Badge>
    );
  }
  return (
    <Badge color={color} ml="auto" aria-label={label} title={label}>
      {summary.toRestock}
    </Badge>
  );
}
