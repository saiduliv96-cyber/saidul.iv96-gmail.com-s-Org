/**
 * Utility functions for date formatting across the application.
 * Ensures all dates are displayed as "দিন-মাস-বছর" (DD-MM-YYYY)
 * instead of "বছর-মাস-দিন" (YYYY-MM-DD).
 */

const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const BENGALI_MONTHS = [
  'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'
];

/**
 * Converts any date string (e.g. "2026-09-23", "2026-09-23T10:00:00.000Z")
 * into standard Day-Month-Year format: "DD-MM-YYYY" (e.g. "23-09-2026").
 */
export function formatDisplayDate(dateStr?: string | null): string {
  if (!dateStr) return '';
  const trimmed = String(dateStr).trim();
  if (!trimmed) return '';

  const dateOnly = trimmed.split('T')[0];

  // If already DD-MM-YYYY or DD/MM/YYYY
  const dmyMatch = dateOnly.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (dmyMatch) {
    const [, day, month, year] = dmyMatch;
    return `${day.padStart(2, '0')}-${month.padStart(2, '0')}-${year}`;
  }

  // If YYYY-MM-DD or YYYY/MM/DD
  const ymdMatch = dateOnly.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (ymdMatch) {
    const [, year, month, day] = ymdMatch;
    return `${day.padStart(2, '0')}-${month.padStart(2, '0')}-${year}`;
  }

  // If timestamp or generic date string
  const d = new Date(trimmed);
  if (!isNaN(d.getTime())) {
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  }

  return trimmed;
}

/**
 * Converts date string into Bengali numerals in "দিন-মাস-বছর" format:
 * e.g. "২৩-০৯-২০২৬"
 */
export function formatDisplayDateBengali(dateStr?: string | null): string {
  const dmy = formatDisplayDate(dateStr);
  return dmy.replace(/[0-9]/g, (char) => BENGALI_DIGITS[Number(char)] || char);
}

/**
 * Converts date string into textual Bengali format "দিন মাস বছর":
 * e.g. "২৩ সেপ্টেম্বর ২০২৬"
 */
export function formatDisplayDateText(dateStr?: string | null): string {
  if (!dateStr) return '';
  const dmy = formatDisplayDate(dateStr);
  const parts = dmy.split('-');
  if (parts.length === 3) {
    const dayNum = parseInt(parts[0], 10);
    const monthIdx = parseInt(parts[1], 10) - 1;
    const yearNum = parts[2];
    const monthName = BENGALI_MONTHS[monthIdx] || parts[1];
    const bengaliDay = String(dayNum).replace(/[0-9]/g, (c) => BENGALI_DIGITS[Number(c)]);
    const bengaliYear = String(yearNum).replace(/[0-9]/g, (c) => BENGALI_DIGITS[Number(c)]);
    return `${bengaliDay} ${monthName} ${bengaliYear}`;
  }
  return dmy;
}
