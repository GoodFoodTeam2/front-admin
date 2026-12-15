import { Group, Stack, Text, Title } from '@mantine/core';
import type { ReactNode } from 'react';

type PageHeaderProps = {
  title: string;
  description?: ReactNode;
  /** Actions alignées à droite (boutons, filtres). */
  actions?: ReactNode;
};

/** Titre de page de la maquette : grand titre et sous-titre grisé. */
export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <Group justify="space-between" align="flex-end" mb="xl" gap="md">
      <Stack gap={6}>
        <Title order={1} fz={{ base: 28, md: 34 }}>
          {title}
        </Title>
        {description && (
          <Text c="dimmed" size="lg">
            {description}
          </Text>
        )}
      </Stack>
      {actions && <Group gap="sm">{actions}</Group>}
    </Group>
  );
}
