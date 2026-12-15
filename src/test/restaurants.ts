import type { RestaurantDetail } from '../restaurants/api';

export const OWNER_ID = '01a181e3-dd30-7db8-8a61-f34334033999';

export const RESTAURANT_DETAIL: RestaurantDetail = {
  id: 'r-1',
  slug: 'comptoir',
  name: "Le Comptoir d'Oberkampf",
  description: 'Bistrot de quartier',
  phone: '+33199001234',
  email: 'comptoir@goodfood.example',
  address: {
    line1: '12 rue Oberkampf',
    line2: null,
    postalCode: '75011',
    city: 'Paris',
    countryIsoCode: 'FR',
    country: 'France',
    latitude: 48.8649,
    longitude: 2.3757,
  },
  timezone: 'Europe/Paris',
  currencyCode: 'EUR',
  logoUrl: null,
  coverImageUrl: null,
  priceRange: 2,
  deliveryFeeCents: 250,
  minimumOrderCents: 1200,
  preparationMinutes: 25,
  cuisineTypes: [{ slug: 'bistrot', name: 'Bistrot' }],
  openingHours: [
    { dayOfWeek: 2, opensAt: '18:30', closesAt: '22:30' },
    { dayOfWeek: 1, opensAt: '11:30:00', closesAt: '14:30:00' },
  ],
  cityId: 'c-paris',
  ownerUserId: OWNER_ID,
  isActive: true,
  cuisineTypeIds: ['ct-bistrot'],
};

export const CITIES = [
  {
    id: 'c-bordeaux',
    name: 'Bordeaux',
    timezone: 'Europe/Paris',
    country: { isoCode: 'FR', name: 'France', currencyCode: 'EUR' },
  },
  {
    id: 'c-bruxelles',
    name: 'Bruxelles',
    timezone: 'Europe/Brussels',
    country: { isoCode: 'BE', name: 'Belgique', currencyCode: 'EUR' },
  },
  {
    id: 'c-paris',
    name: 'Paris',
    timezone: 'Europe/Paris',
    country: { isoCode: 'FR', name: 'France', currencyCode: 'EUR' },
  },
];

export const CUISINE_TYPES = [
  { id: 'ct-bistrot', slug: 'bistrot', name: 'Bistrot' },
  { id: 'ct-poke', slug: 'poke', name: 'Poké' },
];
