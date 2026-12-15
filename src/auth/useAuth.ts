import { createContext, useContext } from 'react';
import type { User } from './session';

export type AuthContextValue = {
  user: User | null;
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context)
    throw new Error('useAuth doit être utilisé dans <AuthProvider>.');
  return context;
}

/** Utilisateur connecté (pages protégées uniquement). */
export function useCurrentUser(): User {
  const { user } = useAuth();
  if (!user) throw new Error('Aucun utilisateur connecté.');
  return user;
}
