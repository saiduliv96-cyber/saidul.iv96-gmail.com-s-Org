import { 
  Customer, 
  Order, 
  Karigor, 
  KarigorPayment, 
  AppSettings, 
  DesignOptionSettings,
  SHOP_INFO, 
  DEFAULT_DESIGN_OPTIONS, 
  PRIMARY_DRESS_TYPES,
  DEFAULT_BASE_MAKING_RATES,
  DEFAULT_DESIGN_SURCHARGES,
  DEFAULT_KARIGOR_BASE_RATES,
  DEFAULT_KARIGOR_DESIGN_RATES,
  DEFAULT_CATALOG_ITEMS
} from '../types';
import {
  idbGetCustomers,
  idbSaveCustomers,
  idbGetOrders,
  idbSaveOrders,
  idbPersistOrderAndCustomer,
  idbUpsertCustomer,
  idbUpsertOrder,
  idbDeleteCustomer,
  idbDeleteOrder,
  idbGetKarigors,
  idbSaveKarigors,
  idbGetKarigorPayments,
  idbSaveKarigorPayments,
  idbGetSettings,
  idbSaveSettings,
  idbGetMeta,
  idbSetMeta,
  idbClearAllData,
  requestPersistentStorage,
  getStorageEstimate,
  purgeOldDemoDataOnce
} from './indexedDB';
import { sortOrdersSerialLatestTop } from './orderSort';

export {
  requestPersistentStorage,
  getStorageEstimate,
  purgeOldDemoDataOnce,
  idbClearAllData
};

// 100% Clean Slate: Zero demo data
export const INITIAL_CUSTOMERS: Customer[] = [];
export const INITIAL_ORDERS: Order[] = [];
export const INITIAL_KARIGORS: Karigor[] = [];
export const INITIAL_KARIGOR_PAYMENTS: KarigorPayment[] = [];

const STORAGE_LAST_BACKUP_KEY = 'iv_tailors_last_backup_v1';
const STORAGE_SETTINGS_KEY = 'iv_tailors_settings_v1';
export const STORAGE_ORDERS_MIRROR_KEY = 'iv_tailors_orders_mirror_v1';
export const STORAGE_CUSTOMERS_MIRROR_KEY = 'iv_tailors_customers_mirror_v1';
export const STORAGE_ORDERS_WAL_KEY = 'iv_tailors_orders_wal_v1';
export const STORAGE_CUSTOMERS_WAL_KEY = 'iv_tailors_customers_wal_v1';
const STORAGE_DELETED_ORDERS_KEY = 'iv_tailors_deleted_orders_v1';
const STORAGE_DELETED_CUSTOMERS_KEY = 'iv_tailors_deleted_customers_v1';
const MAX_WAL_ITEMS = 60;

function readJsonArray<T>(key: string): T[] {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      }
    }
  } catch {
    // ignore parse error
  }
  return [];
}

function writeJsonSafe(key: string, value: unknown): boolean {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    }
  } catch (err) {
    console.warn(`localStorage write warning (${key}):`, err);
  }
  return false;
}

function getDeletedIdsSet(key: string): Set<string> {
  return new Set(readJsonArray<string>(key));
}

function addDeletedId(key: string, id: string): void {
  const existing = readJsonArray<string>(key).filter((x) => x !== id);
  existing.unshift(id);
  writeJsonSafe(key, existing.slice(0, 300));
}

function removeDeletedId(key: string, id: string): void {
  const existing = readJsonArray<string>(key);
  if (existing.includes(id)) {
    writeJsonSafe(
      key,
      existing.filter((x) => x !== id)
    );
  }
}

function recordEntityWalSync<T extends { id: string }>(walKey: string, deletedKey: string, entity: T): void {
  removeDeletedId(deletedKey, entity.id);
  const current = readJsonArray<T>(walKey).filter((item) => item && item.id !== entity.id);
  const next = [entity, ...current].slice(0, MAX_WAL_ITEMS);
  writeJsonSafe(walKey, next);
}

function removeEntityFromWalSync<T extends { id: string }>(walKey: string, entityId: string): void {
  const current = readJsonArray<T>(walKey);
  if (current.some((it) => it && it.id === entityId)) {
    writeJsonSafe(
      walKey,
      current.filter((it) => it && it.id !== entityId)
    );
  }
}

export function saveOrdersMirrorSync(orders: Order[]): void {
  writeJsonSafe(STORAGE_ORDERS_MIRROR_KEY, orders);
}

export function loadOrdersMirrorSync(): Order[] {
  return readJsonArray<Order>(STORAGE_ORDERS_MIRROR_KEY);
}

export function saveCustomersMirrorSync(customers: Customer[]): void {
  writeJsonSafe(STORAGE_CUSTOMERS_MIRROR_KEY, customers);
}

export function loadCustomersMirrorSync(): Customer[] {
  return readJsonArray<Customer>(STORAGE_CUSTOMERS_MIRROR_KEY);
}

function getTimestampMs(entity: { updatedAt?: string; createdAt?: string }): number {
  const t = new Date(entity.updatedAt || entity.createdAt || 0).getTime();
  return Number.isFinite(t) ? t : 0;
}

/**
 * Merge entity arrays across IDB, full mirror, and write-ahead log (WAL).
 * Ensures no newly saved order or customer is ever overwritten by a stale IDB snapshot,
 * while respecting explicit deletions tracked via tombstones.
 */
export function reconcileEntities<T extends { id: string; updatedAt?: string; createdAt?: string }>(
  idbList: T[] | null,
  mirrorList: T[],
  walList: T[],
  deletedIds: Set<string>
): { merged: T[]; idbNeedsHeal: boolean } {
  const byId = new Map<string, { item: T; priority: number }>();

  const ingest = (list: T[], priority: number) => {
    for (const item of list) {
      if (!item || !item.id || deletedIds.has(item.id)) continue;
      const existing = byId.get(item.id);
      if (!existing) {
        byId.set(item.id, { item, priority });
        continue;
      }
      const existingTs = getTimestampMs(existing.item);
      const nextTs = getTimestampMs(item);
      if (nextTs > existingTs || (nextTs === existingTs && priority >= existing.priority)) {
        byId.set(item.id, { item, priority });
      }
    }
  };

  // Order of priority on timestamp tie: idb (1) < mirror (2) < wal (3)
  ingest(idbList || [], 1);
  ingest(mirrorList || [], 2);
  ingest(walList || [], 3);

  const merged = Array.from(byId.values()).map((entry) => entry.item);

  // Determine whether IndexedDB missed any item or has older timestamp compared to merged
  let idbNeedsHeal = false;
  if (!idbList) {
    idbNeedsHeal = merged.length > 0;
  } else {
    const idbMap = new Map(idbList.filter((it) => it && it.id).map((it) => [it.id, it]));
    if (idbMap.size !== merged.length) {
      idbNeedsHeal = true;
    } else {
      for (const item of merged) {
        const inIdb = idbMap.get(item.id);
        if (!inIdb || getTimestampMs(item) > getTimestampMs(inIdb)) {
          idbNeedsHeal = true;
          break;
        }
      }
    }
  }

  return { merged, idbNeedsHeal };
}

export function loadOrdersReconciledFromLocalSync(existingOrders: Order[] = []): Order[] {
  const mirrorOrders = loadOrdersMirrorSync();
  const walOrders = readJsonArray<Order>(STORAGE_ORDERS_WAL_KEY);
  const deletedOrderIds = getDeletedIdsSet(STORAGE_DELETED_ORDERS_KEY);
  const { merged } = reconcileEntities(existingOrders, mirrorOrders, walOrders, deletedOrderIds);
  return sortOrdersSerialLatestTop(merged);
}

export function loadCustomersReconciledFromLocalSync(existingCustomers: Customer[] = []): Customer[] {
  const mirrorCustomers = loadCustomersMirrorSync();
  const walCustomers = readJsonArray<Customer>(STORAGE_CUSTOMERS_WAL_KEY);
  const deletedCustomerIds = getDeletedIdsSet(STORAGE_DELETED_CUSTOMERS_KEY);
  const { merged } = reconcileEntities(existingCustomers, mirrorCustomers, walCustomers, deletedCustomerIds);
  return merged;
}

export function findOrderInLocalStoresSync(orderId?: string | null, tokenNo?: string | null): Order | null {
  const all = loadOrdersReconciledFromLocalSync();
  const found = all.find(
    (o) =>
      (orderId && o.id === orderId) ||
      (orderId && String(o.tokenNo) === orderId) ||
      (tokenNo && String(o.tokenNo) === tokenNo)
  );
  return found || null;
}

/**
 * Synchronously persist to WAL + localStorage mirror, and immediately commit
 * BOTH customer and order together in a single atomic IndexedDB transaction.
 */
export function persistOrderAndCustomerDurable(
  order: Order,
  customer: Customer,
  allOrdersSnapshot?: Order[],
  allCustomersSnapshot?: Customer[]
): Promise<void> {
  // 1. Synchronous compact Write-Ahead Log (always fits even at thousands of orders)
  recordEntityWalSync(STORAGE_ORDERS_WAL_KEY, STORAGE_DELETED_ORDERS_KEY, order);
  recordEntityWalSync(STORAGE_CUSTOMERS_WAL_KEY, STORAGE_DELETED_CUSTOMERS_KEY, customer);

  // 2. Synchronous full array mirror (keeps localStorage in sync)
  if (allOrdersSnapshot) {
    saveOrdersMirrorSync(allOrdersSnapshot);
  }
  if (allCustomersSnapshot) {
    saveCustomersMirrorSync(allCustomersSnapshot);
  }

  // 3. Immediate single-transaction atomic IndexedDB commit
  return idbPersistOrderAndCustomer(order, customer).catch((err) => {
    console.error('Atomic order+customer IndexedDB save error:', err);
  });
}

export function persistOrderDurable(order: Order, allOrdersSnapshot?: Order[]): Promise<void> {
  recordEntityWalSync(STORAGE_ORDERS_WAL_KEY, STORAGE_DELETED_ORDERS_KEY, order);
  if (allOrdersSnapshot) {
    saveOrdersMirrorSync(allOrdersSnapshot);
  }
  return idbUpsertOrder(order).catch((err) => {
    console.error('IndexedDB order upsert error:', err);
  });
}

export function persistCustomerDurable(customer: Customer, allCustomersSnapshot?: Customer[]): Promise<void> {
  recordEntityWalSync(STORAGE_CUSTOMERS_WAL_KEY, STORAGE_DELETED_CUSTOMERS_KEY, customer);
  if (allCustomersSnapshot) {
    saveCustomersMirrorSync(allCustomersSnapshot);
  }
  return idbUpsertCustomer(customer).catch((err) => {
    console.error('IndexedDB customer upsert error:', err);
  });
}

export function deleteOrderDurable(orderId: string, remainingOrdersSnapshot?: Order[]): Promise<void> {
  addDeletedId(STORAGE_DELETED_ORDERS_KEY, orderId);
  removeEntityFromWalSync<Order>(STORAGE_ORDERS_WAL_KEY, orderId);
  if (remainingOrdersSnapshot) {
    saveOrdersMirrorSync(remainingOrdersSnapshot);
  }
  return idbDeleteOrder(orderId).catch((err) => {
    console.error('IndexedDB order delete error:', err);
  });
}

export function deleteCustomerDurable(customerId: string, remainingCustomersSnapshot?: Customer[]): Promise<void> {
  addDeletedId(STORAGE_DELETED_CUSTOMERS_KEY, customerId);
  removeEntityFromWalSync<Customer>(STORAGE_CUSTOMERS_WAL_KEY, customerId);
  if (remainingCustomersSnapshot) {
    saveCustomersMirrorSync(remainingCustomersSnapshot);
  }
  return idbDeleteCustomer(customerId).catch((err) => {
    console.error('IndexedDB customer delete error:', err);
  });
}

export function clearTombstonesForRestoreSync(): void {
  writeJsonSafe(STORAGE_DELETED_ORDERS_KEY, []);
  writeJsonSafe(STORAGE_DELETED_CUSTOMERS_KEY, []);
  writeJsonSafe(STORAGE_ORDERS_WAL_KEY, []);
  writeJsonSafe(STORAGE_CUSTOMERS_WAL_KEY, []);
}

export function getDefaultSettings(): AppSettings {
  return {
    shopInfo: { ...SHOP_INFO },
    theme: 'default_light',
    customDresses: PRIMARY_DRESS_TYPES.map((d, index) => {
      const isLower = d.type === 'pant_pajama' || d.type === 'selwar' || d.type === 'pant';
      const isSuit = d.type === 'court' || d.type === 'kabli_set';
      const defaultRates: Record<string, number> = {
        jubba: 650,
        arabian: 750,
        fara_punjabi: 450,
        madani: 800,
        pant_pajama: 220,
        selwar: 200,
        pant: 400,
        shirt: 350,
        koti: 500,
        court: 1200,
        kabli_set: 750,
        fotua: 350,
      };
      const defaultWages: Record<string, number> = {
        jubba: 350,
        arabian: 400,
        fara_punjabi: 250,
        madani: 450,
        pant_pajama: 120,
        selwar: 100,
        pant: 220,
        shirt: 200,
        koti: 250,
        court: 600,
        kabli_set: 450,
        fotua: 180,
      };
      return {
        id: `DRESS-${index + 1}`,
        label: d.label,
        type: d.type,
        defaultRate: defaultRates[d.type] || 400,
        defaultKarigorWage: DEFAULT_KARIGOR_BASE_RATES[d.type] ?? 185,
        category: isLower ? 'lower' : isSuit ? 'suit' : 'upper',
      };
    }),
    designOptions: { ...DEFAULT_DESIGN_OPTIONS },
    baseMakingRates: { ...DEFAULT_BASE_MAKING_RATES },
    designSurcharges: { ...DEFAULT_DESIGN_SURCHARGES },
    karigorBaseRates: { ...DEFAULT_KARIGOR_BASE_RATES },
    karigorDesignRates: { ...DEFAULT_KARIGOR_DESIGN_RATES },
    hiddenKarigorDesigns: [],
    hiddenDressTypes: [],
    catalog: [...DEFAULT_CATALOG_ITEMS],
  };
}

function normalizeDesignOptions(opts?: Partial<DesignOptionSettings>): DesignOptionSettings {
  const cleanPockets = (opts?.pockets || DEFAULT_DESIGN_OPTIONS.pockets).filter(
    (p) => p !== 'পকেট ছাড়া' && p !== 'পকেট ছাড়া'
  );
  const rawSleeves = opts?.sleeves || DEFAULT_DESIGN_OPTIONS.sleeves;
  const mappedSleeves = rawSleeves.map((s) =>
    s === 'কফ হাতা ৩" চওরা' || s === 'কফ হাতা ৩" চওড়া' ? 'কফ হাতা' : s
  );
  const cleanSleeves = Array.from(
    new Set(mappedSleeves.includes('কফ হাতা') ? mappedSleeves : [...mappedSleeves, 'কফ হাতা'])
  );
  const cleanZippers = (opts?.zippers || DEFAULT_DESIGN_OPTIONS.zippers).filter(
    (z) => z !== 'চেন ছাড়া' && z !== 'চেন ছাড়া'
  );
  const rawButtons = opts?.buttons || DEFAULT_DESIGN_OPTIONS.buttons;
  const cleanButtons = rawButtons.includes('স্নাপ বোতাম')
    ? rawButtons
    : [...rawButtons, 'স্নাপ বোতাম'];

  const cleanCollars = (opts?.collars && opts.collars.length > 0 ? opts.collars : DEFAULT_DESIGN_OPTIONS.collars).filter(
    (c) => c !== '২ ইঞ্চি কলার' && c !== '২ইঞ্চি কলার' && c !== 'ডাবল প্লেট' && c !== 'ডাবলপ্লেট'
  );

  return {
    collars: cleanCollars.length > 0 ? cleanCollars : DEFAULT_DESIGN_OPTIONS.collars,
    pockets: cleanPockets.length > 0 ? cleanPockets : DEFAULT_DESIGN_OPTIONS.pockets,
    sleeves: cleanSleeves,
    zippers: cleanZippers.length > 0 ? cleanZippers : DEFAULT_DESIGN_OPTIONS.zippers,
    buttons: cleanButtons,
  };
}

/**
 * Load complete dataset from IndexedDB asynchronously.
 */
export async function loadInitialDataFromIDB(): Promise<{
  customers: Customer[];
  orders: Order[];
  karigors: Karigor[];
  karigorPayments: KarigorPayment[];
  settings: AppSettings;
}> {
  // Purge any old mock data once to guarantee a fresh, empty slate
  await purgeOldDemoDataOnce();

  // Also request permanent storage quota from browser
  await requestPersistentStorage();

  const [idbCustomers, idbOrders, karigors, karigorPayments, storedSettings] = await Promise.all([
    idbGetCustomers().catch(() => null),
    idbGetOrders().catch(() => null),
    idbGetKarigors().catch(() => []),
    idbGetKarigorPayments().catch(() => []),
    idbGetSettings().catch(() => null),
  ]);

  const mirrorCustomers = loadCustomersMirrorSync();
  const mirrorOrders = loadOrdersMirrorSync();
  const walCustomers = readJsonArray<Customer>(STORAGE_CUSTOMERS_WAL_KEY);
  const walOrders = readJsonArray<Order>(STORAGE_ORDERS_WAL_KEY);
  const deletedCustomers = getDeletedIdsSet(STORAGE_DELETED_CUSTOMERS_KEY);
  const deletedOrders = getDeletedIdsSet(STORAGE_DELETED_ORDERS_KEY);

  const custReconciled = reconcileEntities(idbCustomers, mirrorCustomers, walCustomers, deletedCustomers);
  const orderReconciled = reconcileEntities(idbOrders, mirrorOrders, walOrders, deletedOrders);

  const resolvedCustomers = custReconciled.merged;
  const resolvedOrders = sortOrdersSerialLatestTop(orderReconciled.merged);

  // Self-heal IndexedDB & mirror immediately if WAL/mirror had unsynced orders or customers
  if (custReconciled.idbNeedsHeal) {
    saveCustomersMirrorSync(resolvedCustomers);
    idbSaveCustomers(resolvedCustomers).catch((err) => console.warn('Customer heal sync warning:', err));
  }
  if (orderReconciled.idbNeedsHeal) {
    saveOrdersMirrorSync(resolvedOrders);
    idbSaveOrders(resolvedOrders).catch((err) => console.warn('Order heal sync warning:', err));
  }

  const defaultSet = getDefaultSettings();
  const settings: AppSettings = storedSettings
    ? {
        ...defaultSet,
        ...storedSettings,
        designOptions: normalizeDesignOptions(storedSettings.designOptions),
        baseMakingRates: storedSettings.baseMakingRates || defaultSet.baseMakingRates,
        designSurcharges: storedSettings.designSurcharges || defaultSet.designSurcharges,
        karigorBaseRates: storedSettings.karigorBaseRates || defaultSet.karigorBaseRates,
        karigorDesignRates: storedSettings.karigorDesignRates || defaultSet.karigorDesignRates,
        hiddenKarigorDesigns: storedSettings.hiddenKarigorDesigns || [],
        hiddenDressTypes: storedSettings.hiddenDressTypes || [],
        catalog: storedSettings.catalog && storedSettings.catalog.length > 0 ? storedSettings.catalog : defaultSet.catalog,
      }
    : defaultSet;

  return {
    customers: resolvedCustomers,
    orders: resolvedOrders,
    karigors: karigors || [],
    karigorPayments: karigorPayments || [],
    settings,
  };
}

/**
 * Save customers into IndexedDB (+ sync localStorage mirror)
 */
export async function saveIDBCustomers(customers: Customer[]): Promise<void> {
  saveCustomersMirrorSync(customers);
  await idbSaveCustomers(customers);
}

/**
 * Save orders into IndexedDB (+ sync localStorage mirror)
 */
export async function saveIDBOrders(orders: Order[]): Promise<void> {
  saveOrdersMirrorSync(orders);
  await idbSaveOrders(orders);
}

/**
 * Save karigors into IndexedDB
 */
export async function saveIDBKarigors(karigors: Karigor[]): Promise<void> {
  await idbSaveKarigors(karigors);
}

/**
 * Save karigor payments into IndexedDB
 */
export async function saveIDBKarigorPayments(payments: KarigorPayment[]): Promise<void> {
  await idbSaveKarigorPayments(payments);
}

/**
 * Save settings into IndexedDB
 */
export async function saveIDBSettings(settings: AppSettings): Promise<void> {
  await idbSaveSettings(settings);
}

// Synchronous fallbacks for instant access if needed
export function getLocalCustomers(): Customer[] {
  return [];
}

export function saveLocalCustomers(customers: Customer[]): void {
  saveIDBCustomers(customers).catch(console.error);
}

export function getLocalOrders(): Order[] {
  return [];
}

export function saveLocalOrders(orders: Order[]): void {
  saveIDBOrders(orders).catch(console.error);
}

export function getLocalKarigors(): Karigor[] {
  return [];
}

export function saveLocalKarigors(karigors: Karigor[]): void {
  saveIDBKarigors(karigors).catch(console.error);
}

export function getLocalKarigorPayments(): KarigorPayment[] {
  return [];
}

export function saveLocalKarigorPayments(payments: KarigorPayment[]): void {
  saveIDBKarigorPayments(payments).catch(console.error);
}

export function getLocalSettings(): AppSettings {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_SETTINGS_KEY) : null;
    if (raw) {
      const parsed = JSON.parse(raw);
      const def = getDefaultSettings();
      return {
        shopInfo: { ...SHOP_INFO, ...(parsed.shopInfo || {}) },
        theme: parsed.theme || 'default_light',
        customDresses: Array.isArray(parsed.customDresses) && parsed.customDresses.length > 0
          ? parsed.customDresses
          : def.customDresses,
        designOptions: normalizeDesignOptions(parsed.designOptions),
        baseMakingRates: parsed.baseMakingRates || def.baseMakingRates,
        designSurcharges: parsed.designSurcharges || def.designSurcharges,
        karigorBaseRates: parsed.karigorBaseRates || def.karigorBaseRates,
        karigorDesignRates: parsed.karigorDesignRates || def.karigorDesignRates,
        hiddenKarigorDesigns: parsed.hiddenKarigorDesigns || [],
        hiddenDressTypes: parsed.hiddenDressTypes || [],
        catalog: parsed.catalog || def.catalog,
      };
    }
  } catch (err) {
    console.error('Failed to load settings', err);
  }
  return getDefaultSettings();
}

export function saveLocalSettings(settings: AppSettings): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    }
    saveIDBSettings(settings).catch(console.error);
  } catch (err) {
    console.error('Failed to save settings', err);
  }
}

export function getLastBackupDate(): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_LAST_BACKUP_KEY) : null;
  } catch {
    return null;
  }
}

export function setLastBackupDate(dateStr: string): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_LAST_BACKUP_KEY, dateStr);
    }
    idbSetMeta(STORAGE_LAST_BACKUP_KEY, dateStr).catch(() => {});
  } catch {
    // silent
  }
}

/**
 * Save complete backup directly to Windows Local Drive.
 * Tries Windows File System Access API (showSaveFilePicker) first,
 * or falls back to seamless browser download.
 */
export async function exportBackupToLocalDrive(
  customers: Customer[], 
  orders: Order[],
  karigors: Karigor[] = [],
  karigorPayments: KarigorPayment[] = []
): Promise<{ success: boolean; filename: string }> {
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];
  const timeStr = `${String(now.getHours()).padStart(2, '0')}-${String(now.getMinutes()).padStart(2, '0')}`;
  const filename = `IV_Tailors_Backup_${dateStr}_${timeStr}.json`;

  const backupData = {
    app: 'IV Tailors Tailoring Management',
    storageEngine: 'IndexedDB',
    shop: 'আই.ভি টেইলার্স - মো: আজিজার রহমান',
    address: 'সুলতান মোড়, বদরগঞ্জ রোড, রংপুর',
    backupCreatedAt: now.toISOString(),
    totalCustomers: customers.length,
    totalOrders: orders.length,
    customers,
    orders,
    karigors,
    karigorPayments
  };

  const jsonString = JSON.stringify(backupData, null, 2);

  // Check if Native File System Access API is supported (Chrome/Edge on Windows 10)
  if (typeof window !== 'undefined' && 'showSaveFilePicker' in window) {
    try {
      const pickerOpts = {
        suggestedName: filename,
        types: [
          {
            description: 'IV Tailors Backup File (*.json)',
            accept: {
              'application/json': ['.json'],
            },
          },
        ],
      };
      // @ts-expect-error File System Access API types
      const handle = await window.showSaveFilePicker(pickerOpts);
      const writable = await handle.createWritable();
      await writable.write(jsonString);
      await writable.close();
      setLastBackupDate(now.toISOString());
      return { success: true, filename };
    } catch (err: unknown) {
      if ((err as { name?: string }).name === 'AbortError') {
        return { success: false, filename };
      }
      console.warn('File System Access API failed, falling back to download', err);
    }
  }

  // Fallback: standard blob download to Windows Downloads folder
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  setLastBackupDate(now.toISOString());
  return { success: true, filename };
}

/**
 * Import backup file from Local Drive
 */
export async function importBackupFromLocalFile(file: File): Promise<{
  customers: Customer[];
  orders: Order[];
  karigors?: Karigor[];
  karigorPayments?: KarigorPayment[];
  date?: string;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const parsed = JSON.parse(text);

        if (!parsed || (!Array.isArray(parsed.customers) && !Array.isArray(parsed.orders))) {
          throw new Error('অকার্যকর ব্যাকআপ ফাইল');
        }

        const customers = Array.isArray(parsed.customers) ? parsed.customers : [];
        const orders = Array.isArray(parsed.orders) ? parsed.orders : [];
        const karigors = Array.isArray(parsed.karigors) ? parsed.karigors : undefined;
        const karigorPayments = Array.isArray(parsed.karigorPayments) ? parsed.karigorPayments : undefined;

        resolve({
          customers,
          orders,
          karigors,
          karigorPayments,
          date: parsed.backupCreatedAt
        });
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('ফাইল পড়তে সমস্যা হয়েছে'));
    reader.readAsText(file);
  });
}

/**
 * Export Customer list to Excel-compatible CSV
 */
export function exportCustomersToCSV(customers: Customer[]): void {
  const headers = ['কাস্টমার আইডি', 'নাম', 'মোবাইল নম্বর', 'বিকল্প মোবাইল', 'ঠিকানা', 'পাঞ্জাবি মাপ (লম্বা/বুক/কোমর/পুট/হাতা/কলার)', 'নোট', 'তারিখ'];
  const rows = customers.map(c => {
    const p = c.savedMeasurements?.punjabi;
    const measStr = p ? `ল:${p.length || '-'}, বু:${p.chest || '-'}, কো:${p.waist || '-'}, পু:${p.shoulder || '-'}, হা:${p.sleeve || '-'}, ক:${p.collar || '-'}` : 'নেই';
    return [
      `"${c.id}"`,
      `"${c.name}"`,
      `"${c.phone}"`,
      `"${c.altPhone || ''}"`,
      `"${c.address || ''}"`,
      `"${measStr}"`,
      `"${c.notes || ''}"`,
      `"${c.createdAt ? new Date(c.createdAt).toLocaleDateString('bn-BD') : ''}"`
    ];
  });

  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `IV_Tailors_Customers_${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
