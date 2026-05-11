import { useCallback, useEffect, useState } from "react";

// ===== Shared types =====
export type OrderStatus = "completed" | "pending" | "refunded" | "cancelled";

export type OrderLine = {
  id: string;
  name: string;
  price: number;
  qty: number;
  emoji?: string;
};

export type Order = {
  id: string;
  customer: string;
  items: number;
  lines: OrderLine[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  payment: "Cash" | "POS" | "Transfer";
  status: OrderStatus;
  cashier: string;
  date: string; // ISO
};

export type Product = {
  id: string;
  sku: string;
  name: string;
  price: number;
  cost: number;
  category: string;
  stock: number;
  reorder: number;
  emoji: string;
  image: string;
};

export type Category = {
  id: string;
  name: string;
  emoji: string;
  products: number;
  revenue: number;
  color: string;
};

export type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  tier: "VIP" | "Loyal" | "Regular" | "New";
  visits: number;
  spent: number;
};

// ===== Tiny pub/sub store backed by Electron when available =====
type Store<T> = {
  get: () => T;
  set: (next: T | ((prev: T) => T)) => void;
  subscribe: (fn: () => void) => () => void;
};

function createStore<T>(initial: T): Store<T> {
  const listeners = new Set<() => void>();
  let value: T = initial;
  return {
    get: () => value,
    set: (next) => {
      value = typeof next === "function" ? (next as (p: T) => T)(value) : next;
      listeners.forEach((l) => l());
    },
    subscribe: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

type StoreSetter<T> = (next: T | ((prev: T) => T)) => void;

function useStore<T>(store: Store<T>): readonly [T, StoreSetter<T>] {
  const [, setTick] = useState(0);
  useEffect(() => store.subscribe(() => setTick((n) => n + 1)), [store]);
  return [store.get(), store.set] as const;
}

const hasPosApi = () => typeof window !== "undefined" && !!window.posApi;

const getOrdersApi = () => (hasPosApi() ? window.posApi.orders : undefined);
const getProductsApi = () => (hasPosApi() ? window.posApi.products : undefined);
const getCategoriesApi = () => (hasPosApi() ? window.posApi.categories : undefined);
const getCustomersApi = () => (hasPosApi() ? window.posApi.customers : undefined);
const getSettingsApi = () => (hasPosApi() ? window.posApi.settings : undefined);

const toProduct = (record: PosProductRecord): Product => ({
  id: record.id,
  sku: record.sku ?? "",
  name: record.name,
  price: record.price,
  cost: record.cost,
  category: record.category,
  stock: record.stock,
  reorder: record.reorder,
  emoji: record.emoji,
  image: record.image ?? "",
});

const toCategory = (record: PosCategoryRecord): Category => ({
  id: record.id,
  name: record.name,
  emoji: record.emoji,
  products: record.products,
  revenue: record.revenue,
  color: record.color,
});

const toCustomer = (record: PosCustomerRecord): Customer => ({
  id: record.id,
  name: record.name,
  email: record.email,
  phone: record.phone,
  tier: record.tier,
  visits: record.visits,
  spent: record.spent,
});

const toOrder = (record: PosOrderRecord): Order => ({
  id: record.id,
  customer: record.customer,
  items: record.items,
  lines: record.lines,
  subtotal: record.subtotal,
  discount: record.discount,
  tax: record.tax,
  total: record.total,
  payment: record.payment,
  status: record.status,
  cashier: record.cashier,
  date: record.date || new Date(record.created_at).toISOString(),
});

type CrudApi<TRecord, TModel extends { id: string }> = {
  list: () => Promise<TRecord[]>;
  create: (data: Partial<TModel>) => Promise<TRecord>;
  update: (id: string, patch: Partial<TModel>) => Promise<TRecord | null>;
  delete: (id: string) => Promise<{ ok: boolean }>;
};

function useCrudStore<TRecord, TModel extends { id: string }>(
  store: Store<TModel[]>,
  getApi: () => CrudApi<TRecord, TModel> | undefined,
  toModel: (record: TRecord) => TModel,
) {
  const [items, setItems] = useStore(store);

  const refresh = useCallback(async () => {
    const api = getApi();
    if (!api) return;

    const records = await api.list();
    store.set(records.map(toModel));
  }, [getApi, store, toModel]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const setRemoteItems = useCallback<StoreSetter<TModel[]>>(
    (next) => {
      const api = getApi();
      const previous = store.get();
      const resolved = typeof next === "function" ? (next as (prev: TModel[]) => TModel[])(previous) : next;

      store.set(resolved);

      if (!api) return;

      const previousById = new Map(previous.map((item) => [item.id, item]));
      const nextById = new Map(resolved.map((item) => [item.id, item]));

      const removed = previous.filter((item) => !nextById.has(item.id));
      const created = resolved.filter((item) => !previousById.has(item.id));
      const updated = resolved.filter((item) => {
        const before = previousById.get(item.id);
        return before && JSON.stringify(before) !== JSON.stringify(item);
      });

      void Promise.all([
        ...removed.map((item) => api.delete(item.id)),
        ...created.map((item) => api.create(item)),
        ...updated.map((item) => api.update(item.id, item)),
      ])
        .then(refresh)
        .catch((error) => {
          console.error("Failed to persist POS data", error);
          store.set(previous);
        });
    },
    [getApi, refresh, store],
  );

  return [items, setRemoteItems] as const;
}

const ordersStore = createStore<Order[]>([]);
const productsStore = createStore<Product[]>([]);
const categoriesStore = createStore<Category[]>([]);
const customersStore = createStore<Customer[]>([]);

// ===== Hooks =====
export const useOrders = () =>
  useCrudStore(
    ordersStore,
    getOrdersApi,
    toOrder,
  );

export const useProducts = () =>
  useCrudStore(
    productsStore,
    getProductsApi,
    toProduct,
  );

export const useCategories = () =>
  useCrudStore(
    categoriesStore,
    getCategoriesApi,
    toCategory,
  );

export const useCustomers = () =>
  useCrudStore(
    customersStore,
    getCustomersApi,
    toCustomer,
  );

// ===== Settings =====
export type Settings = {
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
  cashier: string;
  admin_username: string;
  admin_password: string;
  updated_at: number;
  synced: 0 | 1;
};

const settingsStore = createStore<Settings | null>(null);

export const useSettings = () => {
  const [settings, setSettings] = useStore(settingsStore);

  const refresh = useCallback(async () => {
    const api = getSettingsApi();
    if (!api) return;

    const settings = await api.get("default");
    settingsStore.set(settings);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const updateSettings = useCallback(async (updates: Partial<Settings>) => {
    const api = getSettingsApi();
    if (!api) {
      throw new Error("Settings API is not available");
    }

    try {
      await api.update("default", updates);
      await refresh();
    } catch (error) {
      console.error("Failed to update settings", error);
      throw error;
    }
  }, [refresh]);

  return [settings, updateSettings] as const;
};

// ===== Currency Helpers =====
const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: "$",
  NGN: "₦",
  EUR: "€",
  GBP: "£",
};

export const getCurrencySymbol = (currency: string): string => {
  return CURRENCY_SYMBOLS[currency] || "$";
};

// ===== Helpers =====
export const addOrder = (order: Order) => {
  ordersStore.set((prev) => [order, ...prev]);

  if (!hasPosApi()) return Promise.resolve(order);

  return window.posApi.orders.create(order)
    .then((created) => {
      const savedOrder = toOrder(created);
      ordersStore.set((prev) => [savedOrder, ...prev.filter((o) => o.id !== order.id)]);
      return savedOrder;
    })
    .catch((error) => {
      console.error("Failed to create order", error);
      ordersStore.set((prev) => prev.filter((o) => o.id !== order.id));
      throw error;
    });
};
export const formatRelative = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60_000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.floor(h / 24)} d ago`;
};
