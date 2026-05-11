// db.js

const crypto = require("node:crypto");
const Database = require("better-sqlite3");
const path = require("node:path");

const dbPath = path.join(process.cwd(), "pos.db");

const db = new Database(dbPath);

// Enable foreign keys
db.pragma("foreign_keys = ON");

// Safe timestamp (milliseconds)
const NOW = `CAST((julianday('now') - 2440587.5) * 86400000 AS INTEGER)`;

// Safer column migration
const addColumnIfMissing = (table, column, definition) => {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all();
  const exists = columns.some((c) => c.name === column);

  if (!exists) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
};

const dropColumnIfExists = (table, column) => {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all();
  const exists = columns.some((c) => c.name === column);

  if (exists) {
    db.exec(`ALTER TABLE ${table} DROP COLUMN ${column}`);
  }
};

const now = () => Date.now();

// Wrap schema in transaction
db.transaction(() => {

  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      sku TEXT,
      name TEXT NOT NULL,
      price REAL NOT NULL DEFAULT 0,
      cost REAL NOT NULL DEFAULT 0,
      category TEXT NOT NULL DEFAULT '',
      stock INTEGER NOT NULL DEFAULT 0,
      reorder INTEGER NOT NULL DEFAULT 0,
      emoji TEXT NOT NULL DEFAULT '',
      image TEXT NOT NULL DEFAULT '',
      updated_at INTEGER NOT NULL DEFAULT (${NOW}),
      synced INTEGER NOT NULL DEFAULT 0 CHECK (synced IN (0, 1))
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      emoji TEXT NOT NULL DEFAULT '',
      products INTEGER NOT NULL DEFAULT 0,
      revenue REAL NOT NULL DEFAULT 0,
      color TEXT NOT NULL DEFAULT '',
      updated_at INTEGER NOT NULL DEFAULT (${NOW}),
      synced INTEGER NOT NULL DEFAULT 0 CHECK (synced IN (0, 1))
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      customer TEXT NOT NULL DEFAULT 'Walk-in',
      items INTEGER NOT NULL DEFAULT 0,
      subtotal REAL NOT NULL DEFAULT 0,
      discount REAL NOT NULL DEFAULT 0,
      tax REAL NOT NULL DEFAULT 0,
      total REAL NOT NULL DEFAULT 0,
      payment TEXT NOT NULL CHECK (payment IN ('Cash', 'POS', 'Transfer')),
      status TEXT NOT NULL CHECK (status IN ('completed', 'pending', 'refunded', 'cancelled')),
      cashier TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL DEFAULT (${NOW}),
      updated_at INTEGER NOT NULL DEFAULT (${NOW}),
      synced INTEGER NOT NULL DEFAULT 0 CHECK (synced IN (0, 1))
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS order_lines (
      order_id TEXT NOT NULL,
      id TEXT NOT NULL,
      name TEXT NOT NULL,
      price REAL NOT NULL DEFAULT 0,
      qty INTEGER NOT NULL DEFAULT 1,
      emoji TEXT NOT NULL DEFAULT '',
      updated_at INTEGER NOT NULL DEFAULT (${NOW}),
      synced INTEGER NOT NULL DEFAULT 0 CHECK (synced IN (0, 1)),
      PRIMARY KEY (order_id, id),
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      username TEXT PRIMARY KEY,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'sales')),
      updated_at INTEGER NOT NULL DEFAULT (${NOW}),
      synced INTEGER NOT NULL DEFAULT 0 CHECK (synced IN (0, 1))
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      tier TEXT NOT NULL DEFAULT 'Regular' CHECK (tier IN ('VIP', 'Loyal', 'Regular', 'New')),
      visits INTEGER NOT NULL DEFAULT 0,
      spent REAL NOT NULL DEFAULT 0,
      updated_at INTEGER NOT NULL DEFAULT (${NOW}),
      synced INTEGER NOT NULL DEFAULT 0 CHECK (synced IN (0, 1))
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      id TEXT PRIMARY KEY,
      store_name TEXT NOT NULL DEFAULT '',
      store_address TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      currency_type TEXT NOT NULL DEFAULT 'USD',
      tax_rate REAL NOT NULL DEFAULT 0,
      receipt_footer TEXT NOT NULL DEFAULT '',
      notify_low_stock INTEGER NOT NULL DEFAULT 1 CHECK (notify_low_stock IN (0, 1)),
      notify_orders INTEGER NOT NULL DEFAULT 1 CHECK (notify_orders IN (0, 1)),
      print_auto INTEGER NOT NULL DEFAULT 0 CHECK (print_auto IN (0, 1)),
      accept_card INTEGER NOT NULL DEFAULT 1 CHECK (accept_card IN (0, 1)),
      accept_pos INTEGER NOT NULL DEFAULT 1 CHECK (accept_pos IN (0, 1)),
      accept_transfer INTEGER NOT NULL DEFAULT 1 CHECK (accept_transfer IN (0, 1)),
      updated_at INTEGER NOT NULL DEFAULT (${NOW}),
      synced INTEGER NOT NULL DEFAULT 0 CHECK (synced IN (0, 1))
    )
  `)

  db.exec("INSERT OR IGNORE INTO settings (id) VALUES ('default')");

})();

// Migrations (safe additions)
addColumnIfMissing("products", "sku", "TEXT");
addColumnIfMissing("products", "cost", "REAL NOT NULL DEFAULT 0");
addColumnIfMissing("products", "category", "TEXT NOT NULL DEFAULT ''");
addColumnIfMissing("products", "reorder", "INTEGER NOT NULL DEFAULT 0");
addColumnIfMissing("products", "emoji", "TEXT NOT NULL DEFAULT ''");
addColumnIfMissing("products", "image", "TEXT NOT NULL DEFAULT ''");
addColumnIfMissing("products", "updated_at", `INTEGER NOT NULL DEFAULT (${NOW})`);
addColumnIfMissing("products", "synced", "INTEGER NOT NULL DEFAULT 0 CHECK (synced IN (0, 1))");
addColumnIfMissing("settings", "currency_type", "TEXT NOT NULL DEFAULT 'USD'");
addColumnIfMissing("settings", "store_address", "TEXT NOT NULL DEFAULT ''");
addColumnIfMissing("settings", "email", "TEXT NOT NULL DEFAULT ''");
addColumnIfMissing("settings", "phone", "TEXT NOT NULL DEFAULT ''");
addColumnIfMissing("settings", "accept_card", "INTEGER NOT NULL DEFAULT 1 CHECK (accept_card IN (0, 1))");
addColumnIfMissing("settings", "accept_pos", "INTEGER NOT NULL DEFAULT 1 CHECK (accept_pos IN (0, 1))");
addColumnIfMissing("settings", "accept_transfer", "INTEGER NOT NULL DEFAULT 1 CHECK (accept_transfer IN (0, 1))");
dropColumnIfExists("settings", "accept_cash");
dropColumnIfExists("settings", "accept_mobile");

// Indexes
db.exec(`
  CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
  CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
  CREATE INDEX IF NOT EXISTS idx_order_lines_order_id ON order_lines(order_id);
  CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
  CREATE INDEX IF NOT EXISTS idx_customers_tier ON customers(tier);

  CREATE INDEX IF NOT EXISTS idx_unsynced_products ON products(synced, updated_at);
  CREATE INDEX IF NOT EXISTS idx_unsynced_categories ON categories(synced, updated_at);
  CREATE INDEX IF NOT EXISTS idx_unsynced_orders ON orders(synced, updated_at);
  CREATE INDEX IF NOT EXISTS idx_unsynced_order_lines ON order_lines(synced, updated_at);
  CREATE INDEX IF NOT EXISTS idx_unsynced_users ON users(synced, updated_at);
  CREATE INDEX IF NOT EXISTS idx_unsynced_customers ON customers(synced, updated_at);
  CREATE INDEX IF NOT EXISTS idx_unsynced_settings ON settings(synced, updated_at);
`);

const TABLES = {
  products: {
    idColumn: "id",
    columns: ["id", "sku", "name", "price", "cost", "category", "stock", "reorder", "emoji", "image", "updated_at", "synced"],
    writable: ["id", "sku", "name", "price", "cost", "category", "stock", "reorder", "emoji", "image"],
    orderBy: "name COLLATE NOCASE ASC",
  },
  categories: {
    idColumn: "id",
    columns: ["id", "name", "emoji", "products", "revenue", "color", "updated_at", "synced"],
    writable: ["id", "name", "emoji", "products", "revenue", "color"],
    orderBy: "name COLLATE NOCASE ASC",
  },
  users: {
    idColumn: "username",
    columns: ["username", "password", "name", "role", "updated_at", "synced"],
    writable: ["username", "password", "name", "role"],
    orderBy: "name COLLATE NOCASE ASC",
  },
  customers: {
    idColumn: "id",
    columns: ["id", "name", "email", "phone", "tier", "visits", "spent", "updated_at", "synced"],
    writable: ["id", "name", "email", "phone", "tier", "visits", "spent"],
    orderBy: "tier DESC, spent DESC, name COLLATE NOCASE ASC",
  },
  settings: {
    idColumn: "id",
    columns: [
      "id",
      "store_name",
      "store_address",
      "email",
      "phone",
      "currency_type",
      "tax_rate",
      "receipt_footer",
      "notify_low_stock",
      "notify_orders",
      "print_auto",
      "accept_card",
      "accept_pos",
      "accept_transfer",
      "updated_at",
      "synced",
    ],
    writable: [
      "id",
      "store_name",
      "store_address",
      "email",
      "phone",
      "currency_type",
      "tax_rate",
      "receipt_footer",
      "notify_low_stock",
      "notify_orders",
      "print_auto",
      "accept_card",
      "accept_pos",
      "accept_transfer",
    ],
    orderBy: "id ASC",
  },
};

const SYNC_TABLES = {
  ...TABLES,
  customers: TABLES.customers,
  orders: {
    idColumn: "id",
    columns: [
      "id",
      "customer",
      "items",
      "subtotal",
      "discount",
      "tax",
      "total",
      "payment",
      "status",
      "cashier",
      "created_at",
      "updated_at",
      "synced",
    ],
    orderBy: "updated_at ASC",
  },
  order_lines: {
    idColumn: ["order_id", "id"],
    columns: ["order_id", "id", "name", "price", "qty", "emoji", "updated_at", "synced"],
    orderBy: "updated_at ASC",
  },
};

const getTableConfig = (table) => {
  const config = TABLES[table];
  if (!config) {
    throw new Error(`Unsupported CRUD table: ${table}`);
  }
  return config;
};

const getSyncTableConfig = (table) => {
  const config = SYNC_TABLES[table];
  if (!config) {
    throw new Error(`Unsupported sync table: ${table}`);
  }
  return config;
};

const makeId = () => crypto.randomUUID();

const normalizeNumber = (value, fallback = 0) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
};

const normalizeInteger = (value, fallback = 0) => Math.trunc(normalizeNumber(value, fallback));

const normalizeTimestamp = (value, fallback = 0) => {
  if (typeof value === "string") {
    const ms = Date.parse(value);
    if (!Number.isNaN(ms)) {
      return Math.trunc(ms);
    }
  }
  return normalizeInteger(value, fallback);
};

const normalizeProduct = (data, existing = {}) => ({
  ...existing,
  ...data,
  id: data.id || existing.id || makeId("prd"),
  sku: data.sku ?? existing.sku ?? "",
  name: String(data.name ?? existing.name ?? "").trim(),
  price: normalizeNumber(data.price ?? existing.price),
  cost: normalizeNumber(data.cost ?? existing.cost),
  category: String(data.category ?? existing.category ?? "").trim(),
  stock: normalizeInteger(data.stock ?? existing.stock),
  reorder: normalizeInteger(data.reorder ?? existing.reorder),
  emoji: String(data.emoji ?? existing.emoji ?? "").trim(),
  image: String(data.image ?? existing.image ?? "").trim(),
});

const normalizeBooleanFlag = (value, fallback = 0) => {
  if (value === undefined || value === null) return fallback;
  return value === true || value === 1 || value === "1" ? 1 : 0;
};

const normalizeSettings = (data, existing = {}) => ({
  ...existing,
  ...data,
  id: data.id || existing.id || makeId("sets"),
  store_name: String(data.store_name ?? existing.store_name ?? "").trim(),
  store_address: String(data.store_address ?? existing.store_address ?? "").trim(),
  email: String(data.email ?? existing.email ?? "").trim(),
  phone: String(data.phone ?? existing.phone ?? "").trim(),
  currency_type: String(data.currency_type ?? existing.currency_type ?? "USD").trim().toUpperCase() || "USD",
  tax_rate: normalizeNumber(data.tax_rate ?? existing.tax_rate),
  receipt_footer: String(data.receipt_footer ?? existing.receipt_footer ?? "").trim(),
  notify_low_stock: normalizeBooleanFlag(data.notify_low_stock, existing.notify_low_stock ?? 1),
  notify_orders: normalizeBooleanFlag(data.notify_orders, existing.notify_orders ?? 1),
  print_auto: normalizeBooleanFlag(data.print_auto, existing.print_auto ?? 0),
  accept_card: normalizeBooleanFlag(data.accept_card, existing.accept_card ?? 1),
  accept_pos: normalizeBooleanFlag(data.accept_pos, existing.accept_pos ?? 1),
  accept_transfer: normalizeBooleanFlag(data.accept_transfer, existing.accept_transfer ?? 1),
});

const normalizeData = (table, data, existing = {}) => {
  if (table === "products") {
    const product = normalizeProduct(data, existing);
    if (!product.name) {
      throw new Error("Product name is required");
    }
    return product;
  }

  if (table === "settings") {
    return normalizeSettings(data, existing);
  }

  return { ...existing, ...data };
};

const pickWritable = (config, data) => {
  const values = {};
  for (const column of config.writable) {
    if (Object.prototype.hasOwnProperty.call(data, column)) {
      values[column] = data[column];
    }
  }
  return values;
};

const selectColumns = (config) => config.columns.join(", ");

const create = (table, data) => {
  const config = getTableConfig(table);
  const normalized = normalizeData(table, data);
  const row = {
    ...pickWritable(config, normalized),
    updated_at: now(),
    synced: 0,
  };

  if (!row[config.idColumn]) {
    row[config.idColumn] = makeId(table.slice(0, -1) || table);
  }

  const columns = Object.keys(row);
  const placeholders = columns.map((column) => `@${column}`);

  db.prepare(`
    INSERT INTO ${table} (${columns.join(", ")})
    VALUES (${placeholders.join(", ")})
  `).run(row);

  return get(table, row[config.idColumn]);
};

const list = (table) => {
  const config = getTableConfig(table);
  return db.prepare(`
    SELECT ${selectColumns(config)}
    FROM ${table}
    ORDER BY ${config.orderBy}
  `).all();
};

const get = (table, id) => {
  const config = getTableConfig(table);
  return db.prepare(`
    SELECT ${selectColumns(config)}
    FROM ${table}
    WHERE ${config.idColumn} = ?
  `).get(id) || null;
};

const update = (table, id, patch) => {
  const config = getTableConfig(table);
  let existing = get(table, id);
  
  if (!existing) {
    // For settings, create the record if it doesn't exist
    if (table === 'settings' && id === 'default') {
      return create(table, { id, ...patch });
    }
    return null;
  }

  const normalized = normalizeData(table, patch, existing);
  const row = {
    ...pickWritable(config, normalized),
    updated_at: now(),
    synced: 0,
  };

  delete row[config.idColumn];

  const assignments = Object.keys(row).map((column) => `${column} = @${column}`);
  if (assignments.length === 0) return existing;

  db.prepare(`
    UPDATE ${table}
    SET ${assignments.join(", ")}
    WHERE ${config.idColumn} = @__id
  `).run({ ...row, __id: id });

  return get(table, id);
};

const remove = (table, id) => {
  const config = getTableConfig(table);
  const result = db.prepare(`DELETE FROM ${table} WHERE ${config.idColumn} = ?`).run(id);
  return { ok: result.changes > 0 };
};

const getOrderLines = (orderId) =>
  db.prepare(`
    SELECT id, name, price, qty, emoji
    FROM order_lines
    WHERE order_id = ?
    ORDER BY rowid ASC
  `).all(orderId);

const toOrder = (row) => {
  if (!row) return null;

  return {
    ...row,
    lines: getOrderLines(row.id),
    date: new Date(row.created_at).toISOString(),
  };
};

const listOrders = () =>
  db.prepare(`
    SELECT id, customer, items, subtotal, discount, tax, total, payment, status, cashier, created_at, updated_at, synced
    FROM orders
    ORDER BY created_at DESC
  `).all().map(toOrder);

const getOrder = (id) => {
  const row = db.prepare(`
    SELECT id, customer, items, subtotal, discount, tax, total, payment, status, cashier, created_at, updated_at, synced
    FROM orders
    WHERE id = ?
  `).get(id);

  return toOrder(row);
};

const normalizeOrder = (order, existing = {}) => {
  const rawCreatedAt = order.created_at ?? existing.created_at ?? (order.date ? new Date(order.date).getTime() : now());
  const createdAt = normalizeTimestamp(rawCreatedAt, now());
  const lines = Array.isArray(order.lines)
    ? order.lines
    : Array.isArray(order.order_lines)
    ? order.order_lines
    : existing.lines ?? [];

  return {
    id: order.id || existing.id || makeId("ord"),
    customer: String(order.customer ?? existing.customer ?? "Walk-in").trim() || "Walk-in",
    items: normalizeInteger(order.items ?? existing.items ?? lines.reduce((sum, line) => sum + normalizeInteger(line.qty, 1), 0)),
    lines,
    subtotal: normalizeNumber(order.subtotal ?? existing.subtotal),
    discount: normalizeNumber(order.discount ?? existing.discount),
    tax: normalizeNumber(order.tax ?? existing.tax),
    total: normalizeNumber(order.total ?? existing.total),
    payment: order.payment ?? existing.payment ?? "Cash",
    status: order.status ?? existing.status ?? "completed",
    cashier: String(order.cashier ?? existing.cashier ?? "").trim(),
    created_at: Number.isFinite(createdAt) ? createdAt : now(),
  };
};

const createOrder = (order) => {
  const normalized = normalizeOrder(order);
  const timestamp = now();

  db.transaction(() => {
    db.prepare(`
      INSERT INTO orders (
        id, customer, items, subtotal, discount, tax, total, payment, status, cashier, created_at, updated_at, synced
      )
      VALUES (
        @id, @customer, @items, @subtotal, @discount, @tax, @total, @payment, @status, @cashier, @created_at, @updated_at, 0
      )
    `).run({ ...normalized, updated_at: timestamp });

    replaceOrderLines(normalized.id, normalized.lines);
  })();

  return getOrder(normalized.id);
};

const updateOrder = (id, patch) => {
  const existing = getOrder(id);
  if (!existing) return null;

  const normalized = normalizeOrder(patch, existing);
  const timestamp = now();

  db.transaction(() => {
    db.prepare(`
      UPDATE orders
      SET customer = @customer,
          items = @items,
          subtotal = @subtotal,
          discount = @discount,
          tax = @tax,
          total = @total,
          payment = @payment,
          status = @status,
          cashier = @cashier,
          updated_at = @updated_at,
          synced = 0
      WHERE id = @id
    `).run({ ...normalized, id, updated_at: timestamp });

    if (Object.prototype.hasOwnProperty.call(patch, "lines")) {
      replaceOrderLines(id, normalized.lines);
    }
  })();

  return getOrder(id);
};

const removeOrder = (id) => {
  const result = db.prepare("DELETE FROM orders WHERE id = ?").run(id);
  return { ok: result.changes > 0 };
};

const listUnsynced = (table) => {
  const config = getSyncTableConfig(table);
  return db.prepare(`
    SELECT ${selectColumns(config)}
    FROM ${table}
    WHERE synced = 0
    ORDER BY ${config.orderBy}
  `).all();
};

const markSynced = (table, ids) => {
  const config = getSyncTableConfig(table);
  if (!Array.isArray(ids) || ids.length === 0) {
    return { ok: true, changes: 0 };
  }

  const markSyncedStatement =
    table === "order_lines"
      ? db.prepare(`
          UPDATE order_lines
          SET synced = 1
          WHERE order_id = @order_id AND id = @id
        `)
      : db.prepare(`
          UPDATE ${table}
          SET synced = 1
          WHERE ${config.idColumn} = ?
        `);

  const changes = db.transaction((records) => {
    let count = 0;
    for (const id of records) {
      if (table === "order_lines") {
        count += markSyncedStatement.run(id).changes;
      } else {
        count += markSyncedStatement.run(id).changes;
      }
    }
    return count;
  })(ids);

  return { ok: true, changes };
};

const buildInsertSyncRow = (table, data) => {
  const config = getTableConfig(table);
  const normalized = normalizeData(table, data);
  const row = {
    ...pickWritable(config, normalized),
    updated_at: normalizeTimestamp(data.updated_at, now()),
    synced: 1,
  };

  if (!row[config.idColumn]) {
    row[config.idColumn] = makeId(table.slice(0, -1) || table);
  }

  const columns = Object.keys(row);
  const placeholders = columns.map((column) => `@${column}`);

  db.prepare(`
    INSERT INTO ${table} (${columns.join(", ")})
    VALUES (${placeholders.join(", ")})
  `).run(row);
  return get(table, row[config.idColumn]);
};

const updateSyncRow = (table, id, data) => {
  const config = getTableConfig(table);
  const existing = get(table, id);
  if (!existing) return null;

  const normalized = normalizeData(table, data, existing);
  const row = {
    ...pickWritable(config, normalized),
    updated_at: normalizeTimestamp(data.updated_at, existing.updated_at),
    synced: 1,
  };
  delete row[config.idColumn];

  const assignments = Object.keys(row).map((column) => `${column} = @${column}`);
  if (assignments.length === 0) return existing;

  db.prepare(`
    UPDATE ${table}
    SET ${assignments.join(", ")}
    WHERE ${config.idColumn} = @__id
  `).run({ ...row, __id: id });

  return get(table, id);
};

const upsertSyncRecord = (table, data) => {
  const config = getTableConfig(table);
  const id = data[config.idColumn];
  if (!id) {
    return buildInsertSyncRow(table, data);
  }

  const existing = get(table, id);
  if (!existing) {
    return buildInsertSyncRow(table, data);
  }

  const incomingUpdated = normalizeTimestamp(data.updated_at, now());
  if (incomingUpdated <= existing.updated_at) {
    return existing;
  }
  return updateSyncRow(table, id, data);
};

const upsertSyncOrder = (order) => {
  const normalized = normalizeOrder(order);
  const existing = getOrder(normalized.id);
  const timestamp = normalizeInteger(order.updated_at ?? normalized.updated_at, now());

  if (existing && timestamp <= existing.updated_at) {
    return existing;
  }

  db.transaction(() => {
    if (existing) {
      db.prepare(`
        UPDATE orders
        SET customer = @customer,
            items = @items,
            subtotal = @subtotal,
            discount = @discount,
            tax = @tax,
            total = @total,
            payment = @payment,
            status = @status,
            cashier = @cashier,
            updated_at = @updated_at,
            synced = 1
        WHERE id = @id
      `).run({ ...normalized, updated_at: timestamp });
    } else {
      db.prepare(`
        INSERT INTO orders (
          id, customer, items, subtotal, discount, tax, total, payment, status, cashier, created_at, updated_at, synced
        ) VALUES (
          @id, @customer, @items, @subtotal, @discount, @tax, @total, @payment, @status, @cashier, @created_at, @updated_at, 1
        )
      `).run({ ...normalized, updated_at: timestamp, created_at: normalized.created_at, synced: 1 });
    }

    replaceOrderLines(normalized.id, normalized.lines, 1);
  })();

  return getOrder(normalized.id);
};

const replaceOrderLines = db.transaction((orderId, lines, synced = 0) => {
  db.prepare("DELETE FROM order_lines WHERE order_id = ?").run(orderId);

  const insertLine = db.prepare(`
    INSERT INTO order_lines (order_id, id, name, price, qty, emoji, updated_at, synced)
    VALUES (@order_id, @id, @name, @price, @qty, @emoji, @updated_at, @synced)
  `);

  for (const line of lines) {
    insertLine.run({
      order_id: orderId,
      id: line.id,
      name: String(line.name ?? "").trim(),
      price: normalizeNumber(line.price),
      qty: normalizeInteger(line.qty, 1),
      emoji: line.emoji ?? "",
      updated_at: normalizeTimestamp(line.updated_at, now()),
      synced,
    });
  }
});

db.api = {
  list,
  get,
  create,
  update,
  remove,
  listOrders,
  getOrder,
  createOrder,
  updateOrder,
  removeOrder,
  listUnsynced,
  markSynced,
  upsertSyncRecord,
  upsertSyncOrder,
};

module.exports = db;
