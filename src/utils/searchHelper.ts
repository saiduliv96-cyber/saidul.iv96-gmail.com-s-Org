import { Customer, Order } from '../types';

export type SearchFieldType = 'all' | 'phone' | 'name' | 'orderNo';

export interface SearchFieldOption {
  value: SearchFieldType;
  label: string;
  shortLabel: string;
  placeholder: string;
}

export const SEARCH_FIELD_OPTIONS: SearchFieldOption[] = [
  {
    value: 'all',
    label: 'সব বিষয় (নাম/মোবাইল/অর্ডার)',
    shortLabel: 'সব বিষয়',
    placeholder: 'নাম, মোবাইল নম্বর বা অর্ডার নং লিখুন...',
  },
  {
    value: 'phone',
    label: 'মোবাইল নম্বর',
    shortLabel: 'মোবাইল নম্বর',
    placeholder: 'মোবাইল নম্বর লিখুন (যেমন: 01716...)...',
  },
  {
    value: 'name',
    label: 'নাম (কাস্টমার)',
    shortLabel: 'নাম',
    placeholder: 'কাস্টমারের নাম লিখুন...',
  },
  {
    value: 'orderNo',
    label: 'অর্ডার নম্বর',
    shortLabel: 'অর্ডার নম্বর',
    placeholder: 'অর্ডার নম্বর লিখুন (যেমন: 101)...',
  },
];

export const getSearchFieldPlaceholder = (field: SearchFieldType, fallback?: string): string => {
  const found = SEARCH_FIELD_OPTIONS.find((opt) => opt.value === field);
  if (!found) return fallback || 'খুঁজুন...';
  if (field === 'all' && fallback) return fallback;
  return found.placeholder;
};

export const getSearchFieldShortLabel = (field: SearchFieldType): string => {
  return SEARCH_FIELD_OPTIONS.find((opt) => opt.value === field)?.shortLabel || 'সব বিষয়';
};

// Convert Bengali digits (০-৯) to English digits (0-9) for seamless numeric search
export const normalizeSearchDigits = (input: string): string => {
  if (!input) return '';
  const bnDigits = '০১২৩৪৫৬৭৮৯';
  return input.replace(/[০-৯]/g, (d) => String(bnDigits.indexOf(d)));
};

export const matchesOrderBySearchField = (
  order: Order,
  query: string,
  field: SearchFieldType = 'all',
  customerAltPhone?: string
): boolean => {
  const raw = query.trim();
  if (!raw) return true;

  const q = raw.toLowerCase();
  const qNorm = normalizeSearchDigits(q);
  const qPhone = qNorm.replace(/[\s\-+]/g, '');
  const cleanOrderNum = qNorm.replace(/^[#№\s]+/, '');

  const phoneNorm = normalizeSearchDigits(order.customerPhone || '').replace(/[\s\-+]/g, '');
  const altPhoneNorm = normalizeSearchDigits(customerAltPhone || '').replace(/[\s\-+]/g, '');
  const nameLower = (order.customerName || '').toLowerCase();
  const tokenStr = String(order.tokenNo ?? '');
  const addressLower = (order.customerAddress || '').toLowerCase();

  if (field === 'phone') {
    if (!qPhone) return false;
    return phoneNorm.includes(qPhone) || (!!altPhoneNorm && altPhoneNorm.includes(qPhone));
  }

  if (field === 'name') {
    return nameLower.includes(q);
  }

  if (field === 'orderNo') {
    if (!cleanOrderNum) return false;
    return (
      tokenStr.includes(cleanOrderNum) ||
      `#${tokenStr}`.toLowerCase().includes(qNorm) ||
      order.id.toLowerCase().includes(q)
    );
  }

  // 'all'
  return (
    nameLower.includes(q) ||
    (!!qPhone && (phoneNorm.includes(qPhone) || (!!altPhoneNorm && altPhoneNorm.includes(qPhone)))) ||
    (!!cleanOrderNum && tokenStr.includes(cleanOrderNum)) ||
    `#${tokenStr}`.toLowerCase().includes(qNorm) ||
    order.id.toLowerCase().includes(q) ||
    addressLower.includes(q) ||
    (order.deliveryDate || '').includes(qNorm) ||
    (order.items || []).some((it) => (it.title || '').toLowerCase().includes(q))
  );
};

export const matchesCustomerBySearchField = (
  customer: Customer,
  customerOrders: Order[],
  query: string,
  field: SearchFieldType = 'all'
): boolean => {
  const raw = query.trim();
  if (!raw) return true;

  const q = raw.toLowerCase();
  const qNorm = normalizeSearchDigits(q);
  const qPhone = qNorm.replace(/[\s\-+]/g, '');
  const cleanOrderNum = qNorm.replace(/^[#№\s]+/, '');

  const phoneNorm = normalizeSearchDigits(customer.phone || '').replace(/[\s\-+]/g, '');
  const altPhoneNorm = normalizeSearchDigits(customer.altPhone || '').replace(/[\s\-+]/g, '');
  const nameLower = (customer.name || '').toLowerCase();
  const addressLower = (customer.address || '').toLowerCase();

  const matchesOrderNo = customerOrders.some((o) => {
    const tokenStr = String(o.tokenNo ?? '');
    return (
      (!!cleanOrderNum && (tokenStr === cleanOrderNum || tokenStr.includes(cleanOrderNum))) ||
      `#${tokenStr}`.toLowerCase().includes(qNorm) ||
      o.id.toLowerCase().includes(q)
    );
  });

  if (field === 'phone') {
    if (!qPhone) return false;
    return phoneNorm.includes(qPhone) || (!!altPhoneNorm && altPhoneNorm.includes(qPhone));
  }

  if (field === 'name') {
    return nameLower.includes(q);
  }

  if (field === 'orderNo') {
    return matchesOrderNo;
  }

  // 'all'
  return (
    nameLower.includes(q) ||
    (!!qPhone && (phoneNorm.includes(qPhone) || (!!altPhoneNorm && altPhoneNorm.includes(qPhone)))) ||
    addressLower.includes(q) ||
    matchesOrderNo
  );
};
