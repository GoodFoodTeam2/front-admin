import { Container, Stack, Text, Title } from '@mantine/core';

export function HomePage() {
  return (
    <Container size="sm" py="xl">
      <Stack gap="xs">
        <Title order={1}>GoodFood — Back-office</Title>
        <Text c="dimmed">
          Gestion de la carte des restaurants : catégories, produits, options et
          fournisseurs.
        </Text>
      </Stack>
    </Container>
  );
}
