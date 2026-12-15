// Datation de l'historique de démonstration (mongosh, lancé par scripts/seed/history.mjs).
//
// /tmp/goodfood-remap.json donne le début réel de chaque étape du seed (phases) et, pour
// chaque commande, ses étapes jouées [étape, instant réel, instant voulu]. Toute date liée à
// la commande (champ Date ou chaîne ISO 8601) est rattachée à l'étape pendant laquelle elle a
// été écrite, puis ramenée à l'instant voulu de cette étape, au même écart près. Le numéro de
// commande (GF-AAAAMMJJ-…) prend la date voulue et le créneau de livraison est recalculé.
// Seuls les champs modifiés sont réécrits ($set), pour garder les types des autres valeurs.

/* global db, fs, print */

const plan = JSON.parse(fs.readFileSync('/tmp/goodfood-remap.json', 'utf8'));
const phases = plan.phases;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
const ORDER_NUMBER = /GF-\d{8}-/;
const MAX_OFFSET = 2 * 60 * 1000;

function phaseOf(time) {
  let phase = 0;
  for (let index = 0; index < phases.length; index += 1) {
    if (time >= phases[index] - 500) phase = index;
  }
  return phase;
}

function remapTime(orderId, time) {
  const steps = plan.orders[orderId];
  if (!steps || steps.length === 0) return null;
  const phase = phaseOf(time);
  let step = steps[0];
  for (const candidate of steps) if (candidate[0] <= phase) step = candidate;
  const offset = Math.min(Math.max(time - step[1], 0), MAX_OFFSET);
  return step[2] + offset;
}

function isPlainObject(value) {
  // Documents BSON : objets simples (les Long, UUID… portent _bsontype)
  return (
    value !== null &&
    typeof value === 'object' &&
    !value._bsontype &&
    value.constructor !== undefined &&
    value.constructor.name === 'Object'
  );
}

function collect(orderId, value, path, changes) {
  if (path === 'scheduledAt' && plan.schedule[orderId]) {
    changes[path] = new Date(plan.schedule[orderId]);
    return;
  }
  if (value instanceof Date) {
    const time = remapTime(orderId, value.getTime());
    if (time !== null) changes[path] = new Date(time);
    return;
  }
  if (typeof value === 'string') {
    let next = value;
    if (ISO_DATE.test(next)) {
      const time = remapTime(orderId, Date.parse(next));
      if (time !== null) next = new Date(time).toISOString();
    }
    if (plan.numbers[orderId])
      next = next.replace(ORDER_NUMBER, `GF-${plan.numbers[orderId]}-`);
    if (next !== value) changes[path] = next;
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) =>
      collect(orderId, item, `${path}.${index}`, changes),
    );
    return;
  }
  if (isPlainObject(value)) {
    for (const [key, item] of Object.entries(value)) {
      if (!path && key === '_id') continue;
      collect(orderId, item, path ? `${path}.${key}` : key, changes);
    }
  }
}

function remapCollection(name, orderIdOf) {
  let operations = [];
  let updated = 0;
  const flush = () => {
    if (operations.length > 0)
      db[name].bulkWrite(operations, { ordered: false });
    updated += operations.length;
    operations = [];
  };
  db[name].find().forEach((doc) => {
    const orderId = orderIdOf(doc);
    if (!orderId || !plan.orders[orderId]) return;
    const changes = {};
    collect(orderId, doc, '', changes);
    if (Object.keys(changes).length > 0) {
      operations.push({
        updateOne: { filter: { _id: doc._id }, update: { $set: changes } },
      });
    }
    if (operations.length >= 500) flush();
  });
  flush();
  print(`${name} ${updated}`);
}

const COLLECTIONS = {
  order: {
    orders: (doc) => doc._id,
    order_payments: (doc) => doc.orderId,
    order_events: (doc) => doc.orderId,
    order_audit_logs: (doc) => doc.orderId,
  },
  delivery: {
    deliveries: (doc) => doc.orderId,
    delivery_events: (doc) => doc.payload && doc.payload.orderId,
  },
  reporting: {
    order_activity: (doc) => doc._id,
  },
};

for (const [name, orderIdOf] of Object.entries(
  COLLECTIONS[db.getName()] || {},
)) {
  remapCollection(name, orderIdOf);
}
