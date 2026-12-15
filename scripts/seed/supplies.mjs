// Approvisionnement cohérent des restaurants (scripts/seed/menu.mjs) : remplace les
// fournisseurs et ingrédients du seed du Catalogue, puis compose chaque plat de ses
// ingrédients par l'API back-office. Un plat dont un ingrédient est en rupture est retiré
// de la carte en fin de seed (markSoldOutDishes).

import { MENUS } from './menu.mjs';
import { catalogueSql, http } from './lib.mjs';

const backOffice = (restaurantId) =>
  `/catalogue/v1/back-office/restaurants/${restaurantId}`;

/** Plats de chaque restaurant : identifiant, nom, prix, catégorie (base du Catalogue). */
export function loadMenus() {
  const rows = catalogueSql(`
    SELECT r.id, r.slug, r.name, r.preparation_minutes, r.minimum_order_cents,
           c.name, p.id, p.name, p.price_cents, p.is_available
    FROM products p
    JOIN menu_categories c ON c.id = p.category_id
    JOIN restaurants r ON r.id = c.restaurant_id
    ORDER BY r.slug, c.name, p.name;`);
  const restaurants = new Map();
  for (const line of rows.split('\n')) {
    const [
      id,
      slug,
      name,
      prep,
      minimum,
      category,
      productId,
      productName,
      price,
      available,
    ] = line.split('\t');
    if (!restaurants.has(slug)) {
      restaurants.set(slug, {
        id,
        slug,
        name,
        preparationMinutes: Number(prep),
        minimumOrderCents: Number(minimum),
        products: [],
      });
    }
    restaurants.get(slug).products.push({
      id: productId,
      name: productName,
      category,
      priceCents: Number(price),
      // Plat retiré de la carte dans le seed du Catalogue : jamais commandé
      unavailable: available !== 't',
    });
  }
  return restaurants;
}

/** Horaires d'ouverture (jour ISO 1 = lundi … 7 = dimanche, heures locales en minutes). */
export function loadOpeningHours() {
  const rows = catalogueSql(`
    SELECT r.slug, o.day_of_week, o.opens_at, o.closes_at
    FROM opening_hours o JOIN restaurants r ON r.id = o.restaurant_id;`);
  const minutes = (time) => {
    const [hours, mins] = time.split(':').map(Number);
    return hours * 60 + mins;
  };
  const hours = new Map();
  for (const line of rows.split('\n')) {
    const [slug, day, opens, closes] = line.split('\t');
    if (!hours.has(slug)) hours.set(slug, new Map());
    const week = hours.get(slug);
    if (!week.has(Number(day))) week.set(Number(day), []);
    week.get(Number(day)).push([minutes(opens), minutes(closes)]);
  }
  return hours;
}

/** Fournisseurs, ingrédients et compositions de tous les restaurants. */
export async function seedSupplies(adminToken, restaurants) {
  const unknown = [...restaurants.keys()].filter((slug) => !MENUS[slug]);
  if (unknown.length > 0)
    throw new Error(`Carte inconnue : ${unknown.join(', ')}`);

  // Les fournisseurs du seed du Catalogue sont remplacés (les ingrédients suivent en cascade)
  catalogueSql(
    'BEGIN; DELETE FROM product_ingredients; DELETE FROM suppliers; COMMIT;',
  );

  let supplierCount = 0;
  let ingredientCount = 0;
  for (const restaurant of restaurants.values()) {
    const menu = MENUS[restaurant.slug];
    const ingredientIds = new Map();
    for (const { ingredients, ...supplier } of menu.suppliers) {
      const { data: created } = await http(
        'POST',
        `${backOffice(restaurant.id)}/suppliers`,
        {
          token: adminToken,
          body: supplier,
        },
      );
      supplierCount += 1;
      for (const [name, stockQuantity] of ingredients) {
        const { data: ingredient } = await http(
          'POST',
          `${backOffice(restaurant.id)}/suppliers/${created.id}/ingredients`,
          { token: adminToken, body: { name, stockQuantity } },
        );
        ingredientIds.set(name, { id: ingredient.id, stockQuantity });
        ingredientCount += 1;
      }
    }

    for (const product of restaurant.products) {
      const recipe = menu.recipes[product.name];
      if (!recipe) {
        // Plat ajouté à la main (hors seed) : retiré, il n'a pas de composition connue
        await http(
          'DELETE',
          `${backOffice(restaurant.id)}/products/${product.id}`,
          {
            token: adminToken,
            expected: [200, 204, 404, 409],
          },
        );
        product.removed = true;
        continue;
      }
      const ids = recipe.map((name) => {
        const ingredient = ingredientIds.get(name);
        if (!ingredient)
          throw new Error(`${restaurant.name} : ingrédient absent « ${name} »`);
        return ingredient.id;
      });
      await http(
        'PUT',
        `${backOffice(restaurant.id)}/products/${product.id}/ingredients`,
        {
          token: adminToken,
          body: { ingredientIds: ids },
        },
      );
      product.soldOut = recipe.some(
        (name) => ingredientIds.get(name).stockQuantity <= 0,
      );
    }
    restaurant.products = restaurant.products.filter(
      (product) => !product.removed,
    );
  }
  console.log(
    `  ${supplierCount} fournisseurs, ${ingredientCount} ingrédients, toutes les cartes composées`,
  );
}

/** Retire de la carte les plats dont un ingrédient est en rupture de stock. */
export async function markSoldOutDishes(adminToken, restaurants) {
  const soldOut = [];
  for (const restaurant of restaurants.values()) {
    for (const product of restaurant.products.filter((item) => item.soldOut)) {
      await http(
        'PATCH',
        `${backOffice(restaurant.id)}/products/${product.id}`,
        {
          token: adminToken,
          body: { isAvailable: false },
        },
      );
      soldOut.push(`${product.name} (${restaurant.name})`);
    }
  }
  console.log(`  plats en rupture retirés de la carte : ${soldOut.join(', ')}`);
}
