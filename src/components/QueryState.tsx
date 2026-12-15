import { Alert, Button, Center, Loader, Stack, Text } from '@mantine/core';
import { IconAlertTriangle, IconChartBarOff } from '@tabler/icons-react';
import type { ReactNode } from 'react';
import { errorMessage } from '../api/errors';

type QueryStateProps = {
  isLoading: boolean;
  error: unknown;
  onRetry?: () => void;
  /** Vrai si la requête a abouti sans données à afficher. */
  isEmpty?: boolean;
  emptyMessage?: string;
  minHeight?: number;
  children: ReactNode;
};

/** Chargement, erreur (avec nouvel essai) ou absence de données, sinon le contenu. */
export function QueryState({
  isLoading,
  error,
  onRetry,
  isEmpty = false,
  emptyMessage = 'Aucune donnée sur cette période.',
  minHeight = 200,
  children,
}: QueryStateProps) {
  if (isLoading) {
    return (
      <Center mih={minHeight}>
        <Loader color="goodfood" aria-label="Chargement" />
      </Center>
    );
  }
  if (error) {
    return (
      <Alert
        color="red"
        icon={<IconAlertTriangle size={18} />}
        title="Chargement impossible"
        role="alert"
      >
        <Stack gap="xs" align="flex-start">
          <Text size="sm">{errorMessage(error)}</Text>
          {onRetry && (
            <Button size="xs" variant="light" color="red" onClick={onRetry}>
              Réessayer
            </Button>
          )}
        </Stack>
      </Alert>
    );
  }
  if (isEmpty) {
    return (
      <Center mih={minHeight}>
        <Stack align="center" gap="xs">
          <IconChartBarOff size={32} color="var(--mantine-color-gray-5)" />
          <Text c="dimmed">{emptyMessage}</Text>
        </Stack>
      </Center>
    );
  }
  return children;
}
