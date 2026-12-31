import type { ReactNode } from 'react';
import { AppProviders } from '../app/AppProviders';

/**
 * Fournisseurs de l'application en environnement de test. jsdom ne calcule aucune mise en
 * page : sans `env="test"`, Mantine juge la cible d'un menu hors écran et le masque
 * (`display: none`) dès sa position calculée.
 */
export function TestProviders({ children }: { children: ReactNode }) {
  return <AppProviders env="test">{children}</AppProviders>;
}
