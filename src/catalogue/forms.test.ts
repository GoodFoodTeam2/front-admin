import {
  ingredientsChanged,
  categoryFormValues,
  categorySchema,
  describeSelection,
  numberInputValue,
  optionFormValues,
  optionSchema,
  productFormValues,
  productSchema,
  toCategoryInput,
  toOptionInput,
  toProductInput,
} from './forms';
import type { ProductDetail, ProductOption } from './api';

const product: ProductDetail = {
  id: 'p1',
  name: 'Burger maison',
  description: null,
  priceCents: 1450,
  imageUrl: null,
  isVegetarian: false,
  isAvailable: true,
  category: { id: 'c1', name: 'Plats' },
  allergens: [{ code: 'gluten', name: 'Gluten' }],
  hasOptions: true,
  options: [],
};

const option: ProductOption = {
  id: 'o1',
  label: 'Cuisson',
  description: null,
  minSelections: 1,
  maxSelections: 1,
  choices: [
    { id: 'ch1', label: 'Saignant', priceDeltaCents: 0, isAvailable: true },
    { id: 'ch2', label: 'Bien cuit', priceDeltaCents: 150, isAvailable: false },
  ],
};

describe('catégorie', () => {
  it('prépare les valeurs par défaut et convertit les champs vides en null', () => {
    expect(categoryFormValues()).toEqual({
      name: '',
      description: '',
      isActive: true,
    });
    const parsed = categorySchema.parse({
      name: '  Desserts ',
      description: ' ',
      isActive: false,
    });
    expect(toCategoryInput(parsed)).toEqual({
      name: 'Desserts',
      description: null,
      isActive: false,
    });
  });

  it('exige un nom', () => {
    const result = categorySchema.safeParse(categoryFormValues());
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe('Nom requis');
  });

  it('reprend une catégorie existante', () => {
    expect(
      categoryFormValues({
        id: 'c1',
        name: 'Plats',
        description: 'Chauds',
        isActive: false,
      }),
    ).toEqual({ name: 'Plats', description: 'Chauds', isActive: false });
  });
});

describe('produit', () => {
  it('affiche le prix en euros et l’enregistre en centimes', () => {
    const values = productFormValues(product, '', ['i1']);
    expect(values).toMatchObject({
      price: 14.5,
      categoryId: 'c1',
      allergens: ['gluten'],
      ingredientIds: ['i1'],
    });
    const input = toProductInput(
      productSchema.parse({ ...values, price: 12.9 }),
    );
    expect(input).toMatchObject({
      priceCents: 1290,
      description: null,
      imageUrl: null,
      allergens: ['gluten'],
    });
  });

  it('écarte les allergènes inconnus', () => {
    const values = {
      ...productFormValues(product, '', ['i1']),
      allergens: ['gluten', 'inconnu'],
    };
    expect(toProductInput(productSchema.parse(values)).allergens).toEqual([
      'gluten',
    ]);
  });

  it('exige au moins un ingrédient', () => {
    const result = productSchema.safeParse(productFormValues(product));
    expect(result.error?.issues).toEqual([
      expect.objectContaining({
        path: ['ingredientIds'],
        message: expect.stringContaining('au moins un ingrédient'),
      }),
    ]);
  });

  it('détecte un changement de composition, quel que soit l’ordre', () => {
    expect(ingredientsChanged(['i1', 'i2'], ['i2', 'i1'])).toBe(false);
    expect(ingredientsChanged(['i1'], ['i1', 'i2'])).toBe(true);
    expect(ingredientsChanged(['i1', 'i3'], ['i1', 'i2'])).toBe(true);
    expect(ingredientsChanged(['i1'], [])).toBe(true);
  });

  it('part de la catégorie proposée pour un nouveau produit', () => {
    expect(productFormValues(undefined, 'c2')).toMatchObject({
      name: '',
      categoryId: 'c2',
      isAvailable: true,
    });
  });

  it.each([
    [{ price: 0 }, 'Le prix doit être positif'],
    [{ price: -1 }, 'Le montant ne peut pas être négatif'],
    [{ price: 1.234 }, 'Deux décimales au plus'],
    [{ imageUrl: 'pas-une-url' }, 'Adresse web invalide'],
    [{ categoryId: '' }, 'Catégorie requise'],
  ])('refuse %o', (patch, message) => {
    const result = productSchema.safeParse({
      ...productFormValues(product),
      ...patch,
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.message)).toContain(
      message,
    );
  });
});

describe('option', () => {
  it('convertit les suppléments et conserve les identifiants des choix', () => {
    const values = optionFormValues(option);
    expect(values.choices[1].priceDelta).toBe(1.5);
    const input = toOptionInput(
      optionSchema.parse({
        ...values,
        choices: [
          ...values.choices,
          { label: 'À point', priceDelta: 0.5, isAvailable: true },
        ],
      }),
    );
    expect(input.choices).toEqual([
      { id: 'ch1', label: 'Saignant', priceDeltaCents: 0, isAvailable: true },
      {
        id: 'ch2',
        label: 'Bien cuit',
        priceDeltaCents: 150,
        isAvailable: false,
      },
      { label: 'À point', priceDeltaCents: 50, isAvailable: true },
    ]);
  });

  it('propose un premier choix vide pour une nouvelle option', () => {
    expect(optionFormValues().choices).toHaveLength(1);
  });

  it('vérifie les bornes de sélection', () => {
    const values = optionFormValues(option);
    const tooFew = optionSchema.safeParse({
      ...values,
      minSelections: 2,
      maxSelections: 1,
    });
    expect(tooFew.error?.issues[0].message).toBe(
      'Le maximum doit être supérieur ou égal au minimum',
    );
    const tooMany = optionSchema.safeParse({ ...values, maxSelections: 3 });
    expect(tooMany.error?.issues[0].message).toBe(
      'Le maximum ne peut pas dépasser le nombre de choix',
    );
    const empty = optionSchema.safeParse({ ...values, choices: [] });
    expect(empty.success).toBe(false);
  });

  it.each([
    [{ minSelections: 1, maxSelections: 1 }, 'Obligatoire · 1 choix'],
    [{ minSelections: 0, maxSelections: 3 }, 'Facultatif · jusqu’à 3 choix'],
    [{ minSelections: 1, maxSelections: 2 }, 'Obligatoire · 1 à 2 choix'],
  ])('résume la sélection %o', (selection, label) => {
    expect(describeSelection(selection)).toBe(label);
  });
});

describe('numberInputValue', () => {
  it.each([
    [12.5, 12.5],
    ['18.50', 18.5],
    ['18.', 18],
    ['', undefined],
    ['-', undefined],
  ])('convertit %o', (input, expected) => {
    expect(numberInputValue(input)).toBe(expected);
  });
});
