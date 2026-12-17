import { z } from 'zod';

/** Identifiant (UUID) du compte livreur, sans espaces ni majuscules. */
export const courierSchema = z.object({
  courierId: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.uuid({ error: 'Identifiant de livreur invalide' })),
});
export type CourierForm = z.input<typeof courierSchema>;
