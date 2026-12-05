import { Order, SHOP_INFO } from '../types';
import { formatDisplayDate } from './dateFormatter';

export type SmsTemplateType = 'ready' | 'delivered' | 'confirmed' | 'due_reminder' | 'custom';
export type SmsFormatMode = 'short_sms' | 'detailed_whatsapp';

const BENGALI_DIGITS: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

/**
 * Converts Bengali numerals to English numerals and strips non-digit characters
 */
export function normalizePhoneDigits(phone: string): string {
  if (!phone) return '';
  const english = phone.replace(/[০-৯]/g, (ch) => BENGALI_DIGITS[ch] ?? ch);
  return english.replace(/[^0-9]/g, '');
}

export function isMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iPhone|iPad|iPod/i.test(navigator.userAgent);
}

export function isRunningInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

/**
 * Formats a Bangladeshi mobile number for WhatsApp link
 * Returns format like 8801716576690
 */
export function formatPhoneForWhatsApp(phone: string): string {
  let digits = normalizePhoneDigits(phone);
  if (!digits) return '';
  if (digits.startsWith('00880')) {
    digits = digits.slice(2);
  }
  if (digits.startsWith('880')) {
    return digits;
  }
  if (digits.startsWith('0')) {
    return `88${digits}`;
  }
  if (digits.startsWith('1')) {
    return `880${digits}`;
  }
  return digits;
}

/**
 * Formats a Bangladeshi mobile number for local device SMS (sms: protocol)
 * Returns format like 01716576690
 */
export function formatPhoneForSms(phone: string): string {
  let digits = normalizePhoneDigits(phone);
  if (!digits) return '';
  if (digits.startsWith('00880')) {
    digits = digits.slice(4);
  } else if (digits.startsWith('880')) {
    digits = digits.slice(2);
  }
  if (digits.startsWith('1') && digits.length === 10) {
    return `0${digits}`;
  }
  return digits;
}

/**
 * Builds an OS-compatible sms: URI (iOS uses &body=, Android/others use ?body=)
 */
export function buildSmsUri(phone: string, message: string): string {
  const localNumber = formatPhoneForSms(phone);
  if (!localNumber) return '';
  const cleanMsg = (message || '').trim();
  if (!cleanMsg) return `sms:${localNumber}`;
  const encoded = encodeURIComponent(cleanMsg);
  const separator = isIosDevice() ? '&' : '?';
  return `sms:${localNumber}${separator}body=${encoded}`;
}

/**
 * Builds a WhatsApp wa.me URI
 */
export function buildWhatsAppUri(phone: string, message: string): string {
  const waNumber = formatPhoneForWhatsApp(phone);
  if (!waNumber) return '';
  const encoded = encodeURIComponent((message || '').trim());
  return `https://wa.me/${waNumber}?text=${encoded}`;
}

/**
 * Safely copies text to clipboard with fallback for restricted iframe contexts
 */
export async function copyTextSafely(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function formatCompactDate(dateStr?: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const [y, m, d] = parts;
    return `${d}/${m}/${y.slice(-2)}`;
  }
  return formatDisplayDate(dateStr);
}

/**
 * Generates short 1-SMS Bangla messages (<= 70 characters) for general/bulk SMS
 */
export function generateShortSmsMessage(
  type: SmsTemplateType,
  order: Order,
  customText?: string
): string {
  const orderNumber = order.tokenNo;
  const due = order.dueAmount;
  const delDate = formatCompactDate(order.deliveryDate);

  switch (type) {
    case 'ready':
      return 'আপনার পোশাকটি প্রস্তুত। ট্রায়াল দিয়ে নিয়ে যাবেন। আই.ভি টেইলার্স রংপুর';

    case 'delivered':
      return `অর্ডার #${orderNumber} ডেলিভারি হয়েছে। ধন্যবাদ। আই.ভি টেইলার্স রংপুর`;

    case 'confirmed':
      return `অর্ডার #${orderNumber} গৃহীত। ডেলিভারি ${delDate}। আই.ভি টেইলার্স রংপুর`;

    case 'due_reminder':
      return `অর্ডার #${orderNumber} এর বকেয়া ৳${due} পরিশোধ করুন। আই.ভি টেইলার্স রংপুর`;

    case 'custom':
      return customText || '';

    default:
      return '';
  }
}

/**
 * Generates detailed pre-composed Bangla messages for WhatsApp
 */
export function generateCustomerMessage(
  type: SmsTemplateType,
  order: Order,
  customText?: string
): string {
  const shopPhone = SHOP_INFO.phones[0] || '01716576690';
  const orderNumber = order.tokenNo;
  const customerName = order.customerName || 'সম্মানিত গ্রাহক';
  const due = order.dueAmount;

  switch (type) {
    case 'ready':
      return `আসসালামু আলাইকুম ${customerName}, আই.ভি টেইলার্স (রংপুর) থেকে জানানো যাচ্ছে যে, আপনার অর্ডার নং #${orderNumber} এর পোশাক সেলাই সম্পন্ন ও ডেলিভারির জন্য প্রস্তুত হয়েছে। অবশিষ্ট বকেয়া: ৳${due}। মেমোটি সঙ্গে নিয়ে দোকানে এসে ট্রায়াল দিয়ে পোশাক বুঝে নেওয়ার অনুরোধ রইল। ধন্যবাদ - ${SHOP_INFO.proprietor} (${shopPhone})।`;

    case 'delivered':
      return `আসসালামু আলাইকুম ${customerName}, আই.ভি টেইলার্স থেকে আপনার অর্ডার নং #${orderNumber} এর পোশাক ডেলিভারি নেওয়ার জন্য আন্তরিক ধন্যবাদ। আমাদের কাজের মান ও ফিটিংস কেমন লেগেছে জানাবেন। আপনার শুভকামনায় - ${SHOP_INFO.name}, সুলতান মোড়, রংপুর। মোবাইল: ${shopPhone}।`;

    case 'confirmed':
      return `আসসালামু আলাইকুম ${customerName}, ${SHOP_INFO.name}-এ আপনার নতুন অর্ডার সফলভাবে গৃহীত হয়েছে। অর্ডার নং: #${orderNumber}, মোট বিল: ৳${order.totalAmount}, অগ্রিম জমা: ৳${order.advancePaid}, অবশিষ্ট বকেয়া: ৳${due}। সম্ভাব্য ডেলিভারি তারিখ: ${formatDisplayDate(order.deliveryDate)}। ধন্যবাদ - ${SHOP_INFO.name}, মোবাইল: ${shopPhone}।`;

    case 'due_reminder':
      return `আসসালামু আলাইকুম ${customerName}, ${SHOP_INFO.name}-এ আপনার অর্ডার নং #${orderNumber} এর অবশিষ্ট বকেয়া ৳${due} রয়েছে। বকেয়া পরিশোধের জন্য অনুরোধ করা হলো। বিকাশ বা যোগাযোগ: ${shopPhone}। ধন্যবাদ - ${SHOP_INFO.proprietor}।`;

    case 'custom':
      return customText || '';

    default:
      return '';
  }
}

/**
 * Opens WhatsApp Web or App with pre-filled customer number and message
 */
export function sendViaWhatsApp(phone: string, message: string): { ok: boolean; error?: string } {
  const waUrl = buildWhatsAppUri(phone, message);
  if (!waUrl) {
    return { ok: false, error: 'সঠিক মোবাইল নম্বর পাওয়া যায়নি!' };
  }
  try {
    const link = document.createElement('a');
    link.href = waUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return { ok: true };
  } catch {
    return { ok: false, error: 'হোয়াটসঅ্যাপ খোলা যায়নি!' };
  }
}

/**
 * Opens the native SMS app on mobile devices (escaping iframe via anchor target)
 * and safely copies message to clipboard as fallback
 */
export async function sendViaGeneralSms(
  phone: string,
  message: string
): Promise<{ opened: boolean; copied: boolean; smsUrl: string; error?: string }> {
  const smsUrl = buildSmsUri(phone, message);
  const mobile = isMobileDevice();

  if (!smsUrl) {
    return {
      opened: false,
      copied: false,
      smsUrl: '',
      error: 'সঠিক মোবাইল নম্বর পাওয়া যায়নি!',
    };
  }

  let triggered = false;
  try {
    const link = document.createElement('a');
    link.href = smsUrl;
    if (isRunningInIframe()) {
      link.target = isIosDevice() ? '_top' : '_blank';
      link.rel = 'noopener noreferrer';
    }
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggered = mobile;
  } catch (e) {
    console.warn('SMS url trigger failed', e);
  }

  const copied = await copyTextSafely(message);
  return { opened: triggered, copied, smsUrl };
}
