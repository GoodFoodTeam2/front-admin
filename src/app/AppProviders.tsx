import '@mantine/core/styles.css';
import '@mantine/charts/styles.css';
import '@mantine/dates/styles.css';
import '@mantine/notifications/styles.css';
import 'dayjs/locale/fr';

import { DatesProvider } from '@mantine/dates';
import { MantineProvider } from '@mantine/core';
import { ModalsProvider } from '@mantine/modals';
import { Notifications } from '@mantine/notifications';
import { QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { AuthProvider } from '../auth/AuthProvider';
import { createQueryClient } from './queryClient';
import { cssVariablesResolver, theme } from './theme';

type AppProvidersProps = {
  children: ReactNode;
  /** `test` : Mantine sans animation ni masquage selon la position (absente de jsdom). */
  env?: 'default' | 'test';
};

export function AppProviders({ children, env }: AppProvidersProps) {
  const [queryClient] = useState(createQueryClient);

  return (
    <MantineProvider
      env={env}
      theme={theme}
      defaultColorScheme="light"
      cssVariablesResolver={cssVariablesResolver}
    >
      <DatesProvider settings={{ locale: 'fr', firstDayOfWeek: 1 }}>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <ModalsProvider
              labels={{ confirm: 'Confirmer', cancel: 'Annuler' }}
            >
              <Notifications position="top-right" />
              {children}
            </ModalsProvider>
          </AuthProvider>
        </QueryClientProvider>
      </DatesProvider>
    </MantineProvider>
  );
}
