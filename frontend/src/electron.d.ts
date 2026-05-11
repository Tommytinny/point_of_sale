type PosCrudApi<TRecord, TId extends string = string> = {
  list: () => Promise<TRecord[]>;
  get: (id: TId) => Promise<TRecord | null>;
  create: (data: Partial<TRecord>) => Promise<TRecord>;
  update: (id: TId, patch: Partial<TRecord>) => Promise<TRecord | null>;
  delete: (id: TId) => Promise<{ ok: boolean }>;
};

type PosProductRecord = {
  id: string;
  sku: string | null;
  name: string;
  price: number;
  cost: number;
  category: string;
  stock: number;
  reorder: number;
  emoji: string;
  image: string;
  updated_at: number;
  synced: 0 | 1;
};

type PosCategoryRecord = {
  id: string;
  name: string;
  emoji: string;
  products: number;
  revenue: number;
  color: string;
  updated_at: number;
  synced: 0 | 1;
};

type PosUserRecord = {
  username: string;
  password: string;
  name: string;
  role: "admin" | "sales";
  updated_at: number;
  synced: 0 | 1;
};

type PosCustomerRecord = {
  id: string;
  name: string;
  email: string;
  phone: string;
  tier: "VIP" | "Loyal" | "Regular" | "New";
  visits: number;
  spent: number;
  updated_at: number;
  synced: 0 | 1;
};

type PosSettingsRecord = {
  id: string;
  store_name: string;
  store_address: string;
  email: string;
  phone: string;
  currency_type: string;
  tax_rate: number;
  receipt_footer: string;
  notify_low_stock: 0 | 1;
  notify_orders: 0 | 1;
  print_auto: 0 | 1;
  accept_card: 0 | 1;
  accept_pos: 0 | 1;
  accept_transfer: 0 | 1;
  admin_username: string;
  admin_password: string;
  cashier: string;
  updated_at: number;
  synced: 0 | 1;
};

type PosOrderLineRecord = {
  id: string;
  name: string;
  price: number;
  qty: number;
  emoji?: string;
};

type PosOrderRecord = {
  id: string;
  customer: string;
  items: number;
  lines: PosOrderLineRecord[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  payment: "Cash" | "POS" | "Transfer";
  status: "completed" | "pending" | "refunded" | "cancelled";
  cashier: string;
  date: string;
  created_at: number;
  updated_at: number;
  synced: 0 | 1;
};

interface Window {
  posApi: {
    products: PosCrudApi<PosProductRecord>;
    categories: PosCrudApi<PosCategoryRecord>;
    users: PosCrudApi<PosUserRecord, string>;
    customers: PosCrudApi<PosCustomerRecord>;
    settings: PosCrudApi<PosSettingsRecord>;
    orders: {
      list: () => Promise<PosOrderRecord[]>;
      get: (id: string) => Promise<PosOrderRecord | null>;
      create: (order: Partial<PosOrderRecord>) => Promise<PosOrderRecord>;
      update: (id: string, patch: Partial<PosOrderRecord>) => Promise<PosOrderRecord | null>;
      delete: (id: string) => Promise<{ ok: boolean }>;
    };
    print: {
      receipt: (data: any) => Promise<void>;
    };
    sync: {
      listUnsynced: (table: "products" | "categories" | "orders" | "order_lines" | "users" | "customers" | "settings") => Promise<unknown[]>;
      markSynced: (
        table: "products" | "categories" | "orders" | "order_lines" | "users" | "customers" | "settings",
        ids: Array<string | { order_id: string; id: string }>,
      ) => Promise<{ ok: boolean; changes: number }>;
      pullCloud: (table: "products" | "categories" | "orders" | "users" | "customers" | "settings") => Promise<{ ok: boolean; data: unknown[] }>; 
      pullCloudSince: (table: "products" | "categories" | "orders" | "users" | "customers" | "settings", timestamp: string) => Promise<{ ok: boolean; data: unknown[] }>;
    };
  };
}
