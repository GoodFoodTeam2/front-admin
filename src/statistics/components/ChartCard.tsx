import {
  Card,
  Group,
  SegmentedControl,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { useState, type ReactNode } from 'react';

export type TableView = {
  columns: string[];
  rows: (string | number)[][];
};

type ChartCardProps = {
  title: string;
  description?: string;
  /** Contrôles à droite du titre (découpage, filtres). */
  actions?: ReactNode;
  /** Données du graphique sous forme de tableau (accessibilité, lecture exacte). */
  table?: TableView;
  children: ReactNode;
};

/** Carte de graphique de la maquette, avec bascule graphique / tableau. */
export function ChartCard({
  title,
  description,
  actions,
  table,
  children,
}: ChartCardProps) {
  const [view, setView] = useState<'chart' | 'table'>('chart');

  return (
    <Card>
      <Group justify="space-between" align="flex-start" mb="lg" gap="sm">
        <Stack gap={2}>
          <Title order={3} fz={22}>
            {title}
          </Title>
          {description && (
            <Text c="dimmed" size="sm">
              {description}
            </Text>
          )}
        </Stack>
        <Group gap="sm">
          {actions}
          {table && (
            <SegmentedControl
              size="xs"
              value={view}
              onChange={(value) => setView(value as 'chart' | 'table')}
              data={[
                { value: 'chart', label: 'Graphique' },
                { value: 'table', label: 'Tableau' },
              ]}
              aria-label={`Affichage de ${title}`}
            />
          )}
        </Group>
      </Group>
      {view === 'table' && table ? (
        <Table.ScrollContainer minWidth={420} mah={360}>
          <Table striped highlightOnHover stickyHeader>
            <Table.Thead>
              <Table.Tr>
                {table.columns.map((column) => (
                  <Table.Th key={column}>{column}</Table.Th>
                ))}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {table.rows.map((row, index) => (
                <Table.Tr key={index}>
                  {row.map((cell, cellIndex) => (
                    <Table.Td key={cellIndex}>{cell}</Table.Td>
                  ))}
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      ) : (
        children
      )}
    </Card>
  );
}
