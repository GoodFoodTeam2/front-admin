import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Box,
  Button,
  Group,
  Paper,
  PasswordInput,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { IconAlertCircle, IconLock, IconMail } from '@tabler/icons-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { z } from 'zod';
import { errorMessage } from '../api/errors';
import { Logo } from '../components/Logo';
import { useAuth } from './useAuth';
import { canUseBackOffice } from './session';
import classes from './LoginPage.module.css';

const loginSchema = z.object({
  email: z.email('Adresse e-mail invalide'),
  password: z.string().min(1, 'Mot de passe requis'),
});

type LoginForm = z.infer<typeof loginSchema>;

type LocationState = { from?: string } | null;

export function LoginPage() {
  const { user, login, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<string | null>(null);
  const from = (location.state as LocationState)?.from ?? '/';

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  if (user && canUseBackOffice(user)) {
    return <Navigate to={from} replace />;
  }

  const onSubmit = form.handleSubmit(async ({ email, password }) => {
    setError(null);
    try {
      const loggedIn = await login(email, password);
      if (!canUseBackOffice(loggedIn)) {
        await logout();
        setError(
          'Ce compte n’a pas accès au back-office : il est réservé aux franchisés et aux administrateurs.',
        );
        return;
      }
      await navigate(from, { replace: true });
    } catch (caught) {
      setError(errorMessage(caught));
    }
  });

  return (
    <Box className={classes.page}>
      <Box className={classes.brandPanel} visibleFrom="md">
        <Logo size={56} withText inverted />
        <Stack gap="sm" maw={420}>
          <Title order={2} c="white">
            Pilotez vos restaurants en un coup d’œil
          </Title>
          <Text c="goodfood.1" size="lg">
            Commandes, carte, fournisseurs, livraisons et statistiques réunis
            dans un seul espace.
          </Text>
        </Stack>
        <Text c="night.3" size="sm">
          Espace réservé aux franchisés et aux administrateurs GoodFood.
        </Text>
      </Box>

      <Box className={classes.formPanel}>
        <Paper className={classes.card} p="xl" shadow="md" withBorder>
          <form onSubmit={onSubmit} noValidate>
            <Stack gap="lg">
              <Group hiddenFrom="md">
                <Logo size={40} withText />
              </Group>
              <div>
                <Title order={2}>Connexion</Title>
                <Text c="dimmed" size="sm">
                  Accédez à votre espace d’administration.
                </Text>
              </div>

              {error && (
                <Alert
                  color="red"
                  icon={<IconAlertCircle size={18} />}
                  role="alert"
                >
                  {error}
                </Alert>
              )}

              <TextInput
                label="Adresse e-mail"
                placeholder="vous@goodfood.fr"
                autoComplete="username"
                leftSection={<IconMail size={16} />}
                error={form.formState.errors.email?.message}
                {...form.register('email')}
              />
              <PasswordInput
                label="Mot de passe"
                autoComplete="current-password"
                leftSection={<IconLock size={16} />}
                error={form.formState.errors.password?.message}
                {...form.register('password')}
              />
              <Button
                type="submit"
                size="md"
                loading={form.formState.isSubmitting}
                fullWidth
              >
                Se connecter
              </Button>
            </Stack>
          </form>
        </Paper>
      </Box>
    </Box>
  );
}
