import { z } from 'zod';
import type { Ingredient, Supplier, SupplierInput } from './api';

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `${max} caractères au plus`)
    .transform((value) => value || null);

/** Format attendu par le service : « + » suivi de 15 chiffres au plus. */
const E164 = /^\+[1-9]\d{1,14}$/;

/**
 * Numéro saisi librement vers le format E.164 : séparateurs retirés, « 00 » international
 * et numéro français à 10 chiffres (« 06 12 34 56 78 » → « +33612345678 »).
 */
export function normalizePhone(value: string): string {
  const compact = value.replace(/[\s.()-]/g, '');
  if (/^00\d+$/.test(compact)) return `+${compact.slice(2)}`;
  if (/^0\d{9}$/.test(compact)) return `+33${compact.slice(1)}`;
  return compact;
}

/** Affichage d'un numéro français : « +33 1 99 00 12 34 ». */
export function formatPhone(value: string): string {
  const match = /^\+33(\d)(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(value);
  return match ? `+33 ${match.slice(1).join(' ')}` : value;
}

export const supplierSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Nom requis')
    .max(150, '150 caractères au plus'),
  contactName: optionalText(150),
  email: z
    .string()
    .trim()
    .max(254, '254 caractères au plus')
    .refine(
      (value) => !value || z.email().safeParse(value).success,
      'Adresse e-mail invalide',
    )
    .transform((value) => value || null),
  phone: z
    .string()
    .trim()
    .transform((value) => (value ? normalizePhone(value) : null))
    .refine(
      (value) => value === null || E164.test(value),
      'Numéro invalide (ex. 01 99 00 12 34 ou +33 1 99 00 12 34)',
    ),
  notes: optionalText(1000),
});
export type SupplierForm = z.input<typeof supplierSchema>;

export function supplierFormValues(supplier?: Supplier): SupplierForm {
  return {
    name: supplier?.name ?? '',
    contactName: supplier?.contactName ?? '',
    email: supplier?.email ?? '',
    phone: supplier?.phone ?? '',
    notes: supplier?.notes ?? '',
  };
}

export function toSupplierInput(
  values: z.output<typeof supplierSchema>,
): SupplierInput {
  return values;
}

/** Stock en pièces : une pièce permet de préparer un plat. */
export const stockQuantity = z
  .number({ error: 'Quantité requise' })
  .int('Nombre entier de pièces')
  .min(0, 'La quantité ne peut pas être négative')
  .max(1_000_000, 'Un million de pièces au plus');

export const ingredientSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Nom requis')
    .max(150, '150 caractères au plus'),
  stockQuantity,
});
export type IngredientForm = z.input<typeof ingredientSchema>;

export function ingredientFormValues(ingredient?: Ingredient): IngredientForm {
  return {
    name: ingredient?.name ?? '',
    stockQuantity: ingredient?.stockQuantity ?? 0,
  };
}
