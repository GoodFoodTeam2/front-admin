import { Badge } from '@mantine/core';
import type { StockStatus } from './api';
import { STOCK_STATUS } from './stock';

/** État d'un stock : couleur, icône et libellé (jamais la couleur seule). */
export function StockBadge({ status }: { status: StockStatus }) {
  const { label, color, icon: Icon } = STOCK_STATUS[status];
  return (
    <Badge
      color={color}
      variant={status === 'ok' ? 'light' : 'filled'}
      leftSection={<Icon size={12} />}
    >
      {label}
    </Badge>
  );
}
