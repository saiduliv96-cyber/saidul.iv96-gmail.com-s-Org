import { Customer, Order, Karigor, KarigorPayment, AppSettings } from '../types';

const DB_NAME = 'IV_TAILORS_INDEXED_DB';
const DB_VERSION = 1;

export const STORES = {
  CUSTOMERS: 'customers',
  ORDERS: 'orders',
  KARIGORS: 'karigors',
  KARIGOR_PAYMENTS: 'karigorPayments',
  SETTINGS: 'settings',
  META: 'meta',
} as const;

let dbInstance: IDBDatabase | null = null;
let dbPromise: Promise<IDBDatabase> | null = null;

/**
 * Open or initialize the IndexedDB database.
 */
export function openDB(): Promise<IDBDatabase> {
  if (dbInstance) {
    return Promise.resolve(dbInstance);
  }
  if (dbPromise) {
    return dbPromise;
  }

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB is not supported in this environment'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      // 1. Customers Store
      if (!db.objectStoreNames.contains(STORES.CUSTOMERS)) {
        const custStore = db.createObjectStore(STORES.CUSTOMERS, { keyPath: 'id' });
        custStore.createIndex('phone', 'phone', { unique: false });
        custStore.createIndex('name', 'name', { unique: false });
        custStore.createIndex('createdAt', 'createdAt', { unique: false });
      }

      // 2. Orders Store (Optimized for 10,000+ orders)
      if (!db.objectStoreNames.contains(STORES.ORDERS)) {
        const orderStore = db.createObjectStore(STORES.ORDERS, { keyPath: 'id' });
        orderStore.createIndex('customerId', 'customerId', { unique: false });
        orderStore.createIndex('tokenNo', 'tokenNo', { unique: false });
        orderStore.createIndex('orderStatus', 'orderStatus', { unique: false });
        orderStore.createIndex('deliveryDate', 'deliveryDate', { unique: false });
        orderStore.createIndex('orderDate', 'orderDate', { unique: false });
        orderStore.createIndex('createdAt', 'createdAt', { unique: false });
      }

      // 3. Karigors Store
      if (!db.objectStoreNames.contains(STORES.KARIGORS)) {
        db.createObjectStore(STORES.KARIGORS, { keyPath: 'id' });
      }

      // 4. Karigor Payments Store
      if (!db.objectStoreNames.contains(STORES.KARIGOR_PAYMENTS)) {
        const payStore = db.createObjectStore(STORES.KARIGOR_PAYMENTS, { keyPath: 'id' });
        payStore.createIndex('karigorId', 'karigorId', { unique: false });
        payStore.createIndex('paymentDate', 'paymentDate', { unique: false });
      }

      // 5. Settings Store
      if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
        db.createObjectStore(STORES.SETTINGS, { keyPath: 'id' });
      }

      // 6. Metadata Store (e.g. backup timestamps, persistent flags)
      if (!db.objectStoreNames.contains(STORES.META)) {
        db.createObjectStore(STORES.META, { keyPath: 'key' });
      }
    };

    request.onsuccess = (event) => {
      dbInstance = (event.target as IDBOpenDBRequest).result;
      // Handle sudden close/version changes
      dbInstance.onclose = () => {
        dbInstance = null;
        dbPromise = null;
      };
      resolve(dbInstance);
    };

    request.onerror = (event) => {
      dbPromise = null;
      console.error('IndexedDB open error:', (event.target as IDBOpenDBRequest).error);
      reject((event.target as IDBOpenDBRequest).error);
    };
  });

  return dbPromise;
}

/**
 * Request persistent browser storage so Chrome/Edge NEVER deletes the database.
 */
export async function requestPersistentStorage(): Promise<{ granted: boolean; persisted: boolean }> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.persist) {
      const isPersisted = await navigator.storage.persisted();
      if (isPersisted) {
        return { granted: true, persisted: true };
      }
      const granted = await navigator.storage.persist();
      return { granted, persisted: granted };
    }
  } catch (err) {
    console.warn('Storage persist request warning:', err);
  }
  return { granted: false, persisted: false };
}

/**
 * Get current storage usage and quota estimate.
 */
export async function getStorageEstimate(): Promise<{
  usageMB: number;
  quotaMB: number;
  percent: number;
  isPersistent: boolean;
}> {
  try {
    let isPersistent = false;
    if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.persisted) {
      isPersistent = await navigator.storage.persisted();
    }

    if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.estimate) {
      const estimate = await navigator.storage.estimate();
      const usageMB = Math.round(((estimate.usage || 0) / (1024 * 1024)) * 100) / 100;
      const quotaMB = Math.round(((estimate.quota || 0) / (1024 * 1024)) * 100) / 100;
      const percent = quotaMB > 0 ? Math.round((usageMB / quotaMB) * 1000) / 10 : 0;
      return { usageMB, quotaMB, percent, isPersistent };
    }
  } catch (err) {
    console.warn('Storage estimate failed:', err);
  }
  return { usageMB: 0, quotaMB: 0, percent: 0, isPersistent: false };
}

// ----------------------------------------------------
// Generic Helper Operations
// ----------------------------------------------------

async function getAllFromStore<T>(storeName: string): Promise<T[]> {
  const db = await openDB();
  return new Promise<T[]>((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readonly');
    const store = transaction.objectStore(storeName);
    const request = store.getAll();

    request.onsuccess = () => resolve((request.result as T[]) || []);
    request.onerror = () => reject(request.error);
  });
}

const storeWriteQueues: Record<string, Promise<void>> = {};

async function saveAllToStore<T extends { id?: string; key?: string }>(
  storeName: string,
  items: T[]
): Promise<void> {
  const prevQueue = storeWriteQueues[storeName] || Promise.resolve();
  const nextWrite = prevQueue
    .catch(() => {
      // keep queue alive even if a previous write failed
    })
    .then(async () => {
      const db = await openDB();
      return new Promise<void>((resolve, reject) => {
        const transaction = db.transaction(storeName, 'readwrite');
        const store = transaction.objectStore(storeName);

        const validKeys = new Set(
          items
            .map((it) => it.id ?? it.key)
            .filter((k): k is string => k !== undefined && k !== null)
        );

        const keysReq = store.getAllKeys();
        keysReq.onsuccess = () => {
          const existingKeys = (keysReq.result || []) as IDBValidKey[];
          for (const existingKey of existingKeys) {
            if (!validKeys.has(String(existingKey))) {
              store.delete(existingKey);
            }
          }
          for (const item of items) {
            store.put(item);
          }
        };
        keysReq.onerror = () => {
          for (const item of items) {
            store.put(item);
          }
        };

        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      });
    });

  storeWriteQueues[storeName] = nextWrite;
  return nextWrite;
}

function enqueueStoreWrites(storeNames: string[], task: () => Promise<void>): Promise<void> {
  const prev = Promise.all(
    storeNames.map((name) => (storeWriteQueues[name] || Promise.resolve()).catch(() => {}))
  );
  const next = prev.then(task);
  storeNames.forEach((name) => {
    storeWriteQueues[name] = next;
  });
  return next;
}

/**
 * Atomic single-transaction write of BOTH customer and order together so neither can be lost independently.
 */
export async function idbPersistOrderAndCustomer(order: Order, customer: Customer): Promise<void> {
  return enqueueStoreWrites([STORES.CUSTOMERS, STORES.ORDERS], async () => {
    const db = await openDB();
    return new Promise<void>((resolve, reject) => {
      const transaction = db.transaction([STORES.CUSTOMERS, STORES.ORDERS], 'readwrite');
      transaction.objectStore(STORES.CUSTOMERS).put(customer);
      transaction.objectStore(STORES.ORDERS).put(order);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  });
}

export async function idbUpsertCustomer(customer: Customer): Promise<void> {
  return enqueueStoreWrites([STORES.CUSTOMERS], async () => {
    const db = await openDB();
    return new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORES.CUSTOMERS, 'readwrite');
      transaction.objectStore(STORES.CUSTOMERS).put(customer);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  });
}

export async function idbDeleteCustomer(customerId: string): Promise<void> {
  return enqueueStoreWrites([STORES.CUSTOMERS], async () => {
    const db = await openDB();
    return new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORES.CUSTOMERS, 'readwrite');
      transaction.objectStore(STORES.CUSTOMERS).delete(customerId);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  });
}

export async function idbUpsertOrder(order: Order): Promise<void> {
  return enqueueStoreWrites([STORES.ORDERS], async () => {
    const db = await openDB();
    return new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORES.ORDERS, 'readwrite');
      transaction.objectStore(STORES.ORDERS).put(order);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  });
}

export async function idbDeleteOrder(orderId: string): Promise<void> {
  return enqueueStoreWrites([STORES.ORDERS], async () => {
    const db = await openDB();
    return new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORES.ORDERS, 'readwrite');
      transaction.objectStore(STORES.ORDERS).delete(orderId);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  });
}

// ----------------------------------------------------
// Customer Operations
// ----------------------------------------------------

export async function idbGetCustomers(): Promise<Customer[]> {
  return getAllFromStore<Customer>(STORES.CUSTOMERS);
}

export async function idbSaveCustomers(customers: Customer[]): Promise<void> {
  return saveAllToStore<Customer>(STORES.CUSTOMERS, customers);
}

// ----------------------------------------------------
// Order Operations (Designed for 10,000+ orders)
// ----------------------------------------------------

export async function idbGetOrders(): Promise<Order[]> {
  return getAllFromStore<Order>(STORES.ORDERS);
}

export async function idbSaveOrders(orders: Order[]): Promise<void> {
  return saveAllToStore<Order>(STORES.ORDERS, orders);
}

// ----------------------------------------------------
// Karigor Operations
// ----------------------------------------------------

export async function idbGetKarigors(): Promise<Karigor[]> {
  return getAllFromStore<Karigor>(STORES.KARIGORS);
}

export async function idbSaveKarigors(karigors: Karigor[]): Promise<void> {
  return saveAllToStore<Karigor>(STORES.KARIGORS, karigors);
}

// ----------------------------------------------------
// Karigor Payment Operations
// ----------------------------------------------------

export async function idbGetKarigorPayments(): Promise<KarigorPayment[]> {
  return getAllFromStore<KarigorPayment>(STORES.KARIGOR_PAYMENTS);
}

export async function idbSaveKarigorPayments(payments: KarigorPayment[]): Promise<void> {
  return saveAllToStore<KarigorPayment>(STORES.KARIGOR_PAYMENTS, payments);
}

// ----------------------------------------------------
// Settings Operations
// ----------------------------------------------------

export async function idbGetSettings(): Promise<AppSettings | null> {
  const db = await openDB();
  return new Promise<AppSettings | null>((resolve, reject) => {
    const transaction = db.transaction(STORES.SETTINGS, 'readonly');
    const store = transaction.objectStore(STORES.SETTINGS);
    const request = store.get('app_settings');

    request.onsuccess = () => {
      if (request.result && request.result.value) {
        resolve(request.result.value as AppSettings);
      } else {
        resolve(null);
      }
    };
    request.onerror = () => reject(request.error);
  });
}

export async function idbSaveSettings(settings: AppSettings): Promise<void> {
  const db = await openDB();
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORES.SETTINGS, 'readwrite');
    const store = transaction.objectStore(STORES.SETTINGS);
    const request = store.put({ id: 'app_settings', value: settings });

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

// ----------------------------------------------------
// Metadata & Backup Timestamps
// ----------------------------------------------------

export async function idbGetMeta(key: string): Promise<string | null> {
  try {
    const db = await openDB();
    return new Promise<string | null>((resolve) => {
      const transaction = db.transaction(STORES.META, 'readonly');
      const store = transaction.objectStore(STORES.META);
      const request = store.get(key);
      request.onsuccess = () => {
        resolve(request.result?.value ?? null);
      };
      request.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function idbSetMeta(key: string, value: string): Promise<void> {
  try {
    const db = await openDB();
    return new Promise<void>((resolve) => {
      const transaction = db.transaction(STORES.META, 'readwrite');
      const store = transaction.objectStore(STORES.META);
      store.put({ key, value });
      transaction.oncomplete = () => resolve();
    });
  } catch {
    // fallback or silent
  }
}

// ----------------------------------------------------
// Reset / Clear Database (Start with 100% clean slate)
// ----------------------------------------------------

export async function idbClearAllData(): Promise<void> {
  const db = await openDB();
  const storeNames = [
    STORES.CUSTOMERS,
    STORES.ORDERS,
    STORES.KARIGORS,
    STORES.KARIGOR_PAYMENTS,
  ];

  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(storeNames, 'readwrite');
    for (const s of storeNames) {
      transaction.objectStore(s).clear();
    }
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
}

/**
 * One-time purge of all old demo data from previous sessions (Ariful Islam, Abdul Kader, Tanvir, etc.)
 * Ensures the application starts with a 100% empty slate ("খালি খাতা").
 */
export async function purgeOldDemoDataOnce(): Promise<boolean> {
  const PURGE_FLAG_KEY = 'iv_tailors_empty_slate_purged_v3';
  if (typeof window === 'undefined') return false;

  const alreadyPurged = localStorage.getItem(PURGE_FLAG_KEY);
  if (alreadyPurged === 'true') {
    return false; // Already fresh
  }

  try {
    // 1. Clear old localStorage keys
    localStorage.removeItem('iv_tailors_customers_v1');
    localStorage.removeItem('iv_tailors_orders_v1');
    localStorage.removeItem('iv_tailors_karigors_v1');
    localStorage.removeItem('iv_tailors_karigor_payments_v1');

    // 2. Clear IndexedDB stores
    await idbClearAllData();

    // 3. Mark as purged
    localStorage.setItem(PURGE_FLAG_KEY, 'true');
    await idbSetMeta(PURGE_FLAG_KEY, 'true');
    return true;
  } catch (err) {
    console.warn('Purge old demo data warning:', err);
    localStorage.setItem(PURGE_FLAG_KEY, 'true');
    return false;
  }
}
