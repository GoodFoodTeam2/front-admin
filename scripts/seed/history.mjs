// Historique d'activité crédible des derniers jours (commandes, paiements, préparation,
// livraisons, remboursements), rejoué par les vraies API à travers Kong puis daté a posteriori.
//
// 1. Planification : pour chaque restaurant et chaque jour, un volume de commandes (jour de la
//    semaine, tendance, aléa) aux heures des services du midi et du soir, dans les horaires
//    d'ouverture ; des clients fidèles ou de passage, des paniers composés comme un vrai repas
//    (plat par convive, entrée, accompagnement, dessert, boisson) et un parcours complet
//    (paiement refusé puis repris, annulation, rupture, livraison échouée, réclamation…).
// 2. Exécution par étapes (création, paiement, préparation, prise en charge, livraison…) avec
//    les jetons des clients, franchisés, livreurs et de l'administrateur ; entre deux étapes,
//    on attend que le bus d'événements soit vide (Livraison et Reporting à jour).
// 3. Datation : chaque date écrite pendant une étape est ramenée à la date prévue pour cette
//    étape (scripts/seed/remap.js), dans la Commande, la Livraison et le Reporting.
//
// Seules les étapes déjà passées sont jouées : les commandes du jour restent dans l'état où
// elles seraient à l'heure du seed (en préparation, en livraison, en retard…).

import { createHmac, randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  between,
  createRng,
  docker,
  http,
  KONG,
  mintToken,
  mongo,
  pickWeighted,
  pool,
  ROOT,
  sleep,
  uuidFrom,
} from './lib.mjs';
import { customersFor } from './people.mjs';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const CONCURRENCY = 12;

/** Commandes par jour en moyenne (avant effet du jour de la semaine et de la tendance). */
const DAILY_ORDERS = {
  'le-comptoir-d-oberkampf': 16,
  'smash-capitole': 11,
  'brasserie-flagey': 9,
  'trattoria-graslin': 8,
  'sakura-liege': 7,
  'aloha-chartrons': 7,
  'les-gones-gourmands': 6,
  'l-estaminet-du-vieux-lille': 6,
  'sous-le-soleil-du-panier': 6,
  'green-kitchen-kirchberg': 6,
};
/** Jour ISO (1 = lundi) → coefficient d'affluence. */
const WEEKDAY_FACTOR = {
  1: 0.75,
  2: 0.85,
  3: 0.9,
  4: 0.95,
  5: 1.25,
  6: 1.35,
  7: 1.05,
};

/** Plats phares : commandés plus souvent que le reste de la carte. */
const SIGNATURE_DISHES = {
  'Moules-frites marinière': 2.2,
  'Carbonnade flamande': 1.5,
  'Entrecôte maturée 300 g': 1.7,
  'Tartare de bœuf au couteau': 1.4,
  'Le Classic Smash': 2.2,
  'Le Toulousain': 1.5,
  Margherita: 1.8,
  'Tagliatelles carbonara': 1.5,
  'Poké saumon': 1.9,
  'Assortiment Sakura (18 pièces)': 1.4,
  'California saumon avocat (×8)': 1.6,
  'Welsh au maroilles': 1.9,
  'Carbonade flamande': 1.5,
  'Quenelle de brochet sauce Nantua': 1.6,
  'Buddha bowl': 1.6,
  'Moules à la provençale': 1.4,
};
/** Plats d'hiver : de plus en plus demandés à l'approche de décembre. */
const WINTER_DISHES =
  /carbonn?ade|ramen|soupe|stoemp|potjevleesch|welsh|tablier|quenelle|maroilles|dame blanche/i;

const NOTES = [
  'Couverts pour deux svp',
  'Pas de couverts, merci',
  'Sauce à part si possible',
  'Merci de bien fermer le sac',
  'C’est pour un anniversaire !',
  'Merci d’appeler en arrivant',
];
const REFUSALS = [
  'Carte refusée',
  'Fonds insuffisants',
  'Authentification 3-D Secure échouée',
  'Carte expirée',
];
const DELIVERY_FAILURES = [
  'Client injoignable sur place',
  'Adresse introuvable, client injoignable',
  'Client absent, commande rapportée au restaurant',
  'Chute en scooter, commande abîmée',
];

const PHASES = [
  'create',
  'pay',
  'retry',
  'cancel',
  'preparing',
  'completed',
  'claim',
  'depart',
  'finish',
  'refund',
];
const PHASE = Object.fromEntries(PHASES.map((name, index) => [name, index]));

/* ------------------------------------------------------------------ dates locales -- */

const PARIS = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Europe/Paris',
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

/** Décalage de l'heure de Paris (et Bruxelles, Luxembourg) sur UTC, en ms. */
function parisOffset(time) {
  const parts = Object.fromEntries(
    PARIS.formatToParts(new Date(time)).map(({ type, value }) => [
      type,
      Number(value),
    ]),
  );
  const local = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  return local - Math.floor(time / 1000) * 1000;
}

/** Instant UTC d'une heure locale (minutes depuis minuit) d'un jour { y, m, d }. */
function localTime(day, minutes) {
  const guess = Date.UTC(day.y, day.m - 1, day.d) + minutes * MINUTE;
  return guess - parisOffset(guess);
}

function localDay(time) {
  const shifted = new Date(time + parisOffset(time));
  return {
    y: shifted.getUTCFullYear(),
    m: shifted.getUTCMonth() + 1,
    d: shifted.getUTCDate(),
  };
}

function isoWeekday(day) {
  const weekday = new Date(Date.UTC(day.y, day.m - 1, day.d)).getUTCDay();
  return weekday === 0 ? 7 : weekday;
}

const ceilToQuarter = (time) => Math.ceil(time / (15 * MINUTE)) * 15 * MINUTE;

/* ---------------------------------------------------------------------- planification -- */

function gaussian(rng) {
  const u = Math.max(rng(), 1e-9);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
}

/** Heure de commande (minutes locales) : pic du midi vers 12 h 40, du soir vers 20 h 10. */
function orderMinute(rng, periods, weekday) {
  const dinnerShare = weekday >= 5 ? 0.66 : 0.58;
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const dinner = rng() < dinnerShare;
    const minute = dinner
      ? 1210 + gaussian(rng) * 50
      : 760 + gaussian(rng) * 35;
    if (
      periods.some(
        ([opens, closes]) => minute >= opens + 5 && minute <= closes - 20,
      )
    ) {
      return minute;
    }
  }
  const [opens, closes] = periods[Math.floor(rng() * periods.length)];
  return between(rng, opens + 5, closes - 20);
}

function roleOf(category) {
  if (/boisson/i.test(category)) return 'drink';
  if (/dessert|dolci|douceur/i.test(category)) return 'dessert';
  if (/entrée|antipasti|mezze/i.test(category)) return 'starter';
  if (/frites|à côté/i.test(category)) return 'side';
  return 'main';
}

/** Popularité d'un plat au fil de la période (0 = début, 1 = aujourd'hui). */
function popularity(product, progress) {
  let weight = product.baseWeight * (SIGNATURE_DISHES[product.name] ?? 1);
  if (WINTER_DISHES.test(product.name)) weight *= 1 + 0.6 * progress;
  return weight * (1 + product.trend * progress);
}

function addLine(lines, product, quantity) {
  const line = lines.find((item) => item.product === product);
  if (line) line.quantity += quantity;
  else lines.push({ product, quantity });
}

/** Panier d'un repas : un plat par convive, parfois entrée, accompagnement, dessert, boisson. */
function buildBasket(rng, restaurant, at, progress) {
  const orderable = restaurant.products.filter(
    (product) =>
      !product.unavailable &&
      !(product.soldOutSince && at >= product.soldOutSince),
  );
  const byRole = (role) => orderable.filter((product) => product.role === role);
  const weight = (product) => popularity(product, progress);
  const party = pickWeighted(
    rng,
    [1, 2, 3, 4],
    (size) => ({ 1: 45, 2: 35, 3: 12, 4: 8 })[size],
  );
  const lines = [];

  for (let guest = 0; guest < party; guest += 1) {
    addLine(lines, pickWeighted(rng, byRole('main'), weight), 1);
  }
  const starters = byRole('starter');
  if (starters.length > 0 && rng() < 0.35) {
    addLine(lines, pickWeighted(rng, starters, weight), Math.ceil(party / 2));
  }
  const sides = byRole('side');
  for (let guest = 0; sides.length > 0 && guest < party; guest += 1) {
    const chance = restaurant.slug === 'smash-capitole' ? 0.75 : 0.2;
    if (rng() < chance) addLine(lines, pickWeighted(rng, sides, weight), 1);
  }
  for (let guest = 0; guest < party; guest += 1) {
    if (rng() < 0.3)
      addLine(lines, pickWeighted(rng, byRole('dessert'), weight), 1);
    if (rng() < 0.5)
      addLine(lines, pickWeighted(rng, byRole('drink'), weight), 1);
  }

  const total = () =>
    lines.reduce(
      (sum, line) => sum + line.product.priceCents * line.quantity,
      0,
    );
  while (total() < restaurant.minimumOrderCents) {
    addLine(lines, pickWeighted(rng, byRole('main'), weight), 1);
  }
  return { lines, itemsCents: total() };
}

/** Options du plat : les obligatoires toujours, une option facultative de temps en temps. */
function chooseOptions(rng, product) {
  const ids = [];
  for (const option of product.options) {
    const choices = option.choices
      .filter((choice) => choice.isAvailable !== false)
      .sort(() => rng() - 0.5);
    if (option.minSelections > 0) {
      ids.push(
        ...choices.slice(0, option.minSelections).map((choice) => choice.id),
      );
    } else if (option.maxSelections > 0 && choices.length > 0 && rng() < 0.2) {
      ids.push(choices[0].id);
    }
  }
  return ids;
}

const refusal = (rng) => REFUSALS[Math.floor(rng() * REFUSALS.length)];

/** Parcours d'une commande et date prévue de chacune de ses étapes. */
function planJourney(rng, order, restaurant) {
  const steps = [];
  const at = (phase, time, extra = {}) =>
    steps.push({ phase: PHASE[phase], at: time, ...extra });
  const created = order.createdAt;
  at('create', created);

  const draw = rng();
  const firstPayment = created + between(rng, 0.4, 2.5) * MINUTE;
  if (draw < 0.015) return steps; // commande jamais payée
  if (draw < 0.035) {
    // Annulée par le client avant paiement, parfois après un refus de carte
    if (rng() < 0.5)
      at('pay', firstPayment, { outcome: 'failed', reason: refusal(rng) });
    at('cancel', firstPayment + between(rng, 1, 12) * MINUTE);
    return steps;
  }
  let paid = firstPayment;
  if (draw < 0.065) {
    at('pay', firstPayment, { outcome: 'failed', reason: refusal(rng) });
    paid = firstPayment + between(rng, 1, 5) * MINUTE;
    at('retry', paid, { outcome: 'succeeded' });
  } else {
    at('pay', firstPayment, { outcome: 'succeeded' });
  }
  order.paidAt = paid;

  const fate = rng();
  if (fate < 0.012) {
    // Rupture côté restaurant : remboursée avant préparation
    at('refund', paid + between(rng, 4, 15) * MINUTE);
    return steps;
  }
  const preparing = paid + between(rng, 1, 7) * MINUTE;
  const completed =
    preparing +
    restaurant.preparationMinutes * between(rng, 0.8, 1.45) * MINUTE;
  const claimed = completed + between(rng, 1, 9) * MINUTE;
  const departed = claimed + between(rng, 2, 6) * MINUTE;
  at('preparing', preparing);
  at('completed', completed);
  at('claim', claimed);
  at('depart', departed);
  if (fate < 0.03) {
    const failed = departed + between(rng, 15, 35) * MINUTE;
    at('finish', failed, {
      outcome: 'failed',
      reason: DELIVERY_FAILURES[Math.floor(rng() * DELIVERY_FAILURES.length)],
    });
    if (rng() < 0.85) at('refund', failed + between(rng, 10, 90) * MINUTE);
  } else {
    const delivered = departed + between(rng, 9, 28) * MINUTE;
    at('finish', delivered, { outcome: 'delivered' });
    if (fate < 0.04) at('refund', delivered + between(rng, 0.5, 20) * HOUR);
  }
  return steps;
}

function hashUnit(text) {
  let hash = 2166136261;
  for (const char of text)
    hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return ((hash >>> 0) % 10000) / 10000;
}

function planOrders({
  rng,
  uuid,
  restaurants,
  openingHours,
  days,
  now,
  client,
}) {
  const firstDay = localDay(now - (days - 1) * 24 * HOUR);
  const start = localTime(firstDay, 0);
  const orders = [];
  const couriers = new Map();

  for (const restaurant of restaurants.values()) {
    const base = DAILY_ORDERS[restaurant.slug] ?? 6;
    const week = openingHours.get(restaurant.slug) ?? new Map();
    for (const product of restaurant.products) {
      product.role = roleOf(product.category);
      product.baseWeight = 0.6 + 1.2 * hashUnit(product.name);
      product.trend = -0.3 + 0.9 * hashUnit(`${product.name}/trend`);
      if (product.soldOut)
        product.soldOutSince = now - between(rng, 10, 60) * HOUR;
    }
    const customers = customersFor(
      restaurant.slug,
      Math.round(base * days * 0.55),
      rng,
      uuid,
    );
    if (client && restaurant.slug === client.restaurantSlug) {
      customers.splice(2, 0, { ...client, weight: 0.55 });
    }
    couriers.set(
      restaurant.slug,
      Array.from({ length: 4 + Math.floor(rng() * 3) }, () => uuid()),
    );
    restaurant.franchiseUserId ??= uuid();

    for (let offset = 0; offset < days; offset += 1) {
      const day = localDay(start + offset * 24 * HOUR + 12 * HOUR);
      const weekday = isoWeekday(day);
      const periods = week.get(weekday);
      if (!periods?.length) continue;
      const progress = offset / Math.max(days - 1, 1);
      const expected =
        base *
        WEEKDAY_FACTOR[weekday] *
        (1 + 0.25 * progress) *
        between(rng, 0.8, 1.2);
      const count = Math.max(
        0,
        Math.round(expected + gaussian(rng) * Math.sqrt(expected) * 0.5),
      );

      for (let index = 0; index < count; index += 1) {
        const createdAt =
          localTime(day, orderMinute(rng, periods, weekday)) +
          Math.floor(rng() * MINUTE);
        if (createdAt > now - 2 * MINUTE) continue;
        const customer = pickWeighted(rng, customers, (item) => item.weight);
        const { lines, itemsCents } = buildBasket(
          rng,
          restaurant,
          createdAt,
          progress,
        );
        const order = {
          restaurant,
          customer,
          createdAt,
          courierId: couriers.get(restaurant.slug)[
            Math.floor(rng() * couriers.get(restaurant.slug).length)
          ],
          lines: lines.map((line) => ({
            ...line,
            choiceIds: chooseOptions(rng, line.product),
          })),
          note:
            rng() < 0.1 ? NOTES[Math.floor(rng() * NOTES.length)] : undefined,
          promotionCode: promotionFor(rng, restaurant, customer, itemsCents),
        };
        order.steps = planJourney(rng, order, restaurant).filter(
          (step) => step.at <= now,
        );
        order.scheduledAt = ceilToQuarter(
          (order.paidAt ?? createdAt) +
            (restaurant.preparationMinutes + 15) * MINUTE,
        );
        customer.orders = (customer.orders ?? 0) + 1;
        orders.push(order);
      }
    }
  }
  return orders.sort((a, b) => a.createdAt - b.createdAt);
}

function promotionFor(rng, restaurant, customer, itemsCents) {
  const draw = rng();
  if (!customer.orders && draw < 0.25 && itemsCents >= 1500)
    return 'BIENVENUE10';
  if (itemsCents >= 3000 && draw < 0.06) return 'CINQEUROS';
  if (restaurant.slug === 'le-comptoir-d-oberkampf' && draw > 0.9)
    return 'OBERKAMPF2';
  return undefined;
}

/* --------------------------------------------------------------------------- exécution -- */

function signWebhook(payload) {
  return createHmac('sha256', 'dev-webhook-secret')
    .update(payload)
    .digest('hex');
}

async function webhook(type, paymentId, reason) {
  const payload = JSON.stringify({
    id: `fake_evt_${randomUUID()}`,
    type,
    providerPaymentId: `fake_pi_${paymentId}`,
    ...(reason ? { reason } : {}),
  });
  const response = await fetch(`${KONG}/order/v1/payments/webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-fake-signature': signWebhook(payload),
    },
    body: payload,
  });
  if (!response.ok)
    throw new Error(`Webhook de paiement refusé : ${response.status}`);
}

function customerToken(order) {
  order.customer.token ??= mintToken({
    sub: order.customer.id,
    role: 'Client',
    email: order.customer.customer.email,
    firstName: order.customer.customer.firstName,
    lastName: order.customer.customer.lastName,
  });
  return order.customer.token;
}

function franchiseToken(restaurant) {
  restaurant.franchiseToken ??= mintToken({
    sub: restaurant.franchiseUserId,
    role: 'Franchise',
    email: `franchise.${restaurant.slug}@goodfood.local`,
    firstName: 'Équipe',
    lastName: restaurant.name,
    restaurantId: restaurant.id,
  });
  return restaurant.franchiseToken;
}

const courierTokens = new Map();
function courierToken(courierId) {
  if (!courierTokens.has(courierId)) {
    courierTokens.set(
      courierId,
      mintToken({
        sub: courierId,
        role: 'Courier',
        email: `livreur.${courierId.slice(0, 8)}@goodfood.local`,
        firstName: 'Livreur',
        lastName: courierId.slice(0, 8),
      }),
    );
  }
  return courierTokens.get(courierId);
}

async function createOrder(order) {
  const token = customerToken(order);
  await http('DELETE', '/order/v1/cart', { token, expected: [200, 204, 404] });
  for (const line of order.lines) {
    await http('POST', '/order/v1/cart/items', {
      token,
      body: {
        restaurantId: order.restaurant.id,
        productId: line.product.id,
        quantity: line.quantity,
        choiceIds: line.choiceIds,
      },
    });
  }
  const body = {
    customer: order.customer.customer,
    shippingAddress: order.customer.shippingAddress,
    ...(order.note ? { note: order.note } : {}),
  };
  try {
    const { data } = await http('POST', '/order/v1/orders', {
      token,
      body: {
        ...body,
        ...(order.promotionCode ? { promotionCode: order.promotionCode } : {}),
      },
    });
    return data;
  } catch (error) {
    if (!order.promotionCode || error.status !== 422) throw error;
    // Code promo refusé (déjà utilisé, montant…) : le client commande sans
    const { data } = await http('POST', '/order/v1/orders', { token, body });
    return data;
  }
}

const ACTIONS = {
  async create(order) {
    const created = await createOrder(order);
    order.id = created.id;
  },
  async pay(order, step) {
    const { data: payment } = await http(
      'POST',
      `/order/v1/orders/${order.id}/payments`,
      {
        token: customerToken(order),
      },
    );
    await webhook(
      step.outcome === 'failed' ? 'payment.failed' : 'payment.succeeded',
      payment.id,
      step.reason,
    );
  },
  async retry(order, step) {
    await ACTIONS.pay(order, step);
  },
  async cancel(order) {
    await http('POST', `/order/v1/orders/${order.id}/cancel`, {
      token: customerToken(order),
    });
  },
  async preparing(order) {
    await setOrderStatus(order, 'preparing');
  },
  async completed(order) {
    await setOrderStatus(order, 'completed');
  },
  async claim(order) {
    const { data: delivery } = await http(
      'GET',
      `/delivery/v1/orders/${order.id}/delivery`,
      {
        token: customerToken(order),
      },
    );
    order.deliveryId = delivery.id;
    await http('POST', `/delivery/v1/deliveries/${delivery.id}/claim`, {
      token: courierToken(order.courierId),
    });
  },
  async depart(order) {
    await http('POST', `/delivery/v1/deliveries/${order.deliveryId}/status`, {
      token: courierToken(order.courierId),
      body: { status: 'in_delivery' },
    });
  },
  async finish(order, step) {
    await http('POST', `/delivery/v1/deliveries/${order.deliveryId}/status`, {
      token: courierToken(order.courierId),
      body:
        step.outcome === 'failed'
          ? { status: 'failed', reason: step.reason }
          : { status: 'delivered' },
    });
  },
  async refund(order, _step, adminToken) {
    await http('POST', `/order/v1/back-office/orders/${order.id}/refund`, {
      token: adminToken,
    });
  },
};

function setOrderStatus(order, status) {
  return http(
    'PATCH',
    `/order/v1/back-office/restaurants/${order.restaurant.id}/orders/${order.id}/status`,
    { token: franchiseToken(order.restaurant), body: { status } },
  );
}

/** Attend que les événements publiés aient été traités par la Livraison et le Reporting. */
async function waitForBus(phase) {
  const deadline = Date.now() + 10 * MINUTE;
  let previous = '';
  let stable = 0;
  while (Date.now() < deadline) {
    const order = JSON.parse(
      mongo(
        'order',
        'print(JSON.stringify([db.order_events.countDocuments(), db.order_events.countDocuments({ publishedAt: null }), db.orders.countDocuments()]))',
      ),
    );
    const delivery = JSON.parse(
      mongo(
        'delivery',
        'print(JSON.stringify([db.delivery_events.countDocuments(), db.delivery_events.countDocuments({ publishedAt: null }), db.deliveries.countDocuments()]))',
      ),
    );
    const processed = Number(
      mongo('reporting', 'print(db.processed_events.countDocuments())'),
    );
    const drained =
      order[1] === 0 &&
      delivery[1] === 0 &&
      processed === order[0] + delivery[0] &&
      (phase !== 'create' || delivery[2] === order[2]);
    const signature = JSON.stringify([order, delivery, processed]);
    stable = drained && signature === previous ? stable + 1 : 0;
    if (stable >= 1) return;
    previous = signature;
    await sleep(1500);
  }
  console.log(
    `  ⚠ bus d'événements encore occupé après l'étape ${phase}, on continue`,
  );
}

async function runPhase(phase, orders, adminToken) {
  const index = PHASE[phase];
  const tasks = orders
    .filter((order) => (index === 0 || order.id) && !order.failed)
    .map((order) => ({
      order,
      step: order.steps.find((item) => item.phase === index),
    }))
    .filter(({ step }) => step);
  if (tasks.length === 0) return;

  let done = 0;
  let failures = 0;
  const run = async ({ order, step }) => {
    step.realAt = Date.now();
    try {
      await ACTIONS[phase](order, step, adminToken);
    } catch (error) {
      failures += 1;
      order.failed = true;
      if (failures <= 5)
        console.log(
          `\n  ⚠ ${phase} ${order.restaurant.name} : ${error.message.slice(0, 300)}`,
        );
    }
    done += 1;
    if (done % 100 === 0)
      process.stdout.write(`\r  ${phase.padEnd(10)} ${done}/${tasks.length}`);
  };

  if (phase === 'create') {
    // Le panier est propre à chaque client : ses commandes passent l'une après l'autre
    const byCustomer = new Map();
    for (const task of tasks) {
      const list = byCustomer.get(task.order.customer.id) ?? [];
      list.push(task);
      byCustomer.set(task.order.customer.id, list);
    }
    await pool([...byCustomer.values()], CONCURRENCY, async (list) => {
      for (const task of list) await run(task);
    });
  } else {
    await pool(tasks, CONCURRENCY, run);
  }
  process.stdout.write(
    `\r  ${phase.padEnd(10)} ${done}/${tasks.length}${failures ? ` (${failures} en échec)` : ''}\n`,
  );
  await waitForBus(phase);
}

/* ------------------------------------------------------------------------- datation -- */

function orderNumberDate(time) {
  const day = new Date(time);
  return `${day.getUTCFullYear()}${String(day.getUTCMonth() + 1).padStart(2, '0')}${String(day.getUTCDate()).padStart(2, '0')}`;
}

function remapDates(orders, phaseStarts) {
  const plan = { phases: phaseStarts, orders: {}, numbers: {}, schedule: {} };
  for (const order of orders.filter((item) => item.id)) {
    plan.orders[order.id] = order.steps
      .filter((step) => step.realAt)
      .map((step) => [step.phase, step.realAt, step.at]);
    plan.numbers[order.id] = orderNumberDate(order.createdAt);
    plan.schedule[order.id] = order.scheduledAt;
  }
  const file = join(tmpdir(), `goodfood-remap-${process.pid}.json`);
  writeFileSync(file, JSON.stringify(plan));
  const script = join(ROOT, 'scripts', 'seed', 'remap.js');
  for (const service of ['order', 'delivery', 'reporting']) {
    docker(['cp', file, `${service}-db:/tmp/goodfood-remap.json`], undefined, {
      quiet: true,
    });
    docker(['cp', script, `${service}-db:/tmp/goodfood-remap.js`], undefined, {
      quiet: true,
    });
    const output = docker([
      'exec',
      '-T',
      `${service}-db`,
      'mongosh',
      '--quiet',
      '--norc',
      service,
      '--file',
      '/tmp/goodfood-remap.js',
    ]);
    console.log(`  ${service} : ${output.trim().split('\n').join(', ')}`);
  }
}

/* ------------------------------------------------------------------------------ main -- */

/** Vide l'activité (commandes, livraisons, statistiques) avant de rejouer l'historique. */
function resetActivity() {
  mongo(
    'order',
    ['orders', 'order_payments', 'order_events', 'order_audit_logs', 'carts']
      .map((name) => `db.${name}.deleteMany({});`)
      .join(' '),
  );
  mongo(
    'delivery',
    ['deliveries', 'delivery_events', 'courier_positions']
      .map((name) => `db.${name}.deleteMany({});`)
      .join(' '),
  );
  mongo(
    'reporting',
    ['order_activity', 'processed_events']
      .map((name) => `db.${name}.deleteMany({});`)
      .join(' '),
  );
}

async function loadOptions(restaurants) {
  const products = [...restaurants.values()].flatMap((restaurant) =>
    restaurant.products.map((product) => ({ restaurant, product })),
  );
  await pool(products, CONCURRENCY, async ({ restaurant, product }) => {
    const { data } = await http(
      'GET',
      `/catalogue/v1/restaurants/${restaurant.slug}/products/${product.id}`,
    );
    product.options = data.options ?? [];
  });
}

export async function seedHistory({
  restaurants,
  openingHours,
  adminId,
  franchise,
  client,
  days,
  seed,
}) {
  const now = Date.now();
  const rng = createRng(seed);
  const uuid = uuidFrom(rng);
  const adminToken = mintToken({
    sub: adminId,
    role: 'Admin',
    email: 'admin@goodfood.local',
    firstName: 'Alex',
    lastName: 'Martin',
  });
  const franchiseRestaurant = [...restaurants.values()].find(
    (item) => item.id === franchise.restaurantId,
  );
  if (franchiseRestaurant)
    franchiseRestaurant.franchiseUserId = franchise.userId;

  await loadOptions(restaurants);
  const orders = planOrders({
    rng,
    uuid,
    restaurants,
    openingHours,
    days,
    now,
    client,
  });
  const customers = new Set(orders.map((order) => order.customer.id)).size;
  console.log(
    `  ${orders.length} commandes de ${customers} clients sur ${days} jours`,
  );

  resetActivity();
  const phaseStarts = [];
  for (const phase of PHASES) {
    phaseStarts.push(Date.now());
    await runPhase(phase, orders, adminToken);
  }

  remapDates(orders, phaseStarts);
  mongo('order', 'db.carts.deleteMany({})');
  const failed = orders.filter((order) => order.failed).length;
  if (failed > 0)
    console.log(`  ${failed} commandes n'ont pas pu suivre tout leur parcours`);
}
