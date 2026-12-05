import { Order, DRESS_TYPE_LABELS } from '../types';

// এখানে সরাসরি আপনার কপি করা Google Apps Script Web App URL এবং Google Sheet লিংক বসাতে পারেন,
// অথবা অ্যাপের ড্যাশবোর্ডে "Google Sheet এ ব্যাকআপ দেখুন" বাটনে ক্লিক করে সেটআপ পপআপে সেভ করতে পারেন।
export const DEFAULT_APPS_SCRIPT_URL = '';
export const DEFAULT_GOOGLE_SHEET_URL = '';

export const GOOGLE_SHEET_CONFIG_KEY = 'iv_tailors_google_sheet_config_v1';
export const GOOGLE_SHEET_QUEUE_KEY = 'iv_tailors_gsheet_pending_queue_v1';

export interface GoogleSheetConfig {
  webAppUrl: string;
  sheetUrl: string;
}

export type SheetSyncAction =
  | 'save_order'
  | 'update_order'
  | 'payment'
  | 'delivery_payment'
  | 'status_update';

export interface SheetSyncPayload {
  queueId: string;
  action: SheetSyncAction;
  orderId: string;
  tokenNo: number;
  orderDate: string;
  deliveryDate: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  itemsSummary: string;
  totalPieces: number;
  totalAmount: number;
  advancePaid: number;
  dueAmount: number;
  paidAmountNow: number;
  paymentStatus: Order['paymentStatus'];
  orderStatus: Order['orderStatus'];
  notes: string;
  timestamp: string;
  itemsJson: string;
}

export interface SheetSyncResult {
  synced: boolean;
  queued: boolean;
  reason?: 'offline' | 'no_url' | 'error';
  pendingCount: number;
}

export function loadGoogleSheetConfig(): GoogleSheetConfig {
  try {
    const raw = localStorage.getItem(GOOGLE_SHEET_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        webAppUrl:
          typeof parsed.webAppUrl === 'string' && parsed.webAppUrl.trim()
            ? parsed.webAppUrl.trim()
            : DEFAULT_APPS_SCRIPT_URL,
        sheetUrl:
          typeof parsed.sheetUrl === 'string' && parsed.sheetUrl.trim()
            ? parsed.sheetUrl.trim()
            : DEFAULT_GOOGLE_SHEET_URL,
      };
    }
  } catch {
    // ignore storage read error
  }
  return {
    webAppUrl: DEFAULT_APPS_SCRIPT_URL,
    sheetUrl: DEFAULT_GOOGLE_SHEET_URL,
  };
}

export function saveGoogleSheetConfig(config: GoogleSheetConfig): GoogleSheetConfig {
  const sanitized: GoogleSheetConfig = {
    webAppUrl: (config.webAppUrl || '').trim(),
    sheetUrl: (config.sheetUrl || '').trim(),
  };
  try {
    localStorage.setItem(GOOGLE_SHEET_CONFIG_KEY, JSON.stringify(sanitized));
  } catch {
    // ignore storage write error
  }
  return sanitized;
}

export function getPendingGoogleSheetQueue(): SheetSyncPayload[] {
  try {
    const raw = localStorage.getItem(GOOGLE_SHEET_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function savePendingGoogleSheetQueue(queue: SheetSyncPayload[]): void {
  try {
    localStorage.setItem(GOOGLE_SHEET_QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // ignore storage write error
  }
}

export function enqueuePendingGoogleSheetPayload(payload: SheetSyncPayload): SheetSyncPayload[] {
  const current = getPendingGoogleSheetQueue();
  const next = [...current, payload];
  savePendingGoogleSheetQueue(next);
  return next;
}

export function buildOrderSheetPayload(
  order: Order,
  action: SheetSyncAction,
  paidAmountNow = 0
): SheetSyncPayload {
  const items = Array.isArray(order.items) ? order.items : [];
  const totalPieces = items.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);
  const itemsSummary = items
    .map((item) => `${DRESS_TYPE_LABELS[item.dressType] || item.title} (${item.quantity || 1})`)
    .join(', ');

  return {
    queueId: `GS-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    action,
    orderId: order.id,
    tokenNo: order.tokenNo,
    orderDate: order.orderDate || '',
    deliveryDate: order.deliveryDate || '',
    customerId: order.customerId || '',
    customerName: order.customerName || '',
    customerPhone: order.customerPhone || '',
    customerAddress: order.customerAddress || '',
    itemsSummary,
    totalPieces,
    totalAmount: Number(order.totalAmount) || 0,
    advancePaid: Number(order.advancePaid) || 0,
    dueAmount: Number(order.dueAmount) || 0,
    paidAmountNow: Number(paidAmountNow) || 0,
    paymentStatus: order.paymentStatus,
    orderStatus: order.orderStatus,
    notes: order.notes || '',
    timestamp: new Date().toISOString(),
    itemsJson: JSON.stringify(items),
  };
}

export async function postPayloadToAppsScript(
  webAppUrl: string,
  payload: SheetSyncPayload
): Promise<boolean> {
  const trimmedUrl = (webAppUrl || '').trim();
  if (!trimmedUrl) return false;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 10000);

  try {
    // Google Apps Script Web Apps block CORS preflight for application/json;
    // text/plain keeps it a simple CORS request while JSON.parse(e.postData.contents) still works in doPost(e).
    const response = await fetch(trimmedUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
      signal: controller.signal,
    });

    return response.ok;
  } catch {
    return false;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function syncOrderToGoogleSheet(
  order: Order,
  action: SheetSyncAction,
  paidAmountNow = 0
): Promise<SheetSyncResult> {
  const payload = buildOrderSheetPayload(order, action, paidAmountNow);
  const config = loadGoogleSheetConfig();

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const queue = enqueuePendingGoogleSheetPayload(payload);
    return {
      synced: false,
      queued: true,
      reason: 'offline',
      pendingCount: queue.length,
    };
  }

  if (!config.webAppUrl) {
    const queue = enqueuePendingGoogleSheetPayload(payload);
    return {
      synced: false,
      queued: true,
      reason: 'no_url',
      pendingCount: queue.length,
    };
  }

  const ok = await postPayloadToAppsScript(config.webAppUrl, payload);
  if (!ok) {
    const queue = enqueuePendingGoogleSheetPayload(payload);
    return {
      synced: false,
      queued: true,
      reason: 'error',
      pendingCount: queue.length,
    };
  }

  return {
    synced: true,
    queued: false,
    pendingCount: getPendingGoogleSheetQueue().length,
  };
}

let isFlushingQueue = false;

export async function flushPendingGoogleSheetQueue(): Promise<{
  flushedCount: number;
  remainingCount: number;
}> {
  if (isFlushingQueue) {
    return { flushedCount: 0, remainingCount: getPendingGoogleSheetQueue().length };
  }

  const config = loadGoogleSheetConfig();
  const queue = getPendingGoogleSheetQueue();
  if (
    queue.length === 0 ||
    !config.webAppUrl ||
    (typeof navigator !== 'undefined' && !navigator.onLine)
  ) {
    return { flushedCount: 0, remainingCount: queue.length };
  }

  isFlushingQueue = true;
  let flushedCount = 0;

  try {
    let workingQueue = [...queue];
    while (workingQueue.length > 0) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        break;
      }
      const nextItem = workingQueue[0];
      const ok = await postPayloadToAppsScript(config.webAppUrl, nextItem);
      if (!ok) {
        break;
      }
      workingQueue = workingQueue.slice(1);
      savePendingGoogleSheetQueue(workingQueue);
      flushedCount += 1;
    }
    return { flushedCount, remainingCount: workingQueue.length };
  } finally {
    isFlushingQueue = false;
  }
}

export const SAMPLE_APPS_SCRIPT_CODE = `function doPost(e) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName('Orders') || ss.insertSheet('Orders');

    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        'Timestamp', 'Action', 'Order ID', 'Token No', 'Order Date', 'Delivery Date',
        'Customer Name', 'Phone', 'Address', 'Items', 'Pieces',
        'Total', 'Advance/Paid', 'Due', 'Paid Now', 'Payment Status', 'Order Status', 'Notes'
      ]);
    }

    var data = JSON.parse(e.postData.contents);
    sheet.appendRow([
      data.timestamp || new Date().toISOString(),
      data.action || 'save_order',
      data.orderId || '',
      data.tokenNo || '',
      data.orderDate || '',
      data.deliveryDate || '',
      data.customerName || '',
      data.customerPhone || '',
      data.customerAddress || '',
      data.itemsSummary || '',
      data.totalPieces || 0,
      data.totalAmount || 0,
      data.advancePaid || 0,
      data.dueAmount || 0,
      data.paidAmountNow || 0,
      data.paymentStatus || '',
      data.orderStatus || '',
      data.notes || ''
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({ status: 'ok' }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'error', message: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}`;
