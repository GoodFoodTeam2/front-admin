import { useQueryClient } from '@tanstack/react-query';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { apiRequest } from '../api/http';
import {
  getSession,
  saveSession,
  sessionFromTokens,
  subscribeSession,
  type Session,
  type TokenResponse,
} from './session';
import { AuthContext } from './useAuth';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(getSession);

  // Session renouvelée ou vidée par le client HTTP (jeton refusé)
  useEffect(() => subscribeSession(setSession), []);

  const login = useCallback(async (email: string, password: string) => {
    const tokens = await apiRequest<TokenResponse>('/auth/api/auth/login', {
      method: 'POST',
      body: { email, password },
      auth: false,
    });
    const next = sessionFromTokens(tokens);
    if (!next)
      throw new Error('Jeton reçu illisible : contactez un administrateur.');
    saveSession(next);
    return next.user;
  }, []);

  const logout = useCallback(async () => {
    const current = getSession();
    saveSession(null);
    queryClient.clear();
    if (current) {
      // Révocation du jeton de renouvellement ; la session locale est déjà fermée.
      await apiRequest('/auth/api/auth/logout', {
        method: 'POST',
        body: { refreshToken: current.refreshToken },
        auth: false,
      }).catch(() => undefined);
    }
  }, [queryClient]);

  const value = useMemo(
    () => ({ user: session?.user ?? null, login, logout }),
    [session, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
