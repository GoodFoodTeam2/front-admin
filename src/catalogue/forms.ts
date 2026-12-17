import { z } from 'zod';
import { centsToEuroInput, euroInputToCents } from '../lib/format';
import type {
  AllergenCode,
  Category,
  CategoryInput,
  OptionInput,
  ProductDetail,
  ProductInput,
  ProductOption,
} from './api';
import { isAllergenCode } from './allergens';

const optionalText = z
  .string()
  .trim()
  .transform((value) => value || null);

/** Montant saisi en euros, au centime près. */
export const euros = (message: string) =>
  z
    .number({ error: message })
    .min(0, 'Le montant ne peut pas être négatif')
    .max(10_000, 'Montant trop élevé')
    .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6, {
      message: 'Deux décimales au plus',
    });

// --- Catégorie ---------------------------------------------------------------------------

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Nom requis')
    .max(100, '100 caractères au plus'),
  description: optionalText,
  isActive: z.boolean(),
});
export type CategoryForm = z.input<typeof categorySchema>;

export function categoryFormValues(category?: Category): CategoryForm {
  return {
    name: category?.name ?? '',
    description: category?.description ?? '',
    isActive: category?.isActive ?? true,
  };
}

export function toCategoryInput(
  values: z.output<typeof categorySchema>,
): CategoryInput {
  return values;
}

// --- Produit -----------------------------------------------------------------------------

export const productSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Nom requis')
    .max(150, '150 caractères au plus'),
  description: optionalText,
  categoryId: z.string().min(1, 'Catégorie requise'),
  price: euros('Prix requis').refine(
    (value) => value > 0,
    'Le prix doit être positif',
  ),
  imageUrl: z
    .string()
    .trim()
    .refine(
      (value) => !value || /^https?:\/\/\S+$/i.test(value),
      'Adresse web invalide',
    )
    .transform((value) => value || null),
  isVegetarian: z.boolean(),
  isAvailable: z.boolean(),
  allergens: z.array(z.string()),
  ingredientIds: z
    .array(z.string())
    .min(
      1,
      'Choisissez au moins un ingrédient : un plat ne s’enregistre pas sans sa composition',
    ),
});
export type ProductForm = z.input<typeof productSchema>;

export function productFormValues(
  product?: Pick<
    ProductDetail,
    | 'name'
    | 'description'
    | 'category'
    | 'priceCents'
    | 'imageUrl'
    | 'isVegetarian'
    | 'isAvailable'
    | 'allergens'
  >,
  defaultCategoryId = '',
  ingredientIds: string[] = [],
): ProductForm {
  return {
    name: product?.name ?? '',
    description: product?.description ?? '',
    categoryId: product?.category.id ?? defaultCategoryId,
    price: product
      ? centsToEuroInput(product.priceCents)
      : (undefined as unknown as number),
    imageUrl: product?.imageUrl ?? '',
    isVegetarian: product?.isVegetarian ?? false,
    isAvailable: product?.isAvailable ?? true,
    allergens: product?.allergens.map((allergen) => allergen.code) ?? [],
    ingredientIds,
  };
}

/** Vrai si la composition choisie diffère de celle enregistrée (ordre indifférent). */
export function ingredientsChanged(
  selected: string[],
  saved: string[],
): boolean {
  const savedIds = new Set(saved);
  return (
    selected.length !== savedIds.size ||
    selected.some((id) => !savedIds.has(id))
  );
}

export function toProductInput(
  values: z.output<typeof productSchema>,
): ProductInput {
  return {
    name: values.name,
    description: values.description,
    categoryId: values.categoryId,
    priceCents: euroInputToCents(values.price),
    imageUrl: values.imageUrl,
    isVegetarian: values.isVegetarian,
    isAvailable: values.isAvailable,
    allergens: values.allergens.filter(isAllergenCode) as AllergenCode[],
  };
}

// --- Option et choix ---------------------------------------------------------------------

export const optionSchema = z
  .object({
    label: z
      .string()
      .trim()
      .min(1, 'Libellé requis')
      .max(100, '100 caractères au plus'),
    description: optionalText,
    minSelections: z
      .number({ error: 'Nombre requis' })
      .int()
      .min(0, 'Minimum 0'),
    maxSelections: z
      .number({ error: 'Nombre requis' })
      .int()
      .min(1, 'Minimum 1'),
    choices: z
      .array(
        z.object({
          id: z.string().optional(),
          label: z
            .string()
            .trim()
            .min(1, 'Libellé requis')
            .max(100, '100 caractères au plus'),
          priceDelta: euros('Supplément requis'),
          isAvailable: z.boolean(),
        }),
      )
      .min(1, 'Au moins un choix'),
  })
  .refine((option) => option.maxSelections >= option.minSelections, {
    path: ['maxSelections'],
    message: 'Le maximum doit être supérieur ou égal au minimum',
  })
  .refine((option) => option.maxSelections <= option.choices.length, {
    path: ['maxSelections'],
    message: 'Le maximum ne peut pas dépasser le nombre de choix',
  });
export type OptionForm = z.input<typeof optionSchema>;

export function optionFormValues(option?: ProductOption): OptionForm {
  return {
    label: option?.label ?? '',
    description: option?.description ?? '',
    minSelections: option?.minSelections ?? 0,
    maxSelections: option?.maxSelections ?? 1,
    choices: option?.choices.map((choice) => ({
      id: choice.id,
      label: choice.label,
      priceDelta: centsToEuroInput(choice.priceDeltaCents),
      isAvailable: choice.isAvailable,
    })) ?? [{ label: '', priceDelta: 0, isAvailable: true }],
  };
}

export function toOptionInput(
  values: z.output<typeof optionSchema>,
): OptionInput {
  return {
    label: values.label,
    description: values.description,
    minSelections: values.minSelections,
    maxSelections: values.maxSelections,
    choices: values.choices.map((choice) => ({
      ...(choice.id ? { id: choice.id } : {}),
      label: choice.label,
      priceDeltaCents: euroInputToCents(choice.priceDelta),
      isAvailable: choice.isAvailable,
    })),
  };
}

/** Résumé d'une option : « Obligatoire · 1 choix », « Facultatif · jusqu'à 3 choix ». */
export function describeSelection(
  option: Pick<ProductOption, 'minSelections' | 'maxSelections'>,
) {
  const required = option.minSelections > 0 ? 'Obligatoire' : 'Facultatif';
  const count =
    option.minSelections === option.maxSelections
      ? `${option.maxSelections} choix`
      : `${option.minSelections > 0 ? `${option.minSelections} à ` : 'jusqu’à '}${option.maxSelections} choix`;
  return `${required} · ${count}`;
}

/**
 * Valeur d'un `NumberInput` : un nombre, ou une chaîne pendant la saisie (« 18.50 » avec deux
 * décimales fixes, « 18. »...). Champ vide : `undefined`.
 */
export function numberInputValue(value: number | string): number | undefined {
  if (typeof value === 'number') return value;
  const parsed = Number(value);
  return value.trim() === '' || Number.isNaN(parsed) ? undefined : parsed;
}
