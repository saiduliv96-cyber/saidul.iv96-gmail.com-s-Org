import { Order } from '../types';

const normalizeDigits = (str: string | number | undefined | null): string => {
  if (str === undefined || str === null) return '';
  const bn = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(str).replace(/[০-৯]/g, (d) => String(bn.indexOf(d)));
};

/**
 * Extract numeric order serial number from tokenNo or orderNumber
 */
export const parseOrderSerialNumber = (order: Order): number => {
  const raw = order.tokenNo ?? '';
  const cleaned = normalizeDigits(raw).replace(/[^0-9]/g, '');
  const parsed = parseInt(cleaned, 10);
  return Number.isFinite(parsed) ? parsed : 0;
};

/**
 * Sort orders strictly by Order Number serial (descending: highest/latest order at the top),
 * breaking ties by createdAt timestamp (newest first), then id.
 */
export const sortOrdersSerialLatestTop = (orders: Order[]): Order[] => {
  return [...orders].sort((a, b) => {
    const tokenA = parseOrderSerialNumber(a);
    const tokenB = parseOrderSerialNumber(b);
    if (tokenB !== tokenA) {
      return tokenB - tokenA;
    }

    const timeA = new Date(a.createdAt || a.orderDate || 0).getTime() || 0;
    const timeB = new Date(b.createdAt || b.orderDate || 0).getTime() || 0;
    if (timeB !== timeA) {
      return timeB - timeA;
    }

    return String(b.id || '').localeCompare(String(a.id || ''));
  });
};
