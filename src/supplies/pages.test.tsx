import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FRANCHISE_RESTAURANT_ID, signIn } from '../test/auth';
import { mockFetch, MockResponse } from '../test/fetch';
import { renderRoute } from '../test/render';
import { MANAGED_RESTAURANTS } from '../test/reporting';
import type { Ingredient, RestaurantIngredient, Supplier } from './api';
import { filterIngredients, filterSuppliers } from './filters';

const BASE = `/catalogue/v1/back-office/restaurants/${FRANCHISE_RESTAURANT_ID}`;

const SUPPLIERS: Supplier[] = [
  {
    id: 's1',
    name: 'Halles de Rungis',
    contactName: 'Marc Lefèvre',
    email: 'commandes@rungis.example',
    phone: '+33199001301',
    notes: 'Livraison le mardi',
  },
  {
    id: 's2',
    name: 'Pâtisserie Oberkampf',
    contactName: null,
    email: null,
    phone: null,
    notes: null,
  },
  {
    id: 's3',
    name: 'Cave Paris 11',
    contactName: null,
    email: null,
    phone: null,
    notes: null,
  },
];

const ingredient = (
  id: string,
  name: string,
  stockQuantity: number,
  supplier: Supplier,
): RestaurantIngredient => ({
  id,
  name,
  stockQuantity,
  stockStatus:
    stockQuantity === 0 ? 'out_of_stock' : stockQuantity < 5 ? 'low' : 'ok',
  supplier: { id: supplier.id, name: supplier.name },
});

const INGREDIENTS = [
  ingredient('i1', 'Œufs fermiers', 36, SUPPLIERS[0]),
  ingredient('i2', 'Cabillaud', 0, SUPPLIERS[0]),
  ingredient('i3', 'Poireaux', 4, SUPPLIERS[0]),
  ingredient('i4', 'Chocolat noir', 20, SUPPLIERS[1]),
];

const supplierIngredients = (supplierId: string): Ingredient[] =>
  INGREDIENTS.filter((item) => item.supplier.id === supplierId).map(
    ({ id, name, stockQuantity, stockStatus }) => ({
      id,
      name,
      stockQuantity,
      stockStatus,
    }),
  );

function setup(overrides: Record<string, unknown> = {}) {
  signIn('Franchise');
  return mockFetch({
    'GET /catalogue/v1/back-office/restaurants': MANAGED_RESTAURANTS,
    [`GET ${BASE}/suppliers`]: SUPPLIERS,
    [`GET ${BASE}/ingredients`]: INGREDIENTS,
    [`GET ${BASE}/suppliers/s1/ingredients`]: supplierIngredients('s1'),
    [`GET ${BASE}/suppliers/s1/products`]: [
      {
        id: 'p1',
        name: 'Poireaux vinaigrette',
        isAvailable: true,
        category: { id: 'c1', name: 'Entrées' },
      },
    ],
    ...overrides,
  });
}

const rows = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0].textContent);

describe('filtres', () => {
  it('filtre les ingrédients par nom, fournisseur et état', () => {
    const filter = (
      options: Partial<Parameters<typeof filterIngredients>[1]>,
    ) =>
      filterIngredients(INGREDIENTS, {
        search: '',
        supplierId: null,
        stock: 'all',
        ...options,
      }).map((item) => item.id);

    expect(filter({ search: 'oeufs' })).toEqual(['i1']);
    expect(filter({ search: 'patisserie' })).toEqual(['i4']);
    expect(filter({ supplierId: 's2' })).toEqual(['i4']);
    expect(filter({ stock: 'restock' })).toEqual(['i2', 'i3']);
  });

  it('filtre les fournisseurs sur leurs coordonnées', () => {
    expect(filterSuppliers(SUPPLIERS, '').length).toBe(3);
    expect(filterSuppliers(SUPPLIERS, 'lefevre').map((s) => s.id)).toEqual([
      's1',
    ]);
    expect(filterSuppliers(SUPPLIERS, 'PATISSERIE').map((s) => s.id)).toEqual([
      's2',
    ]);
  });
});

describe('page Stocks', () => {
  it('alerte sur les ruptures et classe les ingrédients par urgence', async () => {
    setup();
    renderRoute('/stocks');

    await screen.findByText('Cabillaud');
    expect(
      screen
        .getAllByRole('alert')
        .some((alert) =>
          alert.textContent?.includes(
            'À réapprovisionner : 1 rupture et 1 stock bas',
          ),
        ),
    ).toBe(true);
    expect(rows()).toEqual([
      'Cabillaud',
      'Poireaux',
      'Chocolat noir',
      'Œufs fermiers',
    ]);
    const nav = screen.getByRole('navigation', {
      name: 'Navigation principale',
    });
    expect(
      within(nav).getByLabelText(
        'À réapprovisionner : 1 rupture et 1 stock bas',
      ),
    ).toHaveTextContent('2');

    await userEvent.click(
      screen.getByRole('button', { name: 'Afficher la liste' }),
    );
    await waitFor(() => expect(rows()).toEqual(['Cabillaud', 'Poireaux']));
  });

  it('filtre par recherche', async () => {
    setup();
    renderRoute('/stocks');
    await screen.findByText('Cabillaud');

    await userEvent.type(
      screen.getByLabelText('Rechercher un ingrédient'),
      'zzz',
    );
    expect(
      await screen.findByText('Aucun ingrédient ne correspond aux filtres.'),
    ).toBeInTheDocument();
  });

  it('n’affiche aucune alerte quand les stocks suffisent', async () => {
    setup({ [`GET ${BASE}/ingredients`]: [INGREDIENTS[0]] });
    renderRoute('/stocks');
    await screen.findByText('Œufs fermiers');

    expect(screen.queryByText(/À réapprovisionner :/)).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('radio', { name: /À réapprovisionner/ }),
    );
    expect(
      await screen.findByText('Tous les stocks sont suffisants.'),
    ).toBeInTheDocument();
  });

  it('met à jour un stock à réception d’une livraison', async () => {
    const { calls } = setup({
      [`PATCH ${BASE}/suppliers/s1/ingredients/i2`]: {
        ...supplierIngredients('s1')[1],
        stockQuantity: 25,
      },
    });
    renderRoute('/stocks');
    await screen.findByText('Cabillaud');

    await userEvent.click(
      screen.getByRole('button', {
        name: 'Mettre à jour le stock de Cabillaud',
      }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Stock de « Cabillaud »',
    });
    await userEvent.click(within(dialog).getByRole('button', { name: '+25' }));
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Enregistrer' }),
    );

    await waitFor(() =>
      expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({
        name: 'Cabillaud',
        stockQuantity: 25,
      }),
    );
    expect(
      await screen.findByText('Stock de « Cabillaud » mis à jour.'),
    ).toBeInTheDocument();
  });

  it('invite l’administrateur à choisir un restaurant', async () => {
    signIn('Admin');
    mockFetch({
      'GET /catalogue/v1/back-office/restaurants': MANAGED_RESTAURANTS,
    });
    renderRoute('/stocks');
    expect(
      await screen.findByText('Choisissez un restaurant'),
    ).toBeInTheDocument();
  });
});

describe('page Fournisseurs', () => {
  it('liste les fournisseurs et l’état de leurs stocks', async () => {
    setup();
    renderRoute('/fournisseurs');

    const row = (await screen.findByText('Halles de Rungis')).closest('tr')!;
    expect(within(row).getByText('+33 1 99 00 13 01')).toBeInTheDocument();
    expect(within(row).getByText('1 rupture')).toBeInTheDocument();
    expect(within(row).getByText('1 bas')).toBeInTheDocument();
    const pastry = screen.getByText('Pâtisserie Oberkampf').closest('tr')!;
    expect(within(pastry).getByText('Suffisants')).toBeInTheDocument();

    await userEvent.type(
      screen.getByLabelText('Rechercher un fournisseur'),
      'zzz',
    );
    expect(
      await screen.findByText(
        'Aucun fournisseur ne correspond à la recherche.',
      ),
    ).toBeInTheDocument();
  });

  it('crée un fournisseur avec un numéro normalisé', async () => {
    const { calls } = setup({
      [`POST ${BASE}/suppliers`]: { ...SUPPLIERS[2], id: 's4' },
    });
    renderRoute('/fournisseurs');
    await screen.findByText('Halles de Rungis');

    await userEvent.click(
      screen.getByRole('button', { name: 'Nouveau fournisseur' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Nouveau fournisseur',
    });
    await userEvent.type(
      within(dialog).getByLabelText(/^Nom/),
      'Fromagerie Lait',
    );
    await userEvent.type(
      within(dialog).getByLabelText('Téléphone'),
      '06 12 34 56 78',
    );
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Enregistrer' }),
    );

    await waitFor(() =>
      expect(calls.find((call) => call.method === 'POST')?.body).toEqual({
        name: 'Fromagerie Lait',
        contactName: null,
        email: null,
        phone: '+33612345678',
        notes: null,
      }),
    );
    expect(await screen.findByText('Fournisseur ajouté.')).toBeInTheDocument();
  });

  it('modifie un fournisseur', async () => {
    const { calls } = setup({
      [`PATCH ${BASE}/suppliers/s2`]: SUPPLIERS[1],
    });
    renderRoute('/fournisseurs');
    await screen.findByText('Halles de Rungis');

    await userEvent.click(
      screen.getByRole('button', { name: 'Actions pour Pâtisserie Oberkampf' }),
    );
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Modifier' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Modifier le fournisseur',
    });
    await userEvent.type(within(dialog).getByLabelText('Contact'), 'Inès');
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Enregistrer' }),
    );

    await waitFor(() =>
      expect(calls.find((call) => call.method === 'PATCH')?.body).toMatchObject(
        {
          name: 'Pâtisserie Oberkampf',
          contactName: 'Inès',
        },
      ),
    );
  });

  it('supprime un fournisseur sans ingrédient, bloque les autres', async () => {
    const { calls } = setup({
      [`DELETE ${BASE}/suppliers/s3`]: new MockResponse(204),
    });
    renderRoute('/fournisseurs');
    await screen.findByText('Halles de Rungis');

    await userEvent.click(
      screen.getByRole('button', { name: 'Actions pour Halles de Rungis' }),
    );
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Supprimer' }),
    );
    let dialog = await screen.findByRole('dialog', {
      name: 'Supprimer le fournisseur',
    });
    expect(
      within(dialog).getByText(/fournit encore 3 ingrédients/),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole('button', { name: 'Supprimer' }),
    ).toBeDisabled();
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Annuler' }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );

    await userEvent.click(
      screen.getByRole('button', { name: 'Actions pour Cave Paris 11' }),
    );
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Supprimer' }),
    );
    dialog = await screen.findByRole('dialog', {
      name: 'Supprimer le fournisseur',
    });
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Supprimer' }),
    );

    await waitFor(() =>
      expect(calls.some((call) => call.method === 'DELETE')).toBe(true),
    );
    expect(
      await screen.findByText('Fournisseur supprimé.'),
    ).toBeInTheDocument();
  });

  it('ouvre la fiche : ingrédients, plats et ajout d’un ingrédient', async () => {
    const { calls } = setup({
      [`POST ${BASE}/suppliers/s1/ingredients`]: {
        id: 'i9',
        name: 'Citrons',
        stockQuantity: 12,
        stockStatus: 'ok',
      },
      [`DELETE ${BASE}/suppliers/s1/ingredients/i3`]: new MockResponse(204),
    });
    renderRoute('/fournisseurs');

    await userEvent.click(
      await screen.findByRole('button', { name: 'Halles de Rungis' }),
    );
    const drawer = await screen.findByRole('dialog', {
      name: 'Halles de Rungis',
    });
    expect(within(drawer).getByText('Marc Lefèvre')).toBeInTheDocument();
    expect(within(drawer).getByText('Livraison le mardi')).toBeInTheDocument();
    expect(
      within(drawer).getByRole('link', { name: 'commandes@rungis.example' }),
    ).toHaveAttribute('href', 'mailto:commandes@rungis.example');
    expect(await within(drawer).findByText('Cabillaud')).toBeInTheDocument();
    expect(
      await within(drawer).findByText('Poireaux vinaigrette · Entrées'),
    ).toBeInTheDocument();

    await userEvent.click(
      within(drawer).getByRole('button', { name: 'Ingrédient' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Nouvel ingrédient',
    });
    await userEvent.type(within(dialog).getByLabelText(/^Nom/), 'Citrons');
    const stock = within(dialog).getByLabelText(/^Stock/);
    await userEvent.clear(stock);
    await userEvent.type(stock, '12');
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Enregistrer' }),
    );
    await waitFor(() =>
      expect(calls.find((call) => call.method === 'POST')?.body).toEqual({
        name: 'Citrons',
        stockQuantity: 12,
      }),
    );

    await userEvent.click(
      within(drawer).getByRole('button', { name: 'Supprimer Poireaux' }),
    );
    const confirm = await screen.findByRole('dialog', {
      name: 'Supprimer l’ingrédient',
    });
    await userEvent.click(
      within(confirm).getByRole('button', { name: 'Supprimer' }),
    );
    expect(await screen.findByText('Ingrédient supprimé.')).toBeInTheDocument();
  });

  it('importe un fichier CSV', async () => {
    const { calls } = setup({
      [`POST ${BASE}/suppliers/import`]: new MockResponse(201, { created: 2 }),
    });
    renderRoute('/fournisseurs');
    await screen.findByText('Halles de Rungis');

    await userEvent.click(
      screen.getByRole('button', { name: 'Importer un CSV' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Importer des fournisseurs',
    });
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Importer' }),
    );
    expect(
      within(dialog).getByText('Choisissez un fichier CSV'),
    ).toBeInTheDocument();

    const file = new File(['name\nMartin\nDupont'], 'fournisseurs.csv', {
      type: 'text/csv',
    });
    await userEvent.upload(
      dialog.querySelector('input[type="file"]') as HTMLInputElement,
      file,
    );
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Importer' }),
    );

    expect(
      await screen.findByText('2 fournisseurs importés.'),
    ).toBeInTheDocument();
    const body = calls.find((call) => call.method === 'POST')?.body as FormData;
    expect((body.get('file') as File).name).toBe('fournisseurs.csv');
  });

  it('liste les erreurs d’un import refusé', async () => {
    setup({
      [`POST ${BASE}/suppliers/import`]: new MockResponse(400, {
        statusCode: 400,
        message: "Import refusé : aucun fournisseur n'a été créé",
        errors: [{ line: 3, errors: ['email must be an email'] }],
      }),
    });
    renderRoute('/fournisseurs');
    await screen.findByText('Halles de Rungis');

    await userEvent.click(
      screen.getByRole('button', { name: 'Importer un CSV' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Importer des fournisseurs',
    });
    await userEvent.upload(
      dialog.querySelector('input[type="file"]') as HTMLInputElement,
      new File(['name;email\nX;y'], 'f.csv', { type: 'text/csv' }),
    );
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Importer' }),
    );

    expect(
      await within(dialog).findByText('Ligne 3 : email must be an email'),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        "Import refusé : aucun fournisseur n'a été créé",
      ),
    ).toBeInTheDocument();
  });
});
