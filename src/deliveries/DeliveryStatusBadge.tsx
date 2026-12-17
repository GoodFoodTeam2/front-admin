import { Badge } from '@mantine/core';
import type { DeliveryStatus } from './api';
import { DELIVERY_STATUS } from './status';

export function DeliveryStatusBadge({ status }: { status: DeliveryStatus }) {
  const { label, color } = DELIVERY_STATUS[status];
  return (
    <Badge color={color} variant="light">
      {label}
    </Badge>
  );
}
