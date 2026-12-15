import type { AllergenCode } from './api';

/** Les 14 allergènes à déclarer (règlement INCO), libellés français. */
export const ALLERGENS: Record<AllergenCode, string> = {
  gluten: 'Gluten',
  crustaceans: 'Crustacés',
  eggs: 'Œufs',
  fish: 'Poissons',
  peanuts: 'Arachides',
  soybeans: 'Soja',
  milk: 'Lait',
  nuts: 'Fruits à coque',
  celery: 'Céleri',
  mustard: 'Moutarde',
  sesame: 'Sésame',
  sulphites: 'Sulfites',
  lupin: 'Lupin',
  molluscs: 'Mollusques',
};

export const ALLERGEN_OPTIONS = Object.entries(ALLERGENS).map(
  ([value, label]) => ({
    value,
    label,
  }),
);

export function isAllergenCode(value: string): value is AllergenCode {
  return value in ALLERGENS;
}
