import { openDB, DBSchema, IDBPDatabase } from 'idb';

interface BicoDBSchema extends DBSchema {
  products: {
    key: string;
    value: {
      id: string; name: string; barcode: string | null;
      sell_price: number; buy_price: number; quantity: number;
      type: string; fixed_price: boolean; category: string | null;
      image_url?: string | null; min_quantity?: number;
    };
    indexes: { 'by-barcode': string };
  };
  customers: {
    key: string;
    value: {
      id: string; name: string; phone: string | null;
      points: number; total_spent: number; wallet_balance: number;
    };
  };
  settings: {
    key: string;
    value: { key: string; value: string };
  };
  invoices: {
    key: string;
    value: any;
  };
  invoice_items: {
    key: string;
    value: any;
    indexes: { 'by-invoice': string };
  };
  expenses: {
    key: string;
    value: any;
  };
  reservations: {
    key: string;
    value: any;
  };
  notifications: {
    key: string;
    value: any;
  };
  discount_codes: {
    key: string;
    value: any;
  };
  suppliers: {
    key: string;
    value: any;
  };
  sale_returns: {
    key: string;
    value: any;
  };
  store_usage: {
    key: string;
    value: any;
  };
  syncQueue: {
    key: number;
    value: {
      id?: number;
      action: string;
      table: string;
      payload: any;
      createdAt: number;
      retries: number;
    };
    indexes: { 'by-createdAt': number };
  };
}

type StoreName = 'products' | 'customers' | 'settings' | 'invoices' | 'invoice_items' | 'expenses' | 'reservations' | 'notifications' | 'discount_codes' | 'suppliers' | 'sale_returns' | 'store_usage';

let dbInstance: IDBPDatabase<BicoDBSchema> | null = null;

export async function getDb() {
  if (dbInstance) return dbInstance;
  dbInstance = await openDB<BicoDBSchema>('bico-pos', 3, {
    upgrade(db, oldVersion) {
      // v1 stores
      if (!db.objectStoreNames.contains('products')) {
        const ps = db.createObjectStore('products', { keyPath: 'id' });
        ps.createIndex('by-barcode', 'barcode');
      }
      if (!db.objectStoreNames.contains('customers')) {
        db.createObjectStore('customers', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains('syncQueue')) {
        const sq = db.createObjectStore('syncQueue', { keyPath: 'id', autoIncrement: true });
        sq.createIndex('by-createdAt', 'createdAt');
      }
      // v3 stores
      if (!db.objectStoreNames.contains('invoices')) {
        db.createObjectStore('invoices', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('invoice_items')) {
        const ii = db.createObjectStore('invoice_items', { keyPath: 'id' });
        ii.createIndex('by-invoice', 'invoice_id');
      }
      if (!db.objectStoreNames.contains('expenses')) {
        db.createObjectStore('expenses', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('reservations')) {
        db.createObjectStore('reservations', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('notifications')) {
        db.createObjectStore('notifications', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('discount_codes')) {
        db.createObjectStore('discount_codes', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('suppliers')) {
        db.createObjectStore('suppliers', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('sale_returns')) {
        db.createObjectStore('sale_returns', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('store_usage')) {
        db.createObjectStore('store_usage', { keyPath: 'id' });
      }
    },
  });
  return dbInstance;
}

// ==================== Generic Cache ====================
export async function cacheTable(storeName: StoreName, data: any[]) {
  const db = await getDb();
  const tx = db.transaction(storeName, 'readwrite');
  await tx.store.clear();
  for (const item of data) await tx.store.put(item);
  await tx.done;
}

export async function getCachedTable(storeName: StoreName): Promise<any[]> {
  const db = await getDb();
  return db.getAll(storeName);
}

// ==================== Products (specific helpers) ====================
export async function cacheProducts(products: any[]) {
  return cacheTable('products', products);
}

export async function getCachedProducts() {
  return getCachedTable('products');
}

export async function updateCachedProductQty(productId: string, newQty: number) {
  const db = await getDb();
  const p = await db.get('products', productId);
  if (p) {
    p.quantity = newQty;
    await db.put('products', p);
  }
}

// ==================== Customers ====================
export async function cacheCustomers(customers: any[]) {
  return cacheTable('customers', customers);
}

export async function getCachedCustomers() {
  return getCachedTable('customers');
}

// ==================== Settings ====================
export async function cacheSettings(settings: { key: string; value: string }[]) {
  return cacheTable('settings' as any, settings);
}

export async function getCachedSettings() {
  return getCachedTable('settings' as any);
}

// ==================== Sync Queue (Original) ====================
export async function addToSyncQueueOriginal(action: string, table: string, payload: any) {
  const db = await getDb();
  await db.add('syncQueue', {
    action, table, payload, createdAt: Date.now(), retries: 0,
  });
}

export async function getSyncQueue() {
  const db = await getDb();
  return db.getAllFromIndex('syncQueue', 'by-createdAt');
}

export async function removeSyncItem(id: number) {
  const db = await getDb();
  await db.delete('syncQueue', id);
}

export async function incrementRetry(id: number) {
  const db = await getDb();
  const item = await db.get('syncQueue', id);
  if (item) {
    item.retries += 1;
    await db.put('syncQueue', item);
  }
}

export async function getSyncQueueCount() {
  const db = await getDb();
  return db.count('syncQueue');
}

// ==================== إضافات لدعم POSPage (الأوفلاين والمزامنة) ====================

/**
 * إضافة عنصر إلى قائمة انتظار المزامنة (للفواتير بشكل خاص)
 * @param type - نوع العملية ('invoice' أو غيره)
 * @param data - بيانات الفاتورة كاملة
 * @returns معرف العنصر في قائمة الانتظار (رقمي)
 */
export async function addToSyncQueue(type: string, data: any): Promise<number> {
  const db = await getDb();
  const id = await db.add('syncQueue', {
    action: 'CREATE',
    table: type === 'invoice' ? 'invoices' : type,
    payload: data,
    createdAt: Date.now(),
    retries: 0,
  });
  return id;
}

/**
 * جلب جميع الفواتير المعلقة (غير المتزامنة) من قائمة الانتظار
 * @returns مصفوفة من عناصر syncQueue الخاصة بالفواتير
 */
export async function getPendingInvoices(): Promise<any[]> {
  const db = await getDb();
  const all = await db.getAllFromIndex('syncQueue', 'by-createdAt');
  return all.filter(item => item.table === 'invoices' && item.action === 'CREATE');
}

/**
 * حذف عنصر من قائمة الانتظار بعد نجاح المزامنة
 * @param id - المعرف الرقمي للعنصر في syncQueue
 */
export async function removeFromSyncQueue(id: number): Promise<void> {
  const db = await getDb();
  await db.delete('syncQueue', id);
}

/**
 * تحديث بيانات عميل في IndexedDB (للمزامنة المحلية)
 * @param customer - كائن العميل المحدث
 */
export async function updateCachedCustomer(customer: any): Promise<void> {
  const db = await getDb();
  await db.put('customers', customer);
}
