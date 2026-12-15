import {
  Button,
  Center,
  Group,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import { IconLock } from '@tabler/icons-react';
import { Link } from 'react-router';
import { useAuth } from '../auth/useAuth';

type AccessDeniedPageProps = {
  /** Page entière (compte sans accès au back-office) plutôt que contenu de la mise en page. */
  fullPage?: boolean;
};

export function AccessDeniedPage({ fullPage = false }: AccessDeniedPageProps) {
  const { logout } = useAuth();

  return (
    <Center mih={fullPage ? '100vh' : 420} p="xl">
      <Stack align="center" gap="md" maw={460} ta="center">
        <ThemeIcon size={64} radius="xl" variant="light" color="red">
          <IconLock size={32} />
        </ThemeIcon>
        <Title order={2}>Accès refusé</Title>
        <Text c="dimmed">
          {fullPage
            ? 'Ce compte n’a pas accès au back-office : il est réservé aux franchisés et aux administrateurs.'
            : 'Votre rôle ne vous permet pas d’ouvrir cette page.'}
        </Text>
        <Group>
          {fullPage ? (
            <Button onClick={() => void logout()}>Changer de compte</Button>
          ) : (
            <Button component={Link} to="/">
              Retour au tableau de bord
            </Button>
          )}
        </Group>
      </Stack>
    </Center>
  );
}
