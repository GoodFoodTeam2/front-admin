import { createBrowserRouter, type RouteObject } from 'react-router';
import { RequireAuth, RequireRole } from '../auth/guards';
import { MenuPage } from '../catalogue/MenuPage';
import { DeliveriesPage } from '../deliveries/DeliveriesPage';
import { OrdersPage } from '../orders/OrdersPage';
import { LoginPage } from '../auth/LoginPage';
import { RestaurantScopeProvider } from '../restaurants/RestaurantScope';
import { RestaurantsPage } from '../restaurants/RestaurantsPage';
import { CustomerStatisticsPage } from '../statistics/CustomerStatisticsPage';
import { DashboardPage } from '../statistics/DashboardPage';
import { FinanceStatisticsPage } from '../statistics/FinanceStatisticsPage';
import { InsightsPage } from '../statistics/InsightsPage';
import { OrderStatisticsPage } from '../statistics/OrderStatisticsPage';
import { StocksPage } from '../supplies/StocksPage';
import { SuppliersPage } from '../supplies/SuppliersPage';
import { AppLayout } from './layout/AppLayout';
import { ADMIN_ONLY } from './navigation';
import { NotFoundPage } from './NotFoundPage';

/** Pages de la mise en page principale (utilisateur connecté). */
const appRoutes: RouteObject[] = [
  { index: true, element: <DashboardPage /> },
  { path: 'statistiques/commandes', element: <OrderStatisticsPage /> },
  { path: 'statistiques/clients', element: <CustomerStatisticsPage /> },
  { path: 'statistiques/financieres', element: <FinanceStatisticsPage /> },
  { path: 'indicateurs', element: <InsightsPage /> },
  { path: 'commandes', element: <OrdersPage /> },
  { path: 'livraisons', element: <DeliveriesPage /> },
  { path: 'menu', element: <MenuPage /> },
  { path: 'stocks', element: <StocksPage /> },
  { path: 'fournisseurs', element: <SuppliersPage /> },
  {
    path: 'restaurants',
    element: (
      <RequireRole roles={ADMIN_ONLY}>
        <RestaurantsPage />
      </RequireRole>
    ),
  },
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
