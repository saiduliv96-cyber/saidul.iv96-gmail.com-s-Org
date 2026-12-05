export type FitStyleKey = 'ফিটিং' | 'মিডিয়াম' | 'লুজ';
export type ConditionCollarKey =
  | 'শেরওয়ানি কলার'
  | '১-১/৪ ইঞ্চি কলার'
  | '১-১/২ ইঞ্চি কলার';

export interface MeasurementFormulaRules {
  fit: Record<FitStyleKey, { chestAdd: number; flareAdd: number }>;
  collar: Record<ConditionCollarKey, number>;
}

export const DEFAULT_MEASUREMENT_RULES: MeasurementFormulaRules = {
  fit: {
    'ফিটিং': { chestAdd: 6, flareAdd: 3 },
    'মিডিয়াম': { chestAdd: 8, flareAdd: 3.5 },
    'লুজ': { chestAdd: 10, flareAdd: 3.5 },
  },
  collar: {
    'শেরওয়ানি কলার': 1,
    '১-১/৪ ইঞ্চি কলার': 1.75,
    '১-১/২ ইঞ্চি কলার': 2,
  },
};

const RULES_STORAGE_KEY = 'iv_tailors_measurement_rules_v1';

const BANGLA_DIGIT_MAP: Record<string, string> = {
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

export function toAsciiDigits(val: string): string {
  return String(val || '').replace(/[০-৯]/g, (d) => BANGLA_DIGIT_MAP[d] ?? d);
}

export function parseMeasureNumber(val: string | undefined | null): number | null {
  if (!val) return null;
  const normalized = toAsciiDigits(val).trim();
  if (!normalized) return null;
  const num = parseFloat(normalized);
  return Number.isFinite(num) ? num : null;
}

export function formatMeasureNumber(num: number): string {
  if (!Number.isFinite(num)) return '';
  const rounded = Math.round(num * 1000) / 1000;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

export function loadMeasurementRules(): MeasurementFormulaRules {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(RULES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          fit: {
            'ফিটিং': {
              chestAdd: Number(parsed?.fit?.['ফিটিং']?.chestAdd ?? DEFAULT_MEASUREMENT_RULES.fit['ফিটিং'].chestAdd),
              flareAdd: Number(parsed?.fit?.['ফিটিং']?.flareAdd ?? DEFAULT_MEASUREMENT_RULES.fit['ফিটিং'].flareAdd),
            },
            'মিডিয়াম': {
              chestAdd: Number(parsed?.fit?.['মিডিয়াম']?.chestAdd ?? DEFAULT_MEASUREMENT_RULES.fit['মিডিয়াম'].chestAdd),
              flareAdd: Number(parsed?.fit?.['মিডিয়াম']?.flareAdd ?? DEFAULT_MEASUREMENT_RULES.fit['মিডিয়াম'].flareAdd),
            },
            'লুজ': {
              chestAdd: Number(parsed?.fit?.['লুজ']?.chestAdd ?? DEFAULT_MEASUREMENT_RULES.fit['লুজ'].chestAdd),
              flareAdd: Number(parsed?.fit?.['লুজ']?.flareAdd ?? DEFAULT_MEASUREMENT_RULES.fit['লুজ'].flareAdd),
            },
          },
          collar: {
            'শেরওয়ানি কলার': Number(parsed?.collar?.['শেরওয়ানি কলার'] ?? DEFAULT_MEASUREMENT_RULES.collar['শেরওয়ানি কলার']),
            '১-১/৪ ইঞ্চি কলার': Number(parsed?.collar?.['১-১/৪ ইঞ্চি কলার'] ?? DEFAULT_MEASUREMENT_RULES.collar['১-১/৪ ইঞ্চি কলার']),
            '১-১/২ ইঞ্চি কলার': Number(parsed?.collar?.['১-১/২ ইঞ্চি কলার'] ?? DEFAULT_MEASUREMENT_RULES.collar['১-১/২ ইঞ্চি কলার']),
          },
        };
      }
    }
  } catch {
    // fallback to defaults
  }
  return {
    fit: {
      'ফিটিং': { ...DEFAULT_MEASUREMENT_RULES.fit['ফিটিং'] },
      'মিডিয়াম': { ...DEFAULT_MEASUREMENT_RULES.fit['মিডিয়াম'] },
      'লুজ': { ...DEFAULT_MEASUREMENT_RULES.fit['লুজ'] },
    },
    collar: { ...DEFAULT_MEASUREMENT_RULES.collar },
  };
}

export function saveMeasurementRules(rules: MeasurementFormulaRules): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(RULES_STORAGE_KEY, JSON.stringify(rules));
    }
  } catch {
    // ignore storage errors
  }
}

export function isFitStyleKey(val?: string | null): val is FitStyleKey {
  return val === 'ফিটিং' || val === 'মিডিয়াম' || val === 'লুজ';
}

export function isConditionCollarKey(val?: string | null): val is ConditionCollarKey {
  return (
    val === 'শেরওয়ানি কলার' ||
    val === '১-১/৪ ইঞ্চি কলার' ||
    val === '১-১/২ ইঞ্চি কলার'
  );
}

export function hasSelectedCollarStyle(val?: string | null): boolean {
  return Boolean(val && val.trim().length > 0);
}

/**
 * Fit rules:
 * - ফিটিং: বুকের লুজ = বুক + 6, ঘের = ((বুকের লুজ / 4) + 3) * 2
 * - মিডিয়াম: বুকের লুজ = বুক + 8, ঘের = ((বুকের লুজ / 4) + 3.5) * 2
 * - লুজ: বুকের লুজ = বুক + 10, ঘের = ((বুকের লুজ / 4) + 3.5) * 2
 */
export function calculateChestDerivedMeasurements(
  chestRaw: string | undefined,
  fitStyle: string | undefined,
  rules: MeasurementFormulaRules = DEFAULT_MEASUREMENT_RULES
): { chestLoose: string; flare: string } | null {
  if (!isFitStyleKey(fitStyle)) return null;
  const chestNum = parseMeasureNumber(chestRaw);
  if (chestNum === null) return null;

  const { chestAdd, flareAdd } = rules.fit[fitStyle];
  const chestLooseNum = chestNum + chestAdd;
  const flareNum = (chestLooseNum / 4 + flareAdd) * 2;

  return {
    chestLoose: formatMeasureNumber(chestLooseNum),
    flare: formatMeasureNumber(flareNum),
  };
}

/**
 * Collar rules:
 * - শেরওয়ানি কলার: কলার + 1
 * - ১-১/৪ ইঞ্চি কলার: কলার + 1.75
 * - ১-১/২ ইঞ্চি কলার: কলার + 2
 * - কন্ডিশন বাদে অন্য যেকোনো কলার সিলেক্ট করলে: কলারের লুজ = কলার
 */
export function calculateCollarLoose(
  collarRaw: string | undefined,
  collarStyle: string | undefined,
  rules: MeasurementFormulaRules = DEFAULT_MEASUREMENT_RULES
): string | null {
  if (!hasSelectedCollarStyle(collarStyle)) return null;
  const collarNum = parseMeasureNumber(collarRaw);
  if (collarNum === null) return null;

  const collarAdd = isConditionCollarKey(collarStyle) ? rules.collar[collarStyle] : 0;
  return formatMeasureNumber(collarNum + collarAdd);
}
