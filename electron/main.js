const { app, BrowserWindow, ipcMain } = require('electron/main')
const escpos = require('escpos');
escpos.USB = require('escpos-usb');
const path = require('node:path')
const db = require("./db");
const axios = require('axios');
const { text } = require('node:stream/consumers');

const isDev = true;

// Sync configuration
const SYNC_CONFIG = {
  apiBaseUrl: process.env.CLOUD_API_URL || 'http://localhost:8000',
  timeout: 5000, // 5 seconds
};

// ===== SYNC UTILITIES =====

async function isOnline() {
  try {
    await axios.get(`${SYNC_CONFIG.apiBaseUrl}/health`, { timeout: 2000 });
    return true;
  } catch (error) {
    return false;
  }
}

async function syncToCloud(table, operation, data) {
  if (!(await isOnline())) {
    return { synced: false, reason: 'offline' };
  }

  try {
    let response;
    const url = `${SYNC_CONFIG.apiBaseUrl}/api/v1/${table}`;

    switch (operation) {
      case 'create':
        response = await axios.post(url, data, { timeout: SYNC_CONFIG.timeout });
        break;
      case 'update':
        response = await axios.put(`${url}/${data.id}`, data, { timeout: SYNC_CONFIG.timeout });
        break;
      case 'delete':
        response = await axios.delete(`${url}/${data.id}`, { timeout: SYNC_CONFIG.timeout });
        break;
    }

    return { synced: true, data: response?.data };
  } catch (error) {
    console.error(`Failed to sync ${operation} to cloud:`, error.message);
    return { synced: false, reason: 'error', error: error.message };
  }
}

async function pullFromCloud(table, since = null) {
  if (!(await isOnline())) {
    return { pulled: false, reason: 'offline', data: [] };
  }

  try {
    const url = since
      ? `${SYNC_CONFIG.apiBaseUrl}/api/v1/${table}/sync/cloud/since/${encodeURIComponent(since)}`
      : `${SYNC_CONFIG.apiBaseUrl}/api/v1/${table}/sync/cloud`;
    const response = await axios.get(url, { timeout: SYNC_CONFIG.timeout });
    return { pulled: true, data: response.data };
  } catch (error) {
    console.error(`Failed to pull ${table} from cloud:`, error.message);
    return { pulled: false, reason: 'error', error: error.message, data: [] };
  }
}

const createWindow = () => {
  const win = new BrowserWindow({
    width: 1000,
    height: 700,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js')
    }
  })

  if (isDev) {
    win.loadURL('http://localhost:5173');
  } else {
    win.loadFile(path.join(__dirname, '../frontend/dist/index.html'));
  }
}

async function printReceipt(receiptData) {
  return new Promise((resolve, reject) => {
    try {
      // Find USB printer (Xprinter XP-80T)
      //const devices = escpos.USB.findPrinter();
      const device = new escpos.USB();
      const printer = new escpos.Printer(device);

      device.open((err) => {
        if (err) {
          console.error("Printer open error:", err);
          reject(err);
          return;
        }

        // Initialize printer
        printer
          .font('a')
          .align('ct')
          .style('bu')
          .size(1, 1)
          .text(receiptData.storeName)
          .style('normal')
          .size(0, 0)
          .text('')
          .text(receiptData.storeAddress)
          .text(`Tel: ${receiptData.phone}`)
          .text(receiptData.email)
          .text(receiptData.date)
          .text('')
          .align('lt');

        // Receipt info
        if (receiptData.id) {
          printer
            .text('Receipt No:'.padEnd(20) + `#${receiptData.id}`)
            .text('');
        }
        if (receiptData.customer) {
          printer
            .text('Customer:'.padEnd(20) + receiptData.customer)
            .text('');
        }
        if (receiptData.cashier) {
          printer
            .text('Cashier:'.padEnd(20) + receiptData.cashier)
            .text('');
        }

        // Product table header with line
        printer
          .text('----------------------------------------')
          .text('Product'.padEnd(20) + 'Qty'.padStart(6) + 'Price'.padStart(8) + 'Total'.padStart(8))
          .text('----------------------------------------');

        // Products
        receiptData.items.forEach(item => {
          const name = item.name.length > 20 ? item.name.substring(0, 17) + '...' : item.name;
          const qty = item.qty.toString().padStart(6);
          const price = `${receiptData.currencySymbol}${item.price.toFixed(2)}`.padStart(8);
          const total = `${receiptData.currencySymbol}${(item.price * item.qty).toFixed(2)}`.padStart(8);
          printer.text(name.padEnd(20) + qty + price + total);
        });

        printer.text('----------------------------------------');

        // Totals
        const subtotal = `${receiptData.currencySymbol}${receiptData.subtotal.toFixed(2)}`.padStart(8);
        const discount = `-${receiptData.currencySymbol}${receiptData.discount.toFixed(2)}`.padStart(8);
        const tax = `${receiptData.currencySymbol}${receiptData.tax.toFixed(2)}`.padStart(8);
        const total = `${receiptData.currencySymbol}${receiptData.total.toFixed(2)}`.padStart(8);

        printer
          .text('Subtotal'.padEnd(24) + subtotal)
          .text('Discount'.padEnd(24) + discount)
          .text('Tax (0.0%)'.padEnd(24) + tax)
          .style('b')
          .text('TOTAL'.padEnd(24) + total)
          .style('normal')
          .text('')
          .align('ct')
          .text(`Paid via: ${receiptData.method}`)
          .text('')
          .text(receiptData.receiptFooter || 'Thank you choosing us!')
          .text('')
          .barcode(receiptData.id, 'CODE39', { width: 2, height: 50 })
          .text('')
          .cut()
          .close((err) => {
            if (err) {
              console.error("Printer close error:", err);
              reject(err);
            } else {
              resolve();
            }
          });
      });

    } catch (err) {
      console.error("Print setup error:", err);
      reject(err);
    }
  });
}


app.whenReady().then(() => {
  ipcMain.handle('ping', () => 'pong')
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

const crudHandlers = {
  "crud:list": (event, table) => db.api.list(table),
  "crud:get": (event, table, id) => db.api.get(table, id),
  "crud:create": async (event, table, data) => {
    // Create locally first
    const localResult = db.api.create(table, data);

    // Try to sync to cloud
    const syncResult = await syncToCloud(table, 'create', localResult);
    if (syncResult.synced) {
      // Mark as synced
      db.api.markSynced(table, [localResult.id]);
    }

    return localResult;
  },
  "crud:update": async (event, table, id, patch) => {
    // Update locally first
    const localResult = db.api.update(table, id, patch);

    // Try to sync to cloud
    const syncResult = await syncToCloud(table, 'update', localResult);
    if (syncResult.synced) {
      // Mark as synced
      db.api.markSynced(table, [id]);
    }

    return localResult;
  },
  "crud:delete": async (event, table, id) => {
    // Get the item before deleting
    const item = db.api.get(table, id);
    if (!item) return { ok: false };

    // Delete locally first
    const localResult = db.api.remove(table, id);

    // Try to sync to cloud
    const syncResult = await syncToCloud(table, 'delete', item);
    if (syncResult.synced) {
      // Item is already deleted locally, no need to mark as synced
    }

    return localResult;
  },

  "orders:list": () => db.api.listOrders(),
  "orders:get": (event, id) => db.api.getOrder(id),
  "orders:create": async (event, order) => {
    // Create locally first
    const localResult = db.api.createOrder(order);

    // Try to sync to cloud
    const syncResult = await syncToCloud('orders', 'create', localResult);
    if (syncResult.synced) {
      // Mark as synced
      db.api.markSynced('orders', [localResult.id]);
    }

    return localResult;
  },
  "orders:update": async (event, id, patch) => {
    // Update locally first
    const localResult = db.api.updateOrder(id, patch);

    // Try to sync to cloud
    const syncResult = await syncToCloud('orders', 'update', localResult);
    if (syncResult.synced) {
      // Mark as synced
      db.api.markSynced('orders', [id]);
    }

    return localResult;
  },
  "orders:delete": async (event, id) => {
    // Get the order before deleting
    const order = db.api.getOrder(id);
    if (!order) return { ok: false };

    // Delete locally first
    const localResult = db.api.removeOrder(id);

    // Try to sync to cloud
    const syncResult = await syncToCloud('orders', 'delete', order);
    if (syncResult.synced) {
      // Order is already deleted locally
    }

    return localResult;
  },

  "sync:list-unsynced": (event, table) => db.api.listUnsynced(table),
  "sync:mark-synced": (event, table, ids) => db.api.markSynced(table, ids),
  "sync:pull-cloud": async (event, table) => {
    const result = await pullFromCloud(table);
    if (!result.pulled) {
      return { ok: false, reason: result.reason, data: [] };
    }

    const synced = [];
    for (const record of result.data) {
      if (table === 'orders') {
        synced.push(db.api.upsertSyncOrder(record));
      } else {
        synced.push(db.api.upsertSyncRecord(table, record));
      }
    }
    return { ok: true, data: synced };
  },
  "sync:pull-cloud-since": async (event, table, since) => {
    const result = await pullFromCloud(table, since);
    if (!result.pulled) {
      return { ok: false, reason: result.reason, data: [] };
    }

    const synced = [];
    for (const record of result.data) {
      if (table === 'orders') {
        synced.push(db.api.upsertSyncOrder(record));
      } else {
        synced.push(db.api.upsertSyncRecord(table, record));
      }
    }
    return { ok: true, data: synced };
  },

  // Compatibility aliases for the earlier product-only bridge.
  "get-products": () => db.api.list("products"),
  "add-product": async (event, product) => {
    // Create locally first
    const localResult = db.api.create("products", product);

    // Try to sync to cloud
    const syncResult = await syncToCloud('products', 'create', localResult);
    if (syncResult.synced) {
      // Mark as synced
      db.api.markSynced('products', [localResult.id]);
    }

    return localResult;
  },
};

ipcMain.handle("print:receipt", async (event, data) => {
  await printReceipt(data);
});

Object.entries(crudHandlers).forEach(([channel, handler]) => {
  ipcMain.handle(channel, handler);
});
