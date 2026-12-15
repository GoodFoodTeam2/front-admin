import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FRANCHISE_RESTAURANT_ID, signIn } from '../test/auth';
import { mockFetch, MockResponse } from '../test/fetch';
import { renderRoute } from '../test/render';
import { MANAGED_RESTAURANTS } from '../test/reporting';
import type { Category, ProductDetail, ProductSummary } from './api';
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

function setup(overrides: Record<string, unknown> = {}) {
  signIn('Franchise');
  return mockFetch({
    'GET /catalogue/v1/back-office/restaurants': MANAGED_RESTAURANTS,
    [`GET ${BASE}/categories`]: CATEGORIES,
    [`GET ${BASE}/products`]: PRODUCTS,
    [`GET ${BASE}/products/p2`]: DETAIL,
    ...overrides,
  });
}

const plain = (value: string | null) =>
  (value ?? '').replace(/\u202f|\u00a0/g, ' ');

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

  it('ajoute un produit dans une catégorie, prix converti en centimes', async () => {
    const { calls } = setup({ [`POST ${BASE}/products`]: DETAIL });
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

    await waitFor(() =>
      expect(calls.find((call) => call.method === 'POST')?.body).toMatchObject({
        name: 'Tartare de bœuf',
        categoryId: 'c2',
        priceCents: 1850,
        isAvailable: true,
      }),
    );
    expect(
      await screen.findByText('Produit ajouté à la carte.'),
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
