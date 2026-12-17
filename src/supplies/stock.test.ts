import { ApiError } from '../api/errors';
import {
  importLineErrors,
  sortByUrgency,
  stockAlertMessage,
  stockSummary,
} from './stock';

const ITEMS = [
  { name: 'Tomates', stockQuantity: 40, stockStatus: 'ok' as const },
  { name: 'Burrata', stockQuantity: 3, stockStatus: 'low' as const },
  { name: 'Basilic', stockQuantity: 0, stockStatus: 'out_of_stock' as const },
  { name: 'Ail', stockQuantity: 3, stockStatus: 'low' as const },
];

describe('stocks', () => {
  it('classe par urgence, puis quantité, puis nom', () => {
    expect(sortByUrgency(ITEMS).map((item) => item.name)).toEqual([
      'Basilic',
      'Ail',
      'Burrata',
      'Tomates',
    ]);
  });

  it('compte les ruptures et les stocks bas', () => {
    expect(stockSummary(ITEMS)).toEqual({
      total: 4,
      outOfStock: 1,
      low: 2,
      toRestock: 3,
    });
  });

  it.each([
    [{ outOfStock: 0, low: 0 }, null],
    [{ outOfStock: 1, low: 0 }, '1 rupture'],
    [{ outOfStock: 0, low: 1 }, '1 stock bas'],
    [{ outOfStock: 2, low: 3 }, '2 ruptures et 3 stocks bas'],
  ])('résume l’alerte %o', (summary, message) => {
    expect(stockAlertMessage(summary)).toBe(message);
  });
});

describe('importLineErrors', () => {
  const refused = (body: unknown, status = 400) =>
    new ApiError('Import refusé', { status, body });

  it('lit les erreurs par ligne', () => {
    const errors = [{ line: 3, errors: ['email must be an email'] }];
    expect(
      importLineErrors(refused({ errors: [...errors, { foo: 1 }] })),
    ).toEqual(errors);
  });

  it('ignore les autres erreurs', () => {
    expect(importLineErrors(new Error('x'))).toEqual([]);
    expect(importLineErrors(refused({ errors: 'x' }))).toEqual([]);
    expect(importLineErrors(refused({ errors: [] }, 413))).toEqual([]);
  });
});
