import { createBrowserRouter, type RouteObject } from 'react-router';
import { RequireAuth } from '../auth/guards';
import { LoginPage } from '../auth/LoginPage';
import { RestaurantScopeProvider } from '../restaurants/RestaurantScope';
import { HomePage } from './HomePage';
import { AppLayout } from './layout/AppLayout';
import { NotFoundPage } from './NotFoundPage';

/** Pages de la mise en page principale (utilisateur connecté). */
const appRoutes: RouteObject[] = [
  { index: true, element: <HomePage /> },
  { path: '*', element: <NotFoundPage /> },
];

export const routes: RouteObject[] = [
  { path: '/connexion', element: <LoginPage /> },
  {
    element: (
      <RequireAuth>
        <RestaurantScopeProvider>
          <AppLayout />
        </RestaurantScopeProvider>
      </RequireAuth>
    ),
    children: appRoutes,
  },
];

export const router = createBrowserRouter(routes);
