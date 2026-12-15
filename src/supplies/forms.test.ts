import {
  formatPhone,
  ingredientFormValues,
  ingredientSchema,
  normalizePhone,
  supplierFormValues,
  supplierSchema,
  toSupplierInput,
} from './forms';

describe('téléphone', () => {
  it.each([
    ['01 99 00 12 34', '+33199001234'],
    ['06.12.34.56.78', '+33612345678'],
    ['0033 6 12 34 56 78', '+33612345678'],
    ['+32 (2) 123-45-67', '+3221234567'],
  ])('normalise %s', (input, expected) => {
    expect(normalizePhone(input)).toBe(expected);
  });

  it('formate un numéro français et laisse les autres tels quels', () => {
    expect(formatPhone('+33199001234')).toBe('+33 1 99 00 12 34');
    expect(formatPhone('+3221234567')).toBe('+3221234567');
  });
});

describe('fournisseur', () => {
  it('nettoie la saisie et convertit les champs vides en null', () => {
    const values = {
      ...supplierFormValues(),
      name: ' Primeurs Martin ',
      phone: '01 99 00 12 34',
    };
    expect(toSupplierInput(supplierSchema.parse(values))).toEqual({
      name: 'Primeurs Martin',
      contactName: null,
      email: null,
      phone: '+33199001234',
      notes: null,
    });
  });

  it('reprend un fournisseur existant', () => {
    expect(
      supplierFormValues({
        id: 's1',
        name: 'Martin',
        contactName: null,
        email: 'contact@martin.fr',
        phone: null,
        notes: null,
      }),
    ).toEqual({
      name: 'Martin',
      contactName: '',
      email: 'contact@martin.fr',
      phone: '',
      notes: '',
    });
  });

  it.each([
    [{ name: '' }, 'Nom requis'],
    [{ email: 'pas-un-email' }, 'Adresse e-mail invalide'],
    [
      { phone: '12' },
      'Numéro invalide (ex. 01 99 00 12 34 ou +33 1 99 00 12 34)',
    ],
  ])('refuse %o', (patch, message) => {
    const result = supplierSchema.safeParse({
      ...supplierFormValues(),
      name: 'Martin',
      ...patch,
    });
    expect(result.error?.issues.map((issue) => issue.message)).toContain(
      message,
    );
  });
});

describe('ingrédient', () => {
  it('part d’un stock vide', () => {
    expect(ingredientFormValues()).toEqual({ name: '', stockQuantity: 0 });
    expect(
      ingredientFormValues({
        id: 'i1',
        name: 'Tomates',
        stockQuantity: 12,
        stockStatus: 'ok',
      }),
    ).toEqual({ name: 'Tomates', stockQuantity: 12 });
  });

  it.each([
    [-1, 'La quantité ne peut pas être négative'],
    [1.5, 'Nombre entier de pièces'],
    [2_000_000, 'Un million de pièces au plus'],
  ])('refuse un stock de %s', (stockQuantity, message) => {
    const result = ingredientSchema.safeParse({
      name: 'Tomates',
      stockQuantity,
    });
    expect(result.error?.issues[0].message).toBe(message);
  });
});
