/**
 * Raccourcis vers les schémas générés depuis le Swagger de chaque microservice
 * (`npm run api:types`). Jamais de type d'API écrit à la main.
 */
import type { components as AuthComponents } from './schema/auth';
import type { components as CatalogueComponents } from './schema/catalogue';
import type { components as DeliveryComponents } from './schema/delivery';
import type { components as OrderComponents } from './schema/order';
import type { components as ReportingComponents } from './schema/reporting';

export type AuthSchemas = AuthComponents['schemas'];
export type CatalogueSchemas = CatalogueComponents['schemas'];
export type OrderSchemas = OrderComponents['schemas'];
export type DeliverySchemas = DeliveryComponents['schemas'];
export type ReportingSchemas = ReportingComponents['schemas'];
