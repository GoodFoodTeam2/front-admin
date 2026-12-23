import { z } from 'zod';
import { euros } from '../catalogue/forms';
import { centsToEuroInput, euroInputToCents } from '../lib/format';
import { normalizePhone } from '../supplies/forms';
import type { RestaurantDetail, RestaurantInput } from './api';

/** Jours ISO 8601, comme le Catalogue : 1 = lundi ... 7 = dimanche. */
export const WEEK_DAYS = [
  { value: 1, label: 'Lundi' },
  { value: 2, label: 'Mardi' },
  { value: 3, label: 'Mercredi' },
  { value: 4, label: 'Jeudi' },
  { value: 5, label: 'Vendredi' },
  { value: 6, label: 'Samedi' },
  { value: 7, label: 'Dimanche' },
] as const;

export function dayLabel(dayOfWeek: number): string {
  return WEEK_DAYS.find((day) => day.value === dayOfWeek)?.label ?? '—';
}

/** Gamme de prix du Catalogue (1 à 3), affichée en symboles « € ». */
export const PRICE_RANGES = [
  { value: '1', label: '€', description: 'Abordable' },
  { value: '2', label: '€€', description: 'Intermédiaire' },
  { value: '3', label: '€€€', description: 'Haut de gamme' },
] as const;

export function formatPriceRange(priceRange: number): string {
  return '€'.repeat(Math.min(Math.max(priceRange, 1), 3));
}

/** Le Catalogue garde 6 décimales (environ 10 cm). */
const roundCoordinate = (value: number) => Math.round(value * 1e6) / 1e6;

const COORDINATES =
  /^(-?\d{1,3}(?:[.,]\d+)?)(?:\s*[,;]\s*|\s+)(-?\d{1,3}(?:[.,]\d+)?)$/;

/**
 * Coordonnées copiées d'une carte en ligne, « latitude, longitude » :
 * « 44.8378, -0.5792 », « 44,8378 ; -0,5792 » ou « 44.8378 -0.5792 ».
 */
export function parseCoordinates(
  value: string,
): { latitude: number; longitude: number } | null {
  const match = COORDINATES.exec(value.trim());
  if (!match) return null;
  const [latitude, longitude] = [match[1], match[2]].map((part) =>
    roundCoordinate(Number(part.replace(',', '.'))),
  );
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  return { latitude, longitude };
}

export function formatCoordinates(latitude: number, longitude: number) {
  return `${latitude}, ${longitude}`;
}

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `${max} caractères au plus`)
    .transform((value) => value || null);

const requiredText = (message: string, max: number) =>
  z.string().trim().min(1, message).max(max, `${max} caractères au plus`);

const imageUrl = z
  .string()
  .trim()
  .max(500, '500 caractères au plus')
  .refine(
    (value) => !value || /^https?:\/\/\S+$/i.test(value),
    'Adresse web invalide (https://...)',
  )
  .transform((value) => value || null);

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const openingHour = z
  .object({
    dayOfWeek: z.number({ error: 'Jour requis' }).int().min(1).max(7),
    opensAt: z.string().regex(TIME, 'Heure requise'),
    closesAt: z.string().regex(TIME, 'Heure requise'),
  })
  .refine((slot) => slot.closesAt > slot.opensAt, {
    path: ['closesAt'],
    message: 'La fermeture doit suivre l’ouverture',
  });

/** Repère le premier créneau qui chevauche un autre créneau du même jour. */
function findOverlap(
  slots: { dayOfWeek: number; opensAt: string; closesAt: string }[],
): number | null {
  for (const [index, slot] of slots.entries()) {
    const overlaps = slots.some(
      (other, otherIndex) =>
        otherIndex < index &&
        other.dayOfWeek === slot.dayOfWeek &&
        slot.opensAt < other.closesAt &&
        other.opensAt < slot.closesAt,
    );
    if (overlaps) return index;
  }
  return null;
}

export const restaurantSchema = z
  .object({
    name: requiredText('Nom requis', 120),
    description: optionalText(2000),
    cityId: z.string().min(1, 'Ville requise'),
    addressLine1: requiredText('Adresse requise', 200),
    addressLine2: optionalText(200),
    postalCode: requiredText('Code postal requis', 10),
    coordinates: z
      .string()
      .trim()
      .min(1, 'Coordonnées requises')
      .transform((value, context) => {
        const parsed = parseCoordinates(value);
        if (!parsed) {
          context.addIssue({
            code: 'custom',
            message:
              'Format attendu : latitude, longitude (ex. 44.8378, -0.5792)',
          });
          return z.NEVER;
        }
        return parsed;
      }),
    phone: z
      .string()
      .trim()
      .transform((value) => (value ? normalizePhone(value) : null))
      .refine(
        (value) => value === null || /^\+[1-9]\d{1,14}$/.test(value),
        'Numéro invalide (ex. 05 56 00 12 34 ou +32 2 000 12 34)',
      ),
    email: z
      .string()
      .trim()
      .max(254, '254 caractères au plus')
      .refine(
        (value) => !value || z.email().safeParse(value).success,
        'Adresse e-mail invalide',
      )
      .transform((value) => value || null),
    logoUrl: imageUrl,
    coverImageUrl: imageUrl,
    priceRange: z.enum(['1', '2', '3'], { error: 'Gamme de prix requise' }),
    deliveryFee: euros('Frais de livraison requis'),
    minimumOrder: euros('Minimum de commande requis'),
    preparationMinutes: z
      .number({ error: 'Durée requise' })
      .int('Nombre entier de minutes')
      .min(1, 'Une minute au moins')
      .max(240, '240 minutes au plus'),
    cuisineTypeIds: z.array(z.string()),
    openingHours: z.array(openingHour).max(28, '28 créneaux au plus'),
    isActive: z.boolean(),
    ownerUserId: z
      .string()
      .trim()
      .refine(
        (value) => !value || z.uuid().safeParse(value).success,
        'Identifiant de compte invalide (UUID)',
      )
      .transform((value) => value || null),
    assignOwnerRole: z.boolean(),
  })
  .superRefine((values, context) => {
    const index = findOverlap(values.openingHours);
    if (index !== null) {
      context.addIssue({
        code: 'custom',
        path: ['openingHours', index, 'opensAt'],
        message: 'Ce créneau en chevauche un autre le même jour',
      });
    }
  });
export type RestaurantForm = z.input<typeof restaurantSchema>;
export type RestaurantValues = z.output<typeof restaurantSchema>;

/** Horaires du Catalogue triés par jour puis par heure d'ouverture. */
export function sortOpeningHours<
  T extends { dayOfWeek: number; opensAt: string },
>(slots: T[]): T[] {
  return [...slots].sort(
    (a, b) => a.dayOfWeek - b.dayOfWeek || a.opensAt.localeCompare(b.opensAt),
  );
}

export function restaurantFormValues(
  restaurant?: RestaurantDetail,
): RestaurantForm {
  return {
    name: restaurant?.name ?? '',
    description: restaurant?.description ?? '',
    cityId: restaurant?.cityId ?? '',
    addressLine1: restaurant?.address.line1 ?? '',
    addressLine2: restaurant?.address.line2 ?? '',
    postalCode: restaurant?.address.postalCode ?? '',
    coordinates: restaurant
      ? formatCoordinates(
          restaurant.address.latitude,
          restaurant.address.longitude,
        )
      : '',
    phone: restaurant?.phone ?? '',
    email: restaurant?.email ?? '',
    logoUrl: restaurant?.logoUrl ?? '',
    coverImageUrl: restaurant?.coverImageUrl ?? '',
    priceRange: String(restaurant?.priceRange ?? 2) as '1' | '2' | '3',
    deliveryFee: centsToEuroInput(restaurant?.deliveryFeeCents ?? 299),
    minimumOrder: centsToEuroInput(restaurant?.minimumOrderCents ?? 1500),
    preparationMinutes: restaurant?.preparationMinutes ?? 20,
    cuisineTypeIds: restaurant?.cuisineTypeIds ?? [],
    openingHours: sortOpeningHours(
      restaurant?.openingHours.map(({ dayOfWeek, opensAt, closesAt }) => ({
        dayOfWeek,
        opensAt: opensAt.slice(0, 5),
        closesAt: closesAt.slice(0, 5),
      })) ?? [],
    ),
    isActive: restaurant?.isActive ?? true,
    ownerUserId: restaurant?.ownerUserId ?? '',
    assignOwnerRole: true,
  };
}

export function toRestaurantInput(values: RestaurantValues): RestaurantInput {
  return {
    name: values.name,
    description: values.description,
    cityId: values.cityId,
    addressLine1: values.addressLine1,
    addressLine2: values.addressLine2,
    postalCode: values.postalCode,
    latitude: values.coordinates.latitude,
    longitude: values.coordinates.longitude,
    phone: values.phone,
    email: values.email,
    logoUrl: values.logoUrl,
    coverImageUrl: values.coverImageUrl,
    priceRange: Number(values.priceRange),
    deliveryFeeCents: euroInputToCents(values.deliveryFee),
    minimumOrderCents: euroInputToCents(values.minimumOrder),
    preparationMinutes: values.preparationMinutes,
    cuisineTypeIds: values.cuisineTypeIds,
    openingHours: sortOpeningHours(values.openingHours),
    isActive: values.isActive,
    ownerUserId: values.ownerUserId,
  };
}

/** Le rôle Franchisé est à donner si un propriétaire est renseigné et qu'il a changé. */
export function shouldAssignOwner(
  values: RestaurantValues,
  restaurant?: RestaurantDetail,
): values is RestaurantValues & { ownerUserId: string } {
  return (
    values.assignOwnerRole &&
    values.ownerUserId !== null &&
    values.ownerUserId !== restaurant?.ownerUserId
  );
}
