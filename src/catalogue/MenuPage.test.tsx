import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FRANCHISE_RESTAURANT_ID, signIn } from '../test/auth';
import { mockFetch, MockResponse } from '../test/fetch';
import { renderRoute } from '../test/render';
import { MANAGED_RESTAURANTS } from '../test/reporting';
import type {
  Category,
  ProductDetail,
  ProductIngredient,
  ProductSummary,
} from './api';
import { filterProducts } from './filters';

const BASE = `/catalogue/v1/back-office/restaurants/${FRANCHISE_RESTAURANT_ID}`;

const CATEGORIES: Category[] = [
  { id: 'c1', name: 'Entrées', description: 'Pour commencer', isActive: true },
  { id: 'c2', name: 'Plats', description: null, isActive: true },
  { id: 'c3', name: 'Desserts', description: null, isActive: false },
];

const PRODUCTS: ProductSummary[] = [
  {
    id: 'p1',
    name: 'Poireaux vinaigrette',
    description: 'Œuf mimosa',
    priceCents: 750,
    imageUrl: null,
    isVegetarian: true,
    isAvailable: true,
    category: { id: 'c1', name: 'Entrées' },
    allergens: [
      { code: 'eggs', name: 'Eggs' },
      { code: 'mustard', name: 'Mustard' },
    ],
    hasOptions: false,
  },
  {
    id: 'p2',
    name: 'Entrecôte frites',
    description: null,
    priceCents: 2290,
    imageUrl: null,
    isVegetarian: false,
    isAvailable: false,
    category: { id: 'c2', name: 'Plats' },
    allergens: [],
    hasOptions: true,
  },
];

const DETAIL: ProductDetail = {
  ...PRODUCTS[1],
  options: [
    {
      id: 'o1',
      label: 'Cuisson',
      description: null,
      minSelections: 1,
      maxSelections: 1,
      choices: [
        { id: 'ch1', label: 'Saignant', priceDeltaCents: 0, isAvailable: true },
        {
          id: 'ch2',
          label: 'Bien cuit',
          priceDeltaCents: 150,
          isAvailable: true,
        },
      ],
    },
  ],
};

const HALLES = { id: 's1', name: 'Halles de Rungis' };
const PATISSERIE = { id: 's2', name: 'Pâtisserie Oberkampf' };

const ingredient = (
  id: string,
  name: string,
  stockQuantity: number,
  supplier: { id: string; name: string },
): ProductIngredient => ({
  id,
  name,
  stockQuantity,
  stockStatus:
    stockQuantity === 0 ? 'out_of_stock' : stockQuantity < 5 ? 'low' : 'ok',
  supplier,
});

const INGREDIENTS = [
  ingredient('i1', 'Œufs fermiers', 36, HALLES),
  ingredient('i2', 'Cabillaud', 0, HALLES),
  ingredient('i3', 'Poireaux', 4, HALLES),
  ingredient('i4', 'Chocolat noir', 20, PATISSERIE),
];

function setup(overrides: Record<string, unknown> = {}) {
  signIn('Franchise');
  return mockFetch({
    'GET /catalogue/v1/back-office/restaurants': MANAGED_RESTAURANTS,
    [`GET ${BASE}/categories`]: CATEGORIES,
    [`GET ${BASE}/products`]: PRODUCTS,
    [`GET ${BASE}/products/p2`]: DETAIL,
    [`GET ${BASE}/ingredients`]: INGREDIENTS,
    [`GET ${BASE}/products/p1/ingredients`]: [INGREDIENTS[0], INGREDIENTS[2]],
    [`GET ${BASE}/products/p2/ingredients`]: [],
    ...overrides,
  });
}

const plain = (value: string | null) =>
  (value ?? '').replace(/\u202f|\u00a0/g, ' ');

/** Champ d'un MultiSelect Mantine (le libellé désigne aussi la liste). */
const ingredientsInput = (container: HTMLElement) =>
  within(container)
    .getAllByLabelText(/^Ingrédients/)
    .find((element) => element.tagName === 'INPUT')!;

async function pickIngredient(container: HTMLElement, name: string) {
  // La liste ne s'ouvre qu'une fois les ingrédients du restaurant chargés.
  await waitFor(() =>
    expect(ingredientsInput(container)).not.toHaveAttribute(
      'placeholder',
      'Chargement...',
    ),
  );
  await userEvent.click(ingredientsInput(container));
  // La liste est rendue hors du tiroir modal (d'où `hidden`), et chaque option affiche
  // l'état du stock après le nom de l'ingrédient.
  await userEvent.click(
    await screen.findByRole('option', {
      name: new RegExp(`^${name}`),
      hidden: true,
    }),
  );
}

async function openMenu() {
  renderRoute('/menu');
  return screen.findByText('Poireaux vinaigrette');
}

function section(name: string) {
  return screen
    .getByRole('heading', { name })
    .closest<HTMLElement>('.mantine-Card-root')!;
}

describe('filterProducts', () => {
  it('filtre par texte sans tenir compte des accents ni de la casse', () => {
    expect(
      filterProducts(PRODUCTS, 'ENTRECOTE', 'all').map((p) => p.id),
    ).toEqual(['p2']);
    expect(filterProducts(PRODUCTS, 'mimosa', 'all').map((p) => p.id)).toEqual([
      'p1',
    ]);
  });

  it('filtre par disponibilité', () => {
    expect(filterProducts(PRODUCTS, '', 'available').map((p) => p.id)).toEqual([
      'p1',
    ]);
    expect(
      filterProducts(PRODUCTS, '', 'unavailable').map((p) => p.id),
    ).toEqual(['p2']);
  });
});

describe('page Menu & Produits', () => {
  it('présente la carte par catégorie avec ses indicateurs', async () => {
    setup();
    await openMenu();

    expect(
      screen.getByRole('heading', { name: 'Menu & Produits' }),
    ).toBeInTheDocument();
    expect(
      plain(screen.getByRole('group', { name: 'Produits' }).textContent),
    ).toContain('2');
    expect(
      plain(screen.getByRole('group', { name: 'Indisponibles' }).textContent),
    ).toContain('1');
    expect(plain(section('Entrées').textContent)).toContain('7,50 €');
    expect(
      within(section('Entrées')).getByText('Végétarien'),
    ).toBeInTheDocument();
    expect(
      within(section('Entrées')).getByText('2 allergènes'),
    ).toBeInTheDocument();
    expect(within(section('Plats')).getByText('Options')).toBeInTheDocument();
    expect(
      within(section('Desserts')).getByText('Masquée'),
    ).toBeInTheDocument();
    expect(
      within(section('Desserts')).getByText(
        'Aucun produit dans cette catégorie.',
      ),
    ).toBeInTheDocument();
  });

  it('filtre les produits affichés', async () => {
    setup();
    await openMenu();

    await userEvent.type(
      screen.getByLabelText('Rechercher un produit'),
      'entrecote',
    );
    await waitFor(() =>
      expect(
        screen.queryByText('Poireaux vinaigrette'),
      ).not.toBeInTheDocument(),
    );
    expect(screen.getByText('Entrecôte frites')).toBeInTheDocument();

    await userEvent.clear(screen.getByLabelText('Rechercher un produit'));
    await userEvent.click(screen.getByRole('radio', { name: 'Disponibles' }));
    await waitFor(() =>
      expect(screen.queryByText('Entrecôte frites')).not.toBeInTheDocument(),
    );

    await userEvent.type(screen.getByLabelText('Rechercher un produit'), 'zzz');
    expect(
      await screen.findByText('Aucun produit ne correspond à la recherche.'),
    ).toBeInTheDocument();
  });

  it('retire un produit de la vente', async () => {
    const { calls } = setup({
      [`PATCH ${BASE}/products/p1`]: { ...PRODUCTS[0], isAvailable: false },
    });
    await openMenu();

    await userEvent.click(
      screen.getByLabelText('Poireaux vinaigrette disponible'),
    );

    await waitFor(() =>
      expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({
        isAvailable: false,
      }),
    );
    expect(
      await screen.findByText('« Poireaux vinaigrette » retiré de la vente.'),
    ).toBeInTheDocument();
  });

  it('crée une catégorie', async () => {
    const { calls } = setup({
      [`POST ${BASE}/categories`]: { id: 'c4', name: 'Boissons' },
    });
    await openMenu();

    await userEvent.click(
      screen.getByRole('button', { name: 'Nouvelle catégorie' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Nouvelle catégorie',
    });
    await userEvent.type(within(dialog).getByLabelText(/Nom/), 'Boissons');
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Enregistrer' }),
    );

    await waitFor(() =>
      expect(calls.find((call) => call.method === 'POST')?.body).toEqual({
        name: 'Boissons',
        description: null,
        isActive: true,
      }),
    );
  });

  it('ajoute un produit composé de ses ingrédients, prix en centimes', async () => {
    const { calls } = setup({
      [`POST ${BASE}/products`]: DETAIL,
      [`PUT ${BASE}/products/p2/ingredients`]: [INGREDIENTS[0]],
    });
    await openMenu();

    await userEvent.click(
      within(section('Plats')).getByRole('button', { name: 'Produit' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Nouveau produit',
    });
    await userEvent.type(
      within(dialog).getByLabelText(/^Nom/),
      'Tartare de bœuf',
    );
    await userEvent.type(within(dialog).getByLabelText(/^Prix/), '18,5');
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Enregistrer' }),
    );

    // Sans ingrédient, l'enregistrement est bloqué.
    expect(
      await within(dialog).findByText(/Choisissez au moins un ingrédient/),
    ).toBeInTheDocument();
    expect(calls.some((call) => call.method === 'POST')).toBe(false);

    await pickIngredient(dialog, 'Œufs fermiers');
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Enregistrer' }),
    );

    expect(
      await screen.findByText('Produit ajouté à la carte.'),
    ).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'POST')?.body).toMatchObject({
      name: 'Tartare de bœuf',
      categoryId: 'c2',
      priceCents: 1850,
      isAvailable: true,
    });
    expect(
      calls.find((call) => call.method === 'POST')?.body,
    ).not.toHaveProperty('ingredientIds');
    expect(calls.find((call) => call.method === 'PUT')?.body).toEqual({
      ingredientIds: ['i1'],
    });
  });

  it('complète un produit créé dont la composition a échoué', async () => {
    let attempts = 0;
    const { calls } = setup({
      [`POST ${BASE}/products`]: DETAIL,
      [`PATCH ${BASE}/products/p2`]: DETAIL,
      [`PUT ${BASE}/products/p2/ingredients`]: () =>
        (attempts += 1) === 1
          ? new MockResponse(400, {
              message: 'Ingrédient inconnu pour ce restaurant',
            })
          : [INGREDIENTS[3]],
    });
    await openMenu();
    await userEvent.click(
      within(section('Plats')).getByRole('button', { name: 'Produit' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Nouveau produit',
    });
    await userEvent.type(within(dialog).getByLabelText(/^Nom/), 'Fondant');
    await userEvent.type(within(dialog).getByLabelText(/^Prix/), '8');
    await pickIngredient(dialog, 'Chocolat noir');
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Enregistrer' }),
    );

    expect(
      await screen.findByText('Ingrédients non enregistrés'),
    ).toBeInTheDocument();
    expect(dialog).toBeInTheDocument();

    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Enregistrer' }),
    );
    expect(
      await screen.findByText('Produit ajouté à la carte.'),
    ).toBeInTheDocument();
    // Le second essai modifie le produit créé au lieu d'en créer un autre.
    expect(calls.filter((call) => call.method === 'POST')).toHaveLength(1);
    expect(calls.filter((call) => call.method === 'PATCH')).toHaveLength(1);
    expect(attempts).toBe(2);
  });

  it('modifie la composition d’un plat et signale une rupture', async () => {
    const { calls } = setup({
      [`PATCH ${BASE}/products/p1`]: { ...DETAIL, ...PRODUCTS[0] },
      [`PUT ${BASE}/products/p1/ingredients`]: INGREDIENTS.slice(0, 3),
    });
    await openMenu();
    await userEvent.click(
      screen.getByRole('button', { name: 'Actions pour Poireaux vinaigrette' }),
    );
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Modifier' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Modifier « Poireaux vinaigrette »',
    });
    await within(dialog).findByDisplayValue('Poireaux vinaigrette');
    expect(within(dialog).getByText('Œufs fermiers')).toBeInTheDocument();
    expect(within(dialog).getByText('Poireaux')).toBeInTheDocument();

    await pickIngredient(dialog, 'Cabillaud');
    expect(
      within(dialog).getByText(/En rupture : Cabillaud/),
    ).toBeInTheDocument();
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Enregistrer' }),
    );

    expect(await screen.findByText('Produit modifié.')).toBeInTheDocument();
    const put = calls.find((call) => call.method === 'PUT');
    expect(put?.body).toEqual({ ingredientIds: ['i1', 'i3', 'i2'] });
  });

  it('n’envoie pas la composition quand elle n’a pas changé', async () => {
    const { calls } = setup({
      [`PATCH ${BASE}/products/p1`]: { ...DETAIL, ...PRODUCTS[0] },
    });
    await openMenu();
    await userEvent.click(
      screen.getByRole('button', { name: 'Actions pour Poireaux vinaigrette' }),
    );
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Modifier' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Modifier « Poireaux vinaigrette »',
    });
    await within(dialog).findByDisplayValue('Poireaux vinaigrette');
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Enregistrer' }),
    );

    expect(await screen.findByText('Produit modifié.')).toBeInTheDocument();
    expect(calls.some((call) => call.method === 'PATCH')).toBe(true);
    expect(calls.some((call) => call.method === 'PUT')).toBe(false);
  });

  it('renvoie vers les fournisseurs si aucun ingrédient n’existe', async () => {
    setup({ [`GET ${BASE}/ingredients`]: [] });
    await openMenu();
    await userEvent.click(
      within(section('Plats')).getByRole('button', { name: 'Produit' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Nouveau produit',
    });

    expect(
      await within(dialog).findByText('Aucun ingrédient disponible'),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole('link', { name: 'Fournisseurs' }),
    ).toHaveAttribute('href', '/fournisseurs');
  });

  it('présente la fiche d’un plat avec ses ingrédients et fournisseurs', async () => {
    setup();
    await openMenu();

    await userEvent.click(
      screen.getByRole('button', { name: 'Poireaux vinaigrette' }),
    );
    const drawer = await screen.findByRole('dialog', { name: 'Fiche du plat' });
    await within(drawer).findByText('Œufs fermiers');
    const rows = within(drawer)
      .getAllByRole('row')
      .slice(1)
      .map((row) => row.textContent);
    expect(rows).toEqual([
      'PoireauxHalles de RungisStock bas',
      'Œufs fermiersHalles de RungisEn stock',
    ]);
    expect(
      within(drawer).getByText(/Allergènes/).parentElement,
    ).toHaveTextContent('Œufs, Moutarde');

    await userEvent.click(
      within(drawer).getByRole('button', { name: 'Modifier' }),
    );
    expect(
      await screen.findByRole('dialog', {
        name: 'Modifier « Poireaux vinaigrette »',
      }),
    ).toBeInTheDocument();
  });

  it('signale un plat sans composition', async () => {
    setup();
    await openMenu();

    await userEvent.click(
      screen.getByRole('button', { name: 'Actions pour Entrecôte frites' }),
    );
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Fiche et ingrédients' }),
    );
    const drawer = await screen.findByRole('dialog', {
      name: 'Fiche du plat',
    });
    expect(
      await within(drawer).findByText('Composition à renseigner'),
    ).toBeInTheDocument();
  });

  it('signale un ingrédient en rupture dans la fiche', async () => {
    setup({ [`GET ${BASE}/products/p1/ingredients`]: [INGREDIENTS[1]] });
    await openMenu();

    await userEvent.click(
      screen.getByRole('button', { name: 'Poireaux vinaigrette' }),
    );
    const drawer = await screen.findByRole('dialog', {
      name: 'Fiche du plat',
    });
    expect(
      await within(drawer).findByText('Ingrédient en rupture'),
    ).toBeInTheDocument();
    expect(
      within(drawer).getByText(/Cabillaud\s+: à réapprovisionner/),
    ).toBeInTheDocument();
  });

  it('supprime un produit après confirmation', async () => {
    const { calls } = setup({
      [`DELETE ${BASE}/products/p1`]: new MockResponse(204),
    });
    await openMenu();

    await userEvent.click(
      screen.getByRole('button', { name: 'Actions pour Poireaux vinaigrette' }),
    );
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Supprimer' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Supprimer le produit',
    });
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Supprimer' }),
    );

    await waitFor(() =>
      expect(calls.some((call) => call.method === 'DELETE')).toBe(true),
    );
    expect(await screen.findByText('Produit supprimé.')).toBeInTheDocument();
  });

  it('empêche de supprimer une catégorie qui contient des produits', async () => {
    setup();
    await openMenu();

    await userEvent.click(
      screen.getByRole('button', { name: 'Supprimer la catégorie Entrées' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Supprimer la catégorie',
    });
    expect(
      within(dialog).getByText(/contient encore 1 produit/),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole('button', { name: 'Supprimer' }),
    ).toBeDisabled();
  });

  it('affiche l’erreur du serveur lors d’une suppression refusée', async () => {
    setup({
      [`DELETE ${BASE}/categories/c3`]: new MockResponse(409, {
        message: 'Conflit',
      }),
    });
    await openMenu();

    await userEvent.click(
      screen.getByRole('button', { name: 'Supprimer la catégorie Desserts' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Supprimer la catégorie',
    });
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Supprimer' }),
    );

    expect(await screen.findByText(/conflit/i)).toBeInTheDocument();
  });

  it('gère les options d’un produit', async () => {
    const { calls } = setup({
      [`POST ${BASE}/products/p2/options`]: DETAIL.options[0],
    });
    await openMenu();

    await userEvent.click(
      screen.getByRole('button', { name: 'Actions pour Entrecôte frites' }),
    );
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Options et suppléments' }),
    );
    const drawer = await screen.findByRole('dialog', {
      name: 'Options de « Entrecôte frites »',
    });
    expect(await within(drawer).findByText('Cuisson')).toBeInTheDocument();
    expect(
      within(drawer).getByText('Obligatoire · 1 choix'),
    ).toBeInTheDocument();
    expect(plain(within(drawer).getByText(/Bien cuit/).textContent)).toContain(
      '+1,50 €',
    );

    await userEvent.click(
      within(drawer).getByRole('button', { name: 'Ajouter une option' }),
    );
    await userEvent.type(within(drawer).getByLabelText(/^Libellé/), 'Sauce');
    await userEvent.type(within(drawer).getByLabelText('Choix 1'), 'Poivre');
    await userEvent.click(
      within(drawer).getByRole('button', { name: 'Enregistrer l’option' }),
    );

    await waitFor(() =>
      expect(calls.find((call) => call.method === 'POST')?.body).toMatchObject({
        label: 'Sauce',
        minSelections: 0,
        maxSelections: 1,
        choices: [{ label: 'Poivre', priceDeltaCents: 0, isAvailable: true }],
      }),
    );
  });

  it('modifie puis supprime une option existante', async () => {
    const { calls } = setup({
      [`PUT ${BASE}/products/p2/options/o1`]: DETAIL.options[0],
      [`DELETE ${BASE}/products/p2/options/o1`]: new MockResponse(204),
    });
    await openMenu();

    await userEvent.click(
      screen.getByRole('button', { name: 'Actions pour Entrecôte frites' }),
    );
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Options et suppléments' }),
    );
    const drawer = await screen.findByRole('dialog', {
      name: 'Options de « Entrecôte frites »',
    });
    await userEvent.click(
      await within(drawer).findByRole('button', {
        name: 'Modifier l’option Cuisson',
      }),
    );
    await userEvent.click(
      within(drawer).getByRole('button', { name: 'Retirer le choix 2' }),
    );
    const supplement = within(drawer).getByLabelText('Supplément du choix 1');
    await userEvent.clear(supplement);
    await userEvent.type(supplement, '1');
    await userEvent.click(
      within(drawer).getByRole('button', { name: 'Enregistrer l’option' }),
    );

    await waitFor(() =>
      expect(calls.find((call) => call.method === 'PUT')?.body).toMatchObject({
        label: 'Cuisson',
        choices: [{ id: 'ch1', label: 'Saignant', priceDeltaCents: 100 }],
      }),
    );

    await userEvent.click(
      await within(drawer).findByRole('button', {
        name: 'Supprimer l’option Cuisson',
      }),
    );
    const confirm = await screen.findByRole('dialog', {
      name: 'Supprimer l’option',
    });
    await userEvent.click(
      within(confirm).getByRole('button', { name: 'Supprimer' }),
    );
    expect(await screen.findByText('Option supprimée.')).toBeInTheDocument();
    expect(calls.some((call) => call.method === 'DELETE')).toBe(true);
  });

  it('invite l’administrateur à choisir un restaurant', async () => {
    signIn('Admin');
    mockFetch({
      'GET /catalogue/v1/back-office/restaurants': MANAGED_RESTAURANTS,
    });
    renderRoute('/menu');

    expect(
      await screen.findByText('Choisissez un restaurant'),
    ).toBeInTheDocument();
  });
});
