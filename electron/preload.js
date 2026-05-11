const { contextBridge, ipcRenderer } = require("electron");

const crudApi = (table) => ({
  list: () => ipcRenderer.invoke("crud:list", table),
  get: (id) => ipcRenderer.invoke("crud:get", table, id),
  create: (data) => ipcRenderer.invoke("crud:create", table, data),
  update: (id, patch) => ipcRenderer.invoke("crud:update", table, id, patch),
  delete: (id) => ipcRenderer.invoke("crud:delete", table, id),
});

contextBridge.exposeInMainWorld("versions", {
  node: () => process.versions.node,
  chrome: () => process.versions.chrome,
  electron: () => process.versions.electron,
  ping: () => ipcRenderer.invoke("ping"),
});

contextBridge.exposeInMainWorld("posApi", {
  products: crudApi("products"),
  categories: crudApi("categories"),
  customers: crudApi("customers"),
  users: crudApi("users"),
  settings: crudApi("settings"),
  orders: {
    list: () => ipcRenderer.invoke("orders:list"),
    get: (id) => ipcRenderer.invoke("orders:get", id),
    create: (order) => ipcRenderer.invoke("orders:create", order),
    update: (id, patch) => ipcRenderer.invoke("orders:update", id, patch),
    delete: (id) => ipcRenderer.invoke("orders:delete", id),
  },
  print: {
    receipt: (data) => ipcRenderer.invoke("print:receipt", data),
  },
  sync: {
    listUnsynced: (table) => ipcRenderer.invoke("sync:list-unsynced", table),
    markSynced: (table, ids) => ipcRenderer.invoke("sync:mark-synced", table, ids),
    pullCloud: (table) => ipcRenderer.invoke("sync:pull-cloud", table),
    pullCloudSince: (table, timestamp) => ipcRenderer.invoke("sync:pull-cloud-since", table, timestamp),
    isOnline: () => {
      // Simple online check - in production you'd want more sophisticated checking
      return navigator.onLine;
    },
  },
});

contextBridge.exposeInMainWorld("productsApi", {
  list: () => ipcRenderer.invoke("get-products"),
  create: (product) => ipcRenderer.invoke("add-product", product),
  get: (id) => ipcRenderer.invoke("crud:get", "products", id),
  update: (id, patch) => ipcRenderer.invoke("crud:update", "products", id, patch),
  delete: (id) => ipcRenderer.invoke("crud:delete", "products", id),
});
