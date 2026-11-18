import { Anchor, Container, Stack, Text, Title } from '@mantine/core';
import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <Container size="sm" py="xl">
      <Stack gap="xs">
        <Title order={1}>Page introuvable</Title>
        <Text c="dimmed">Cette page n'existe pas.</Text>
        <Anchor component={Link} to="/">
          Retour à l'accueil
        </Anchor>
      </Stack>
    </Container>
  );
}
