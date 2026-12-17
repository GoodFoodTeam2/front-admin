import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { AccessDeniedPage } from '../app/AccessDeniedPage';
import { useAuth } from './useAuth';
import { canUseBackOffice, type Role } from './session';

/** Pages réservées aux utilisateurs connectés avec un rôle du back-office. */
export function RequireAuth({ children }: { children?: ReactNode }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return (
      <Navigate
        to="/connexion"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }
  if (!canUseBackOffice(user)) {
    return <AccessDeniedPage fullPage />;
  }
  return children ?? <Outlet />;
}

/** Pages réservées à certains rôles : les autres voient « Accès refusé ». */
export function RequireRole({
  roles,
  children,
}: {
  roles: readonly Role[];
  children?: ReactNode;
}) {
  const { user } = useAuth();
  if (!user || !roles.includes(user.role)) {
    return <AccessDeniedPage />;
  }
  return children ?? <Outlet />;
}
