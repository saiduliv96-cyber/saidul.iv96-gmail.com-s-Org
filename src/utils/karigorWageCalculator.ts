import {
  AppSettings,
  DEFAULT_DESIGN_OPTIONS,
  DEFAULT_KARIGOR_BASE_RATES,
  DEFAULT_KARIGOR_DESIGN_RATES,
  DRESS_TYPE_LABELS,
  DressStyleDetails,
  EXTRA_DESIGN_CHECKBOX_OPTIONS,
  PRIMARY_DRESS_TYPES,
  STICKER_DESIGN_CHECKBOX_OPTIONS,
} from '../types';

export interface GarmentWageOption {
  type: string;
  label: string;
  category: 'upper' | 'lower' | 'suit';
  isCustom: boolean;
  rate: number;
}

export interface KarigorWageCalculationResult {
  baseWage: number;
  designBreakdown: { label: string; amount: number }[];
  designTotal: number;
  totalWage: number;
  formulaText: string;
}

const ALIAS_TO_CANONICAL: Record<string, string> = {
  punjabi: 'fara_punjabi',
  jubba_arabian: 'arabian',
  pajama: 'pant_pajama',
  delwar: 'selwar',
  kabli: 'kabli_set',
  safari: 'court',
};

const CANONICAL_LABELS: Record<string, string> = {
  jubba: 'জুব্বা',
  arabian: 'এরাবিয়ান',
  fara_punjabi: 'ফাড়া পাঞ্জাবি',
  madani: 'মাদানী',
  pant_pajama: 'প্যান্ট কাটিং পাজামা',
  selwar: 'সেলোয়ার',
  pant: 'প্যান্ট',
  shirt: 'শার্ট',
  koti: 'কোটি',
  court: 'কোট',
  kabli_set: 'কাবলি',
  fotua: 'ফতুয়া',
};

export const normalizeDesignKey = (label: string): string =>
  String(label || '')
    .replace(/\s+/g, ' ')
    .trim();

export const toBanglaNum = (value: number | string): string => {
  const bn = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(value).replace(/\d/g, (d) => bn[Number(d)]);
};

export function getResolvedKarigorBaseRates(settings?: AppSettings): Record<string, number> {
  return {
    ...DEFAULT_KARIGOR_BASE_RATES,
    ...(settings?.karigorBaseRates || {}),
  };
}

export function getResolvedKarigorDesignRates(settings?: AppSettings): Record<string, number> {
  const hiddenSet = new Set((settings?.hiddenKarigorDesigns || []).map(normalizeDesignKey));
  const merged: Record<string, number> = {};

  Object.entries(DEFAULT_KARIGOR_DESIGN_RATES).forEach(([k, v]) => {
    const norm = normalizeDesignKey(k);
    if (!hiddenSet.has(norm)) {
      merged[norm] = Number(v) || 0;
    }
  });

  if (settings?.karigorDesignRates) {
    Object.entries(settings.karigorDesignRates).forEach(([k, v]) => {
      const norm = normalizeDesignKey(k);
      if (norm && !hiddenSet.has(norm)) {
        merged[norm] = Math.max(0, Number(v) || 0);
      }
    });
  }

  return merged;
}

export function getAllDressItemsForWages(settings?: AppSettings): GarmentWageOption[] {
  const resolvedRates = getResolvedKarigorBaseRates(settings);
  const hiddenDresses = new Set(settings?.hiddenDressTypes || []);
  const customList = settings?.customDresses || [];

  const list: GarmentWageOption[] = [];
  const seenTypes = new Set<string>();

  PRIMARY_DRESS_TYPES.forEach((d) => {
    if (hiddenDresses.has(d.type)) return;
    seenTypes.add(d.type);
    const customMatch = customList.find((c) => c.type === d.type);
    const isLower = d.type === 'pant_pajama' || d.type === 'selwar' || d.type === 'pant';
    const isSuit = d.type === 'court' || d.type === 'kabli_set';
    const rate =
      settings?.karigorBaseRates && settings.karigorBaseRates[d.type] !== undefined
        ? Number(settings.karigorBaseRates[d.type]) || 0
        : resolvedRates[d.type] ?? customMatch?.defaultKarigorWage ?? 0;

    list.push({
      type: d.type,
      label: customMatch?.label || CANONICAL_LABELS[d.type] || d.label,
      category: customMatch?.category || (isLower ? 'lower' : isSuit ? 'suit' : 'upper'),
      isCustom: false,
      rate,
    });
  });

  customList.forEach((c) => {
    if (seenTypes.has(c.type) || hiddenDresses.has(c.type)) return;
    seenTypes.add(c.type);
    const rate =
      settings?.karigorBaseRates && settings.karigorBaseRates[c.type] !== undefined
        ? Number(settings.karigorBaseRates[c.type]) || 0
        : Number(c.defaultKarigorWage) || 0;

    list.push({
      type: c.type,
      label: c.label,
      category: c.category || 'upper',
      isCustom: true,
      rate,
    });
  });

  return list;
}

export function getDressLabelWithCustom(dressType: string, settings?: AppSettings): string {
  const custom = settings?.customDresses?.find((d) => d.type === dressType);
  if (custom?.label) return custom.label;
  return CANONICAL_LABELS[dressType] || DRESS_TYPE_LABELS[dressType] || dressType;
}

export function getExtraCustomDesignsForOrder(settings?: AppSettings): string[] {
  const designRates = getResolvedKarigorDesignRates(settings);
  const standardNormalized = new Set<string>([
    ...EXTRA_DESIGN_CHECKBOX_OPTIONS.map(normalizeDesignKey),
    ...STICKER_DESIGN_CHECKBOX_OPTIONS.map(normalizeDesignKey),
    ...DEFAULT_DESIGN_OPTIONS.collars.map(normalizeDesignKey),
    ...DEFAULT_DESIGN_OPTIONS.pockets.map(normalizeDesignKey),
    ...DEFAULT_DESIGN_OPTIONS.sleeves.map(normalizeDesignKey),
    ...DEFAULT_DESIGN_OPTIONS.zippers.map(normalizeDesignKey),
    ...DEFAULT_DESIGN_OPTIONS.buttons.map(normalizeDesignKey),
    ...(settings?.designOptions?.collars || []).map(normalizeDesignKey),
    ...(settings?.designOptions?.pockets || []).map(normalizeDesignKey),
    ...(settings?.designOptions?.sleeves || []).map(normalizeDesignKey),
    ...(settings?.designOptions?.zippers || []).map(normalizeDesignKey),
    ...(settings?.designOptions?.buttons || []).map(normalizeDesignKey),
    normalizeDesignKey('পিছনে পকেট'),
  ]);

  return Object.keys(designRates).filter((name) => !standardNormalized.has(normalizeDesignKey(name)));
}

export function calculateKarigorWage(
  dressType: string,
  styleDetails?: DressStyleDetails,
  settings?: AppSettings
): KarigorWageCalculationResult {
  const baseRates = getResolvedKarigorBaseRates(settings);
  const canonicalType = ALIAS_TO_CANONICAL[dressType] || dressType;
  const customMatch = settings?.customDresses?.find(
    (c) => c.type === dressType || c.type === canonicalType
  );

  let baseWage = 0;
  if (settings?.karigorBaseRates && settings.karigorBaseRates[dressType] !== undefined) {
    baseWage = Number(settings.karigorBaseRates[dressType]) || 0;
  } else if (settings?.karigorBaseRates && settings.karigorBaseRates[canonicalType] !== undefined) {
    baseWage = Number(settings.karigorBaseRates[canonicalType]) || 0;
  } else if (baseRates[dressType] !== undefined) {
    baseWage = Number(baseRates[dressType]) || 0;
  } else if (baseRates[canonicalType] !== undefined) {
    baseWage = Number(baseRates[canonicalType]) || 0;
  } else if (customMatch) {
    baseWage = Number(customMatch.defaultKarigorWage) || 0;
  }

  const designRates = getResolvedKarigorDesignRates(settings);
  const normalizedDesignLookup = new Map<string, { display: string; amount: number }>();
  Object.entries(designRates).forEach(([k, v]) => {
    const norm = normalizeDesignKey(k);
    if (norm) {
      normalizedDesignLookup.set(norm, { display: norm, amount: Math.max(0, Number(v) || 0) });
    }
  });

  const selectedLabelsRaw: string[] = [];
  if (styleDetails) {
    if (styleDetails.collarStyle) selectedLabelsRaw.push(styleDetails.collarStyle);
    if (styleDetails.pocketStyle) selectedLabelsRaw.push(styleDetails.pocketStyle);
    if (styleDetails.sleeveStyle) selectedLabelsRaw.push(styleDetails.sleeveStyle);
    if (styleDetails.zipperStyle) selectedLabelsRaw.push(styleDetails.zipperStyle);
    if (styleDetails.buttonStyle) selectedLabelsRaw.push(styleDetails.buttonStyle);
    if (styleDetails.pattiStyle) selectedLabelsRaw.push(styleDetails.pattiStyle);
    if (styleDetails.bottomCut) selectedLabelsRaw.push(styleDetails.bottomCut);
    if (styleDetails.cuffStyle) selectedLabelsRaw.push(styleDetails.cuffStyle);
    if (Array.isArray(styleDetails.extraDesigns)) {
      selectedLabelsRaw.push(...styleDetails.extraDesigns);
    }
    if (Array.isArray(styleDetails.stickerDesigns)) {
      selectedLabelsRaw.push(...styleDetails.stickerDesigns);
    }
    if (styleDetails.backPocket) {
      selectedLabelsRaw.push('পিছনে পকেট');
    }
  }

  const seenDesigns = new Set<string>();
  const designBreakdown: { label: string; amount: number }[] = [];
  let designTotal = 0;

  selectedLabelsRaw.forEach((rawLabel) => {
    const norm = normalizeDesignKey(rawLabel);
    if (!norm || seenDesigns.has(norm)) return;
    seenDesigns.add(norm);
    const match = normalizedDesignLookup.get(norm);
    if (match && match.amount > 0) {
      designBreakdown.push({ label: match.display, amount: match.amount });
      designTotal += match.amount;
    }
  });

  const totalWage = baseWage + designTotal;
  const parts = [String(baseWage), ...designBreakdown.map((d) => String(d.amount))];
  const formulaText =
    designBreakdown.length > 0
      ? `${parts.map(toBanglaNum).join(' + ')} = ${toBanglaNum(totalWage)}`
      : `${toBanglaNum(totalWage)}`;

  return {
    baseWage,
    designBreakdown,
    designTotal,
    totalWage,
    formulaText,
  };
}
