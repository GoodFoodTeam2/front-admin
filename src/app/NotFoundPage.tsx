import { Button, Center, Stack, Text, Title } from '@mantine/core';
import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <Center mih={420}>
      <Stack align="center" gap="xs" ta="center">
        <Text fz={64} fw={800} c="goodfood.5" lh={1}>
          404
        </Text>
        <Title order={1}>Page introuvable</Title>
        <Text c="dimmed">Cette page n'existe pas.</Text>
        <Button component={Link} to="/" mt="md">
          Retour à l'accueil
        </Button>
      </Stack>
    </Center>
  );
}
