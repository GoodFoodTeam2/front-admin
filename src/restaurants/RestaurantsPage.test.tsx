import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { signIn } from '../test/auth';
import { mockFetch, MockResponse } from '../test/fetch';
import { renderRoute } from '../test/render';
import { MANAGED_RESTAURANTS } from '../test/reporting';
import {
  CITIES,
  CUISINE_TYPES,
  OWNER_ID,
  RESTAURANT_DETAIL,
} from '../test/restaurants';
import { filterRestaurants } from './filters';

const BASE = '/catalogue/v1/back-office/restaurants';

const RESTAURANTS = {
  ...MANAGED_RESTAURANTS,
  items: [
    ...MANAGED_RESTAURANTS.items,
    {
      id: 'r-3',
      slug: 'sakura-liege',
      name: 'Sakura Liège',
      city: 'Liège',
      isActive: false,
    },
  ],
  total: 3,
};

const CREATED = {
  ...RESTAURANT_DETAIL,
  id: 'r-new',
  name: 'Aloha Chartrons',
  ownerUserId: null,
};

function setup(overrides: Record<string, unknown> = {}) {
  signIn('Admin');
  return mockFetch({
    [`GET ${BASE}`]: RESTAURANTS,
    [`GET ${BASE}/r-1`]: RESTAURANT_DETAIL,
    'GET /catalogue/v1/cities': CITIES,
    'GET /catalogue/v1/cuisine-types': CUISINE_TYPES,
    ...overrides,
  });
}

const rows = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0].textContent);

async function openActions(name: string, item: string) {
  await userEvent.click(
    await screen.findByRole('button', { name: `Actions pour ${name}` }),
  );
  await userEvent.click(await screen.findByRole('menuitem', { name: item }));
}

/**
 * Champ par son libellé (une astérisque suit celui des champs requis). Les requêtes par
 * rôle, lentes sur un formulaire de cette taille, sont réservées aux boutons de la page.
 */
const field = (label: string) =>
  screen
    .getAllByLabelText(new RegExp(`^${label}`))
    .find((element) => element.tagName === 'INPUT')!;

/** Bouton par son texte. */
const button = (text: string) => screen.getByText(text).closest('button')!;

/**
 * Saisie directe de la valeur : le formulaire compte une trentaine de champs, une frappe
 * touche par touche ralentirait trop les tests sous mesure de couverture.
 */
function fill(element: HTMLElement, text: string) {
  fireEvent.change(element, { target: { value: text } });
}

/** Champ d'un Select Mantine (le libellé désigne aussi la liste). */
const selectInput = (label: RegExp | string) =>
  screen
    .getAllByLabelText(label)
    .find((element) => element.tagName === 'INPUT')!;

async function fillRequiredFields() {
  fill(field('Nom'), 'Aloha Chartrons');
  fill(field('Adresse'), '58 rue Notre-Dame');
  fill(field('Code postal'), '33000');
  fill(field('Coordonnées GPS'), '44.852, -0.5705');
  await userEvent.click(selectInput(/^Ville/));
  await userEvent.click(await screen.findByText('Bordeaux'));
}

describe('filterRestaurants', () => {
  it('filtre par nom, ville ou slug et par statut', () => {
    const filter = (search: string, activity: 'all' | 'active' | 'inactive') =>
      filterRestaurants(RESTAURANTS.items, { search, activity }).map(
        (item) => item.id,
      );
    expect(filter('', 'all')).toEqual(['r-1', 'r-2', 'r-3']);
    expect(filter('liege', 'all')).toEqual(['r-3']);
    expect(filter('gones', 'all')).toEqual(['r-2']);
    expect(filter('', 'active')).toEqual(['r-1', 'r-2']);
    expect(filter('', 'inactive')).toEqual(['r-3']);
  });
});

describe('page Restaurants', () => {
  it('est réservée à l’administrateur', async () => {
    signIn('Franchise');
    mockFetch({ [`GET ${BASE}`]: MANAGED_RESTAURANTS });
    renderRoute('/restaurants');

    expect(await screen.findByText('Accès refusé')).toBeInTheDocument();
    const nav = screen.getByRole('navigation', {
      name: 'Navigation principale',
    });
    expect(
      within(nav).queryByRole('link', { name: /Restaurants/ }),
    ).not.toBeInTheDocument();
  });

  it('liste le réseau, ses indicateurs et filtre par statut', async () => {
    setup();
    renderRoute('/restaurants');

    await screen.findByText('Sakura Liège');
    expect(rows()).toEqual([
      "Le Comptoir d'Oberkampfcomptoir",
      'Les Gones Gourmandsgones',
      'Sakura Liègesakura-liege',
    ]);
    const inactive = screen.getByRole('group', { name: 'Inactifs' });
    expect(inactive).toHaveTextContent('1');

    await userEvent.click(screen.getByRole('radio', { name: 'Inactifs' }));
    await waitFor(() => expect(rows()).toEqual(['Sakura Liègesakura-liege']));

    await userEvent.click(screen.getByRole('radio', { name: 'Tous' }));
    await userEvent.type(
      screen.getByLabelText('Rechercher un restaurant'),
      'zzz',
    );
    expect(
      await screen.findByText('Aucun restaurant ne correspond à la recherche.'),
    ).toBeInTheDocument();
  });

  it('affiche la fiche d’un restaurant avec ses horaires', async () => {
    setup();
    renderRoute('/restaurants');

    await userEvent.click(
      await screen.findByRole('button', { name: "Le Comptoir d'Oberkampf" }),
    );
    const drawer = await screen.findByRole('dialog', {
      name: 'Fiche du restaurant',
    });
    await within(drawer).findByText(/12 rue Oberkampf/);
    expect(within(drawer).getByText(/\+33 1 99 00 12 34/)).toBeInTheDocument();
    expect(within(drawer).getByText('2,50 €')).toBeInTheDocument();
    expect(within(drawer).getByText('11:30 – 14:30')).toBeInTheDocument();
    expect(within(drawer).getAllByText('Fermé')).toHaveLength(5);
    expect(within(drawer).getByText(OWNER_ID)).toBeInTheDocument();

    await userEvent.click(within(drawer).getByText('Modifier'));
    expect(
      await screen.findByDisplayValue("Le Comptoir d'Oberkampf"),
    ).toBeInTheDocument();
  });

  it('signale les champs requis à la création', async () => {
    const { calls } = setup();
    renderRoute('/restaurants');

    await userEvent.click(
      await screen.findByRole('button', { name: 'Nouveau restaurant' }),
    );
    await userEvent.click(
      await screen.findByRole('button', { name: 'Créer le restaurant' }),
    );

    expect(await screen.findByText('Nom requis')).toBeInTheDocument();
    expect(screen.getByText('Ville requise')).toBeInTheDocument();
    expect(screen.getByText('Coordonnées requises')).toBeInTheDocument();
    expect(calls.some((call) => call.method === 'POST')).toBe(false);
  });

  it('crée un restaurant et donne le rôle Franchisé à son propriétaire', async () => {
    const { calls } = setup({
      [`POST ${BASE}`]: new MockResponse(201, {
        ...CREATED,
        ownerUserId: OWNER_ID,
      }),
      [`PUT /auth/api/admin/users/${OWNER_ID}/role`]: {
        id: OWNER_ID,
        role: { name: 'Franchise' },
        restaurantId: 'r-new',
      },
    });
    renderRoute('/restaurants');
    await userEvent.click(
      await screen.findByRole('button', { name: 'Nouveau restaurant' }),
    );
    await screen.findByRole('dialog', { name: 'Nouveau restaurant' });

    await fillRequiredFields();
    fill(screen.getByLabelText('Téléphone'), '05 56 00 12 34');
    await userEvent.click(screen.getByLabelText('€€€'));
    await userEvent.click(button('Ajouter un créneau'));
    fireEvent.change(screen.getByLabelText('Fermeture du créneau 1'), {
      target: { value: '15:00' },
    });
    fill(screen.getByLabelText(/Compte du franchisé/), OWNER_ID);
    expect(screen.getByLabelText(/rôle Franchisé/)).toBeChecked();
    await userEvent.click(button('Créer le restaurant'));

    expect(
      await screen.findByText('Rôle Franchisé attribué au propriétaire.'),
    ).toBeInTheDocument();
    const post = calls.find((call) => call.method === 'POST');
    expect(post?.body).toMatchObject({
      name: 'Aloha Chartrons',
      cityId: 'c-bordeaux',
      latitude: 44.852,
      longitude: -0.5705,
      phone: '+33556001234',
      priceRange: 3,
      deliveryFeeCents: 299,
      minimumOrderCents: 1500,
      isActive: true,
      ownerUserId: OWNER_ID,
      openingHours: [{ dayOfWeek: 1, opensAt: '11:30', closesAt: '15:00' }],
    });
    const put = calls.find((call) => call.method === 'PUT');
    expect(put?.body).toEqual({
      role: { name: 'Franchise' },
      restaurantId: 'r-new',
    });
  });

  it('crée le restaurant même si le rôle ne peut être attribué', async () => {
    setup({
      [`POST ${BASE}`]: new MockResponse(201, CREATED),
      [`PUT /auth/api/admin/users/${OWNER_ID}/role`]: new MockResponse(404, {
        title: 'Utilisateur introuvable',
        detail: 'L’utilisateur demandé n’existe pas.',
      }),
    });
    renderRoute('/restaurants');
    await userEvent.click(
      await screen.findByRole('button', { name: 'Nouveau restaurant' }),
    );
    await screen.findByRole('dialog', { name: 'Nouveau restaurant' });
    await fillRequiredFields();
    fill(screen.getByLabelText(/Compte du franchisé/), OWNER_ID);
    await userEvent.click(button('Créer le restaurant'));

    expect(
      await screen.findByText('Restaurant « Aloha Chartrons » créé.'),
    ).toBeInTheDocument();
    expect(
      await screen.findByText('Rôle du propriétaire non attribué'),
    ).toBeInTheDocument();
  });

  it('garde le formulaire ouvert si le Catalogue refuse la création', async () => {
    setup({
      [`POST ${BASE}`]: new MockResponse(409, {
        message: 'Slug déjà utilisé : aloha-chartrons',
      }),
    });
    renderRoute('/restaurants');
    await userEvent.click(
      await screen.findByRole('button', { name: 'Nouveau restaurant' }),
    );
    await screen.findByRole('dialog', { name: 'Nouveau restaurant' });
    await fillRequiredFields();
    await userEvent.click(button('Créer le restaurant'));

    expect(
      await screen.findByText('Slug déjà utilisé : aloha-chartrons'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('dialog', { name: 'Nouveau restaurant' }),
    ).toBeInTheDocument();
  });

  it('modifie un restaurant depuis sa fiche pré-remplie', async () => {
    const { calls } = setup({
      [`PATCH ${BASE}/r-1`]: RESTAURANT_DETAIL,
    });
    renderRoute('/restaurants');
    await openActions("Le Comptoir d'Oberkampf", 'Modifier');

    const name = await screen.findByDisplayValue("Le Comptoir d'Oberkampf");
    expect(screen.getByDisplayValue('48.8649, 2.3757')).toBeInTheDocument();
    expect(screen.getByLabelText('Ouverture du créneau 1')).toHaveValue(
      '11:30',
    );
    // Propriétaire inchangé : pas de nouvelle attribution de rôle.
    expect(
      screen.queryByRole('switch', { name: /rôle Franchisé/ }),
    ).not.toBeInTheDocument();

    fill(name, 'Comptoir Oberkampf');
    await userEvent.click(screen.getByLabelText('Retirer le créneau 2'));
    await userEvent.click(screen.getByLabelText(/^Restaurant actif/));
    await userEvent.click(button('Enregistrer'));

    expect(await screen.findByText('Restaurant modifié.')).toBeInTheDocument();
    const patch = calls.find((call) => call.method === 'PATCH');
    expect(patch?.body).toMatchObject({
      name: 'Comptoir Oberkampf',
      isActive: false,
      ownerUserId: OWNER_ID,
      cuisineTypeIds: ['ct-bistrot'],
      openingHours: [{ dayOfWeek: 1, opensAt: '11:30', closesAt: '14:30' }],
    });
    expect(calls.some((call) => call.method === 'PUT')).toBe(false);
  });

  it('désactive un restaurant sans le supprimer', async () => {
    const { calls } = setup({
      [`PATCH ${BASE}/r-1`]: { ...RESTAURANT_DETAIL, isActive: false },
    });
    renderRoute('/restaurants');
    await openActions("Le Comptoir d'Oberkampf", 'Désactiver');

    expect(
      await screen.findByText(/il n’apparaît plus aux clients/),
    ).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({
      isActive: false,
    });
  });

  it('supprime un restaurant après avoir recopié son nom', async () => {
    const { calls } = setup({
      [`DELETE ${BASE}/r-3`]: new MockResponse(204),
    });
    renderRoute('/restaurants');
    await openActions('Sakura Liège', 'Supprimer');

    const dialog = await screen.findByRole('dialog', {
      name: 'Supprimer le restaurant',
    });
    const confirm = within(dialog).getByRole('button', { name: 'Supprimer' });
    expect(confirm).toBeDisabled();
    expect(
      within(dialog).queryByRole('button', { name: 'Désactiver plutôt' }),
    ).not.toBeInTheDocument();

    await userEvent.type(
      within(dialog).getByLabelText(/Recopiez/),
      'Sakura Liège',
    );
    await userEvent.click(confirm);

    expect(
      await screen.findByText('Restaurant « Sakura Liège » supprimé.'),
    ).toBeInTheDocument();
    expect(calls.some((call) => call.method === 'DELETE')).toBe(true);
  });

  it('propose de désactiver plutôt que de supprimer', async () => {
    const { calls } = setup({
      [`PATCH ${BASE}/r-1`]: { ...RESTAURANT_DETAIL, isActive: false },
    });
    renderRoute('/restaurants');
    await openActions("Le Comptoir d'Oberkampf", 'Supprimer');

    await userEvent.click(
      await screen.findByRole('button', { name: 'Désactiver plutôt' }),
    );
    await waitFor(() =>
      expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({
        isActive: false,
      }),
    );
    expect(calls.some((call) => call.method === 'DELETE')).toBe(false);
  });

  it('ouvre la carte d’un restaurant choisi', async () => {
    setup();
    const { router } = renderRoute('/restaurants');
    await openActions('Les Gones Gourmands', 'Gérer sa carte');

    await waitFor(() => expect(router.state.location.pathname).toBe('/menu'));
    await waitFor(() =>
      expect(selectInput('Restaurant')).toHaveValue(
        'Les Gones Gourmands — Lyon',
      ),
    );
  });
});
