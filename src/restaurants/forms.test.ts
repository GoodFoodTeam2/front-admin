import { describe, expect, it } from 'vitest';
import { OWNER_ID, RESTAURANT_DETAIL } from '../test/restaurants';
import {
  dayLabel,
  formatPriceRange,
  parseCoordinates,
  restaurantFormValues,
  restaurantSchema,
  shouldAssignOwner,
  toRestaurantInput,
  type RestaurantForm,
} from './forms';

function validForm(overrides: Partial<RestaurantForm> = {}): RestaurantForm {
  return {
    ...restaurantFormValues(),
    name: 'Aloha Chartrons',
    cityId: 'c-bordeaux',
    addressLine1: '58 rue Notre-Dame',
    postalCode: '33000',
    coordinates: '44.852, -0.5705',
    ...overrides,
  };
}

describe('parseCoordinates', () => {
  it.each([
    ['44.8378, -0.5792', 44.8378, -0.5792],
    ['44,8378 ; -0,5792', 44.8378, -0.5792],
    ['44,8378,-0,5792', 44.8378, -0.5792],
    ['50.8503 4.3517', 50.8503, 4.3517],
    ['50,8503 \t 4,3517', 50.8503, 4.3517],
    ['48.86491234567, 2.3757', 48.864912, 2.3757],
  ])('lit « %s »', (input, latitude, longitude) => {
    expect(parseCoordinates(input)).toEqual({ latitude, longitude });
  });

  it.each(['', 'Bordeaux', '44.8', '95, 2', '45, 200'])(
    'refuse « %s »',
    (input) => {
      expect(parseCoordinates(input)).toBeNull();
    },
  );

  it('refuse une coordonnée invalide après un long séparateur', () => {
    expect(parseCoordinates(`44${' '.repeat(10_000)}invalide`)).toBeNull();
  });
});

describe('libellés', () => {
  it('affiche la gamme de prix et le jour', () => {
    expect(formatPriceRange(1)).toBe('€');
    expect(formatPriceRange(3)).toBe('€€€');
    expect(formatPriceRange(9)).toBe('€€€');
    expect(dayLabel(7)).toBe('Dimanche');
    expect(dayLabel(9)).toBe('—');
  });
});

describe('restaurantFormValues', () => {
  it('propose des valeurs par défaut pour une création', () => {
    const values = restaurantFormValues();
    expect(values).toMatchObject({
      name: '',
      priceRange: '2',
      deliveryFee: 2.99,
      minimumOrder: 15,
      preparationMinutes: 20,
      isActive: true,
      openingHours: [],
    });
  });

  it('reprend une fiche existante (euros, horaires triés en HH:MM)', () => {
    const values = restaurantFormValues(RESTAURANT_DETAIL);
    expect(values).toMatchObject({
      cityId: 'c-paris',
      coordinates: '48.8649, 2.3757',
      deliveryFee: 2.5,
      minimumOrder: 12,
      priceRange: '2',
      cuisineTypeIds: ['ct-bistrot'],
      ownerUserId: OWNER_ID,
      openingHours: [
        { dayOfWeek: 1, opensAt: '11:30', closesAt: '14:30' },
        { dayOfWeek: 2, opensAt: '18:30', closesAt: '22:30' },
      ],
    });
  });
});

describe('restaurantSchema', () => {
  it('convertit le formulaire au format du Catalogue', () => {
    const values = restaurantSchema.parse(
      validForm({
        phone: '05 56 00 12 34',
        deliveryFee: 3.5,
        openingHours: [
          { dayOfWeek: 3, opensAt: '18:00', closesAt: '22:00' },
          { dayOfWeek: 1, opensAt: '11:30', closesAt: '14:30' },
        ],
      }),
    );
    expect(toRestaurantInput(values)).toMatchObject({
      name: 'Aloha Chartrons',
      latitude: 44.852,
      longitude: -0.5705,
      phone: '+33556001234',
      email: null,
      addressLine2: null,
      priceRange: 2,
      deliveryFeeCents: 350,
      minimumOrderCents: 1500,
      ownerUserId: null,
      openingHours: [
        { dayOfWeek: 1, opensAt: '11:30', closesAt: '14:30' },
        { dayOfWeek: 3, opensAt: '18:00', closesAt: '22:00' },
      ],
    });
  });

  it('signale les champs requis', () => {
    const result = restaurantSchema.safeParse(restaurantFormValues());
    const fields = result.error?.issues.map((issue) => issue.path[0]);
    expect(fields).toEqual(
      expect.arrayContaining([
        'name',
        'cityId',
        'addressLine1',
        'postalCode',
        'coordinates',
      ]),
    );
  });

  it('refuse des coordonnées, un e-mail, une image ou un propriétaire invalides', () => {
    const result = restaurantSchema.safeParse(
      validForm({
        coordinates: 'Bordeaux',
        email: 'pas-un-mail',
        logoUrl: 'logo.png',
        phone: '12',
        ownerUserId: 'franchise@goodfood.local',
      }),
    );
    const messages = Object.fromEntries(
      result.error!.issues.map((issue) => [issue.path[0], issue.message]),
    );
    expect(messages).toMatchObject({
      coordinates: expect.stringContaining('latitude, longitude'),
      email: 'Adresse e-mail invalide',
      logoUrl: expect.stringContaining('Adresse web invalide'),
      phone: expect.stringContaining('Numéro invalide'),
      ownerUserId: expect.stringContaining('UUID'),
    });
  });

  it('refuse un créneau qui finit avant de commencer', () => {
    const result = restaurantSchema.safeParse(
      validForm({
        openingHours: [{ dayOfWeek: 1, opensAt: '14:00', closesAt: '11:00' }],
      }),
    );
    expect(result.error?.issues[0]).toMatchObject({
      path: ['openingHours', 0, 'closesAt'],
      message: 'La fermeture doit suivre l’ouverture',
    });
  });

  it('refuse deux créneaux qui se chevauchent le même jour', () => {
    const result = restaurantSchema.safeParse(
      validForm({
        openingHours: [
          { dayOfWeek: 1, opensAt: '11:00', closesAt: '15:00' },
          { dayOfWeek: 2, opensAt: '14:00', closesAt: '22:00' },
          { dayOfWeek: 1, opensAt: '14:30', closesAt: '22:00' },
        ],
      }),
    );
    expect(result.error?.issues[0]).toMatchObject({
      path: ['openingHours', 2, 'opensAt'],
      message: 'Ce créneau en chevauche un autre le même jour',
    });
  });
});

describe('shouldAssignOwner', () => {
  const parse = (overrides: Partial<RestaurantForm>) =>
    restaurantSchema.parse(validForm(overrides));

  it('attribue le rôle à un nouveau propriétaire', () => {
    expect(shouldAssignOwner(parse({ ownerUserId: OWNER_ID }))).toBe(true);
  });

  it('ne fait rien sans propriétaire, sans changement ou si décoché', () => {
    expect(shouldAssignOwner(parse({}))).toBe(false);
    expect(
      shouldAssignOwner(parse({ ownerUserId: OWNER_ID }), RESTAURANT_DETAIL),
    ).toBe(false);
    expect(
      shouldAssignOwner(
        parse({ ownerUserId: OWNER_ID, assignOwnerRole: false }),
      ),
    ).toBe(false);
  });
});
