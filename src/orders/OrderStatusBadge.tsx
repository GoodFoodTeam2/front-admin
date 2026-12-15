import { Badge } from '@mantine/core';
import type { OrderStatus } from './api';
import { ORDER_STATUS } from './status';

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { label, color } = ORDER_STATUS[status];
  return (
    <Badge color={color} variant="light">
      {label}
    </Badge>
  );
}
