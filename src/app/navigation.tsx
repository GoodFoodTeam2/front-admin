import {
  IconAlertTriangle,
  IconBuildingStore,
  IconCurrencyDollar,
  IconLayoutDashboard,
  IconShoppingBag,
  IconMotorbike,
  IconPackages,
  IconReceipt,
  IconToolsKitchen2,
  IconTruckDelivery,
  IconUsers,
  type Icon,
} from '@tabler/icons-react';
import type { ComponentType } from 'react';
import type { Role } from '../auth/session';
import { StockAlertBadge } from '../supplies/StockAlertBadge';

export type NavItem = {
  label: string;
  to: string;
  icon: Icon;
  /** Rôles qui voient l'entrée (et peuvent ouvrir la page). */
  roles: readonly Role[];
  /** Compteur affiché à droite de l'entrée (alertes). */
  badge?: ComponentType<{ compact?: boolean }>;
};

export type NavSection = {
  /** Titre de la section (absent : pas de titre). */
  title?: string;
  items: NavItem[];
};

const ALL: readonly Role[] = ['Franchise', 'Admin'];
export const ADMIN_ONLY: readonly Role[] = ['Admin'];

export const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Pilotage',
    items: [
      {
        label: 'Tableau de bord',
        to: '/',
        icon: IconLayoutDashboard,
        roles: ALL,
      },
      {
        label: 'Statistiques Commandes',
        to: '/statistiques/commandes',
        icon: IconShoppingBag,
        roles: ALL,
      },
      {
        label: 'Statistiques Clients',
        to: '/statistiques/clients',
        icon: IconUsers,
        roles: ALL,
      },
      {
        label: 'Statistiques Financières',
        to: '/statistiques/financieres',
        icon: IconCurrencyDollar,
        roles: ALL,
      },
      {
        label: 'Indicateurs Décisionnels',
        to: '/indicateurs',
        icon: IconAlertTriangle,
        roles: ALL,
      },
    ],
  },
  {
    title: 'Service',
    items: [
      {
        label: 'Commandes',
        to: '/commandes',
        icon: IconReceipt,
        roles: ALL,
      },
      {
        label: 'Livraisons',
        to: '/livraisons',
        icon: IconMotorbike,
        roles: ALL,
      },
    ],
  },
  {
    title: 'Restaurant',
    items: [
      {
        label: 'Menu & Produits',
        to: '/menu',
        icon: IconToolsKitchen2,
        roles: ALL,
      },
      {
        label: 'Stocks',
        to: '/stocks',
        icon: IconPackages,
        roles: ALL,
        badge: StockAlertBadge,
      },
      {
        label: 'Fournisseurs',
        to: '/fournisseurs',
        icon: IconTruckDelivery,
        roles: ALL,
      },
    ],
  },
  {
    title: 'Administration',
    items: [
      {
        label: 'Restaurants',
        to: '/restaurants',
        icon: IconBuildingStore,
        roles: ADMIN_ONLY,
      },
    ],
  },
];

/** Sections et entrées visibles pour un rôle (sections vides retirées). */
export function navigationFor(role: Role): NavSection[] {
  return NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => item.roles.includes(role)),
  })).filter((section) => section.items.length > 0);
}
