import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import {
  Customer,
  Order,
  DressItem,
  DressType,
  DressStyleDetails,
  DesignOptionSettings,
  DEFAULT_DESIGN_OPTIONS,
  FIT_STYLE_OPTIONS,
  EXTRA_DESIGN_CHECKBOX_OPTIONS,
  STICKER_DESIGN_CHECKBOX_OPTIONS,
  PRIMARY_DRESS_TYPES,
  DRESS_TYPE_LABELS,
  PunjabiMeasurements,
  PajamaMeasurements,
  PantMeasurements,
  ShirtMeasurements,
  AppSettings,
} from '../types';
import { formatDisplayDate } from '../utils/dateFormatter';
import {
  loadMeasurementRules,
  calculateChestDerivedMeasurements,
  calculateCollarLoose,
  isFitStyleKey,
  hasSelectedCollarStyle,
} from '../utils/measurementCalculator';
import { applyTitleCaseOnInput } from '../utils/nameFormatter';
import {
  calculateKarigorWage,
  getAllDressItemsForWages,
  getDressLabelWithCustom,
  getExtraCustomDesignsForOrder,
  toBanglaNum,
} from '../utils/karigorWageCalculator';
import {
  X,
  Check,
  Ruler,
  User,
  Scissors,
  Phone,
  MapPin,
  Trash2,
  Eye,
  Edit3,
  Printer,
  Palette,
  Calendar,
  Clock,
  Tag,
  AlertCircle,
  Sparkles,
  Package,
  ChevronDown,
} from 'lucide-react';

interface EditCustomerModalProps {
  customer?: Customer | null;
  order?: Order | null;
  customerOrders?: Order[];
  designOptions?: DesignOptionSettings;
  settings?: AppSettings;
  initialMode?: 'view' | 'edit';
  onClose: () => void;
  onSaveCustomer: (updated: Customer) => void;
  onSaveOrder?: (updatedOrder: Order) => void;
  onOpenPrintMemo?: (order: Order) => void;
  onDeleteCustomer?: (customer: Customer) => void;
}

const UPPER_MEASUREMENT_FIELDS = [
  { key: 'length', label: 'লম্বা' },
  { key: 'chest', label: 'বুক' },
  { key: 'chestLoose', label: 'বুকের লুজ' },
  { key: 'shoulder', label: 'পুট' },
  { key: 'sleeve', label: 'হাতা' },
  { key: 'cuff', label: 'মুহুরী' },
  { key: 'collar', label: 'কলার' },
  { key: 'collarLoose', label: 'কলারের লুজ' },
  { key: 'flare', label: 'ঘের' },
] as const;

const LOWER_MEASUREMENT_FIELDS = [
  { key: 'length', label: 'লম্বা' },
  { key: 'waist', label: 'কোমর' },
  { key: 'bottom', label: 'মুহুরী' },
  { key: 'thigh', label: 'রান' },
  { key: 'crotch', label: 'হাই' },
] as const;

const PANT_MEASUREMENT_FIELDS = [
  { key: 'length', label: 'লম্বা' },
  { key: 'waist', label: 'কোমর' },
  { key: 'hip', label: 'হিপ' },
  { key: 'bottom', label: 'মুহুরী' },
  { key: 'thigh', label: 'রান' },
  { key: 'crotch', label: 'হাই' },
] as const;

const MEASUREMENT_LABEL_MAP: Record<string, string> = {
  length: 'লম্বা',
  chest: 'বুক',
  chestLoose: 'বুকের লুজ',
  flare: 'ঘের',
  shoulder: 'পুট',
  sleeve: 'হাতা',
  cuff: 'মুহুরী',
  collar: 'কলার',
  collarLoose: 'কলারের লুজ',
  waist: 'কোমর',
  hip: 'হিপ',
  armhole: 'বগল',
  crotch: 'হাই',
  thigh: 'রান',
  bottom: 'মুহুরী',
  knee: 'হাঁটু',
  beltOrElastic: 'কোমরের ধরন',
};

const isLowerGarmentType = (dressType: string): boolean => {
  const t = (dressType || '').toLowerCase();
  return t.includes('pajama') || t.includes('selwar') || t.includes('delwar') || t === 'pant';
};

export const EditCustomerModal: React.FC<EditCustomerModalProps> = ({
  customer,
  order: initialOrder,
  customerOrders = [],
  designOptions,
  settings,
  initialMode = 'view',
  onClose,
  onSaveCustomer,
  onSaveOrder,
  onOpenPrintMemo,
  onDeleteCustomer,
}) => {
  const activeDesignOptions = designOptions || settings?.designOptions || DEFAULT_DESIGN_OPTIONS;
  const formulaRules = useMemo(() => loadMeasurementRules(), []);
  const [manualWageItemIds, setManualWageItemIds] = useState<Record<string, boolean>>({});
  const allDressOptions = useMemo(() => getAllDressItemsForWages(settings), [settings]);
  const extraCustomDesignOptions = useMemo(() => getExtraCustomDesignsForOrder(settings), [settings]);

  // Build deduplicated list of available orders for this customer
  const availableOrders = useMemo(() => {
    const list: Order[] = [];
    if (initialOrder) list.push(initialOrder);
    customerOrders.forEach((o) => {
      if (!list.some((existing) => existing.id === o.id)) {
        list.push(o);
      }
    });
    return list;
  }, [initialOrder, customerOrders]);

  const [mode, setMode] = useState<'view' | 'edit'>(initialMode);
  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    initialOrder?.id || availableOrders[0]?.id || ''
  );

  const activeOriginalOrder = useMemo(
    () => availableOrders.find((o) => o.id === selectedOrderId) || null,
    [availableOrders, selectedOrderId]
  );

  // Customer Basic Info State
  const [name, setName] = useState(customer?.name || initialOrder?.customerName || '');
  const [phone, setPhone] = useState(customer?.phone || initialOrder?.customerPhone || '');
  const [altPhone, setAltPhone] = useState(customer?.altPhone || '');
  const [address, setAddress] = useState(customer?.address || initialOrder?.customerAddress || '');
  const [notes, setNotes] = useState(customer?.notes || '');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Order Edit State (tracks editable copy of the selected order)
  const [orderDate, setOrderDate] = useState(activeOriginalOrder?.orderDate || '');
  const [deliveryDate, setDeliveryDate] = useState(activeOriginalOrder?.deliveryDate || '');
  const [isUrgent, setIsUrgent] = useState(activeOriginalOrder?.isUrgent || false);
  const [orderNotes, setOrderNotes] = useState(activeOriginalOrder?.notes || '');
  const [editableItems, setEditableItems] = useState<DressItem[]>(
    activeOriginalOrder ? activeOriginalOrder.items.map((it) => ({ ...it, measurements: { ...it.measurements }, styleDetails: { ...it.styleDetails } })) : []
  );
  const [syncOrderMeasToCustomer, setSyncOrderMeasToCustomer] = useState(true);

  const computeItemsSum = (list: DressItem[]) =>
    list.reduce((sum, it) => sum + (Number(it.makingRate) || 0) * (Number(it.quantity) || 1), 0);

  const [totalAmountInput, setTotalAmountInput] = useState<string>(
    activeOriginalOrder ? String(activeOriginalOrder.totalAmount ?? 0) : ''
  );
  const [advancePaidInput, setAdvancePaidInput] = useState<string>(
    activeOriginalOrder ? String(activeOriginalOrder.advancePaid ?? 0) : ''
  );
  const [isTotalManuallyEdited, setIsTotalManuallyEdited] = useState<boolean>(() => {
    if (!activeOriginalOrder) return false;
    const sum = computeItemsSum(activeOriginalOrder.items || []);
    return (activeOriginalOrder.totalAmount ?? 0) !== sum;
  });

  // Sync order edit buffer whenever user switches selected order
  const handleSelectOrder = (newOrderId: string) => {
    setSelectedOrderId(newOrderId);
    const found = availableOrders.find((o) => o.id === newOrderId);
    if (found) {
      setOrderDate(found.orderDate);
      setDeliveryDate(found.deliveryDate);
      setIsUrgent(found.isUrgent);
      setOrderNotes(found.notes || '');
      setEditableItems(
        found.items.map((it) => ({
          ...it,
          measurements: { ...it.measurements },
          styleDetails: { ...it.styleDetails },
        }))
      );
      const sum = computeItemsSum(found.items || []);
      setTotalAmountInput(String(found.totalAmount ?? 0));
      setAdvancePaidInput(String(found.advancePaid ?? 0));
      setIsTotalManuallyEdited((found.totalAmount ?? 0) !== sum);
    }
  };

  // Saved Permanent Measurements State
  const [activeSavedTab, setActiveSavedTab] = useState<'punjabi' | 'pajama' | 'shirt' | 'pant'>('punjabi');

  const [punjabi, setPunjabi] = useState<PunjabiMeasurements>({
    length: customer?.savedMeasurements?.punjabi?.length || '',
    chest: customer?.savedMeasurements?.punjabi?.chest || '',
    chestLoose: customer?.savedMeasurements?.punjabi?.chestLoose || '',
    flare: customer?.savedMeasurements?.punjabi?.flare || '',
    shoulder: customer?.savedMeasurements?.punjabi?.shoulder || '',
    sleeve: customer?.savedMeasurements?.punjabi?.sleeve || '',
    cuff: customer?.savedMeasurements?.punjabi?.cuff || '',
    collar: customer?.savedMeasurements?.punjabi?.collar || '',
    collarLoose: customer?.savedMeasurements?.punjabi?.collarLoose || '',
    waist: customer?.savedMeasurements?.punjabi?.waist || '',
    hip: customer?.savedMeasurements?.punjabi?.hip || '',
    armhole: customer?.savedMeasurements?.punjabi?.armhole || '',
  });

  const [pajama, setPajama] = useState<PajamaMeasurements>({
    length: customer?.savedMeasurements?.pajama?.length || '',
    waist: customer?.savedMeasurements?.pajama?.waist || '',
    bottom: customer?.savedMeasurements?.pajama?.bottom || '',
    thigh: customer?.savedMeasurements?.pajama?.thigh || '',
    crotch: customer?.savedMeasurements?.pajama?.crotch || '',
    beltOrElastic: customer?.savedMeasurements?.pajama?.beltOrElastic || 'ফিতা',
  });

  const [shirt, setShirt] = useState<ShirtMeasurements>({
    length: customer?.savedMeasurements?.shirt?.length || '',
    chest: customer?.savedMeasurements?.shirt?.chest || '',
    chestLoose: customer?.savedMeasurements?.shirt?.chestLoose || '',
    flare: customer?.savedMeasurements?.shirt?.flare || '',
    shoulder: customer?.savedMeasurements?.shirt?.shoulder || '',
    sleeve: customer?.savedMeasurements?.shirt?.sleeve || '',
    cuff: customer?.savedMeasurements?.shirt?.cuff || '',
    collar: customer?.savedMeasurements?.shirt?.collar || '',
    collarLoose: customer?.savedMeasurements?.shirt?.collarLoose || '',
    waist: customer?.savedMeasurements?.shirt?.waist || '',
  });

  const [pant, setPant] = useState<PantMeasurements>({
    length: customer?.savedMeasurements?.pant?.length || '',
    waist: customer?.savedMeasurements?.pant?.waist || '',
    hip: customer?.savedMeasurements?.pant?.hip || '',
    bottom: customer?.savedMeasurements?.pant?.bottom || '',
    thigh: customer?.savedMeasurements?.pant?.thigh || '',
    crotch: customer?.savedMeasurements?.pant?.crotch || '',
    knee: customer?.savedMeasurements?.pant?.knee || '',
  });

  // Computed live bill values for Edit mode
  const editItemsCalculatedTotal = computeItemsSum(editableItems);
  const finalEditTotalAmount = isTotalManuallyEdited
    ? totalAmountInput === ''
      ? 0
      : Math.max(0, parseInt(totalAmountInput, 10) || 0)
    : editItemsCalculatedTotal;
  const displayedEditTotalInput = isTotalManuallyEdited
    ? totalAmountInput
    : String(editItemsCalculatedTotal);
  const finalEditAdvancePaid =
    advancePaidInput === '' ? 0 : Math.max(0, parseInt(advancePaidInput, 10) || 0);
  const finalEditDueAmount = Math.max(0, finalEditTotalAmount - finalEditAdvancePaid);

  // Order Item helpers
  const updateItemField = <K extends keyof DressItem>(itemId: string, field: K, value: DressItem[K]) => {
    setEditableItems((prev) =>
      prev.map((it) => {
        if (it.id !== itemId) return it;
        if (field === 'dressType') {
          const newType = value as DressType;
          const nextTitle = getDressLabelWithCustom(newType, settings) || DRESS_TYPE_LABELS[newType] || it.title;
          const nextWage = manualWageItemIds[itemId]
            ? it.karigorWage
            : calculateKarigorWage(newType, it.styleDetails, settings).totalWage;
          return {
            ...it,
            dressType: newType,
            title: nextTitle,
            karigorWage: nextWage,
          };
        }
        return { ...it, [field]: value };
      })
    );
  };

  const updateItemKarigorWage = (itemId: string, wage: number) => {
    setManualWageItemIds((prev) => ({ ...prev, [itemId]: true }));
    setEditableItems((prev) =>
      prev.map((it) => (it.id === itemId ? { ...it, karigorWage: Math.max(0, wage) } : it))
    );
  };

  const resetItemKarigorWageToAuto = (itemId: string) => {
    setManualWageItemIds((prev) => {
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
    setEditableItems((prev) =>
      prev.map((it) =>
        it.id === itemId
          ? { ...it, karigorWage: calculateKarigorWage(it.dressType, it.styleDetails, settings).totalWage }
          : it
      )
    );
  };

  const updateItemMeasurement = (itemId: string, key: string, value: string) => {
    setEditableItems((prev) =>
      prev.map((it) => {
        if (it.id !== itemId) return it;
        const nextMeas: Record<string, string> = { ...it.measurements, [key]: value };
        if (!isLowerGarmentType(it.dressType)) {
          if (key === 'chest' && isFitStyleKey(it.styleDetails?.fitStyle)) {
            if (!value.trim()) {
              nextMeas.chestLoose = '';
              nextMeas.flare = '';
            } else {
              const derived = calculateChestDerivedMeasurements(value, it.styleDetails?.fitStyle, formulaRules);
              if (derived) {
                nextMeas.chestLoose = derived.chestLoose;
                nextMeas.flare = derived.flare;
              }
            }
          }
          if (key === 'collar' && hasSelectedCollarStyle(it.styleDetails?.collarStyle)) {
            if (!value.trim()) {
              nextMeas.collarLoose = '';
            } else {
              const cLoose = calculateCollarLoose(value, it.styleDetails?.collarStyle, formulaRules);
              if (cLoose !== null) {
                nextMeas.collarLoose = cLoose;
              }
            }
          }
        }
        return { ...it, measurements: nextMeas };
      })
    );
  };

  const stepItemMeasurement = (itemId: string, key: string, delta: number) => {
    setEditableItems((prev) =>
      prev.map((it) => {
        if (it.id !== itemId) return it;
        const curr = parseFloat(it.measurements[key] || '0') || 0;
        const nextVal = Math.max(0, Math.round((curr + delta) * 2) / 2);
        const nextValStr = nextVal.toString();
        const nextMeas: Record<string, string> = { ...it.measurements, [key]: nextValStr };
        if (!isLowerGarmentType(it.dressType)) {
          if (key === 'chest' && isFitStyleKey(it.styleDetails?.fitStyle)) {
            const derived = calculateChestDerivedMeasurements(nextValStr, it.styleDetails?.fitStyle, formulaRules);
            if (derived) {
              nextMeas.chestLoose = derived.chestLoose;
              nextMeas.flare = derived.flare;
            }
          }
          if (key === 'collar' && hasSelectedCollarStyle(it.styleDetails?.collarStyle)) {
            const cLoose = calculateCollarLoose(nextValStr, it.styleDetails?.collarStyle, formulaRules);
            if (cLoose !== null) {
              nextMeas.collarLoose = cLoose;
            }
          }
        }
        return { ...it, measurements: nextMeas };
      })
    );
  };

  const updateItemStyle = (itemId: string, styleKey: keyof DressStyleDetails, value: string) => {
    setEditableItems((prev) =>
      prev.map((it) => {
        if (it.id !== itemId) return it;
        const nextStyle = { ...it.styleDetails, [styleKey]: value };
        const nextMeas: Record<string, string> = { ...it.measurements };
        if (!isLowerGarmentType(it.dressType)) {
          if (styleKey === 'fitStyle' && isFitStyleKey(value)) {
            const derived = calculateChestDerivedMeasurements(nextMeas.chest, value, formulaRules);
            if (derived) {
              nextMeas.chestLoose = derived.chestLoose;
              nextMeas.flare = derived.flare;
            }
          }
          if (styleKey === 'collarStyle' && hasSelectedCollarStyle(value)) {
            const cLoose = calculateCollarLoose(nextMeas.collar, value, formulaRules);
            if (cLoose !== null) {
              nextMeas.collarLoose = cLoose;
            }
          }
        }
        const nextWage = manualWageItemIds[itemId]
          ? it.karigorWage
          : calculateKarigorWage(it.dressType, nextStyle, settings).totalWage;
        return { ...it, measurements: nextMeas, styleDetails: nextStyle, karigorWage: nextWage };
      })
    );
  };

  const handleEditInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement | HTMLSelectElement>) => {
    if (e.key === 'Enter') {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      const form = (e.target as HTMLElement).closest('form');
      if (!form) return;
      const focusable = Array.from(
        form.querySelectorAll('input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])')
      ) as HTMLElement[];
      const index = focusable.indexOf(e.target as HTMLElement);
      if (index > -1) {
        for (let i = index + 1; i < focusable.length; i++) {
          if (focusable[i].getAttribute('data-skip-enter') !== 'true') {
            focusable[i].focus();
            break;
          }
        }
      }
    }
  };

  const [openStickerIds, setOpenStickerIds] = useState<Record<string, boolean>>({});

  const toggleStickerPanel = (itemId: string) => {
    setOpenStickerIds((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  };

  const toggleItemExtraDesign = (itemId: string, designLabel: string) => {
    setEditableItems((prev) =>
      prev.map((it) => {
        if (it.id !== itemId) return it;
        const current = Array.isArray(it.styleDetails?.extraDesigns) ? it.styleDetails.extraDesigns : [];
        const exists = current.includes(designLabel);
        const nextExtra = exists
          ? current.filter((d) => d !== designLabel)
          : [...current, designLabel];
        const nextStyle = {
          ...it.styleDetails,
          extraDesigns: nextExtra,
        };
        const nextWage = manualWageItemIds[itemId]
          ? it.karigorWage
          : calculateKarigorWage(it.dressType, nextStyle, settings).totalWage;
        return {
          ...it,
          styleDetails: nextStyle,
          karigorWage: nextWage,
        };
      })
    );
  };

  const toggleItemStickerDesign = (itemId: string, stickerLabel: string) => {
    setEditableItems((prev) =>
      prev.map((it) => {
        if (it.id !== itemId) return it;
        const current = Array.isArray(it.styleDetails?.stickerDesigns) ? it.styleDetails.stickerDesigns : [];
        const exists = current.includes(stickerLabel);
        const nextStickers = exists
          ? current.filter((d) => d !== stickerLabel)
          : [...current, stickerLabel];
        const nextStyle = {
          ...it.styleDetails,
          stickerDesigns: nextStickers,
        };
        const nextWage = manualWageItemIds[itemId]
          ? it.karigorWage
          : calculateKarigorWage(it.dressType, nextStyle, settings).totalWage;
        return {
          ...it,
          styleDetails: nextStyle,
          karigorWage: nextWage,
        };
      })
    );
  };

  const toggleItemBackPocket = (itemId: string, checked: boolean) => {
    setEditableItems((prev) =>
      prev.map((it) => {
        if (it.id !== itemId) return it;
        const nextStyle = {
          ...it.styleDetails,
          backPocket: checked,
          backPocketCount: checked
            ? Math.min(2, Math.max(1, Number(it.styleDetails?.backPocketCount) || 1))
            : undefined,
        };
        const nextWage = manualWageItemIds[itemId]
          ? it.karigorWage
          : calculateKarigorWage(it.dressType, nextStyle, settings).totalWage;
        return {
          ...it,
          styleDetails: nextStyle,
          karigorWage: nextWage,
        };
      })
    );
  };

  const updateItemBackPocketCount = (itemId: string, rawCount: number) => {
    const clamped = Math.min(2, Math.max(1, Math.round(Number(rawCount) || 1)));
    setEditableItems((prev) =>
      prev.map((it) => {
        if (it.id !== itemId) return it;
        const nextStyle = {
          ...it.styleDetails,
          backPocket: true,
          backPocketCount: clamped,
        };
        const nextWage = manualWageItemIds[itemId]
          ? it.karigorWage
          : calculateKarigorWage(it.dressType, nextStyle, settings).totalWage;
        return {
          ...it,
          styleDetails: nextStyle,
          karigorWage: nextWage,
        };
      })
    );
  };

  const handleStepPunjabi = (key: keyof PunjabiMeasurements, delta: number) => {
    const curr = parseFloat(punjabi[key] || '0') || 0;
    const nextVal = Math.max(0, Math.round((curr + delta) * 2) / 2);
    setPunjabi((prev) => ({ ...prev, [key]: nextVal.toString() }));
  };

  const handleStepPajama = (key: 'length' | 'waist' | 'hip' | 'crotch' | 'thigh' | 'bottom', delta: number) => {
    const curr = parseFloat(pajama[key] || '0') || 0;
    const nextVal = Math.max(0, Math.round((curr + delta) * 2) / 2);
    setPajama((prev) => ({ ...prev, [key]: nextVal.toString() }));
  };

  const handleSaveAll = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim()) {
      setErrorMsg('অনুগ্রহ করে কাস্টমারের নাম লিখুন।');
      return;
    }
    if (!phone.trim()) {
      setErrorMsg('অনুগ্রহ করে মোবাইল নম্বর লিখুন।');
      return;
    }

    // Build updated saved measurements (optionally synced from edited order items)
    let nextPunjabi = { ...punjabi };
    let nextPajama = { ...pajama };
    let nextShirt = { ...shirt };
    let nextPant = { ...pant };

    if (syncOrderMeasToCustomer && editableItems.length > 0) {
      editableItems.forEach((it) => {
        const dt = (it.dressType || '').toLowerCase();
        if (dt === 'pant') {
          nextPant = {
            ...nextPant,
            length: it.measurements.length || nextPant.length,
            waist: it.measurements.waist || nextPant.waist,
            hip: it.measurements.hip || nextPant.hip,
            crotch: it.measurements.crotch || nextPant.crotch,
            thigh: it.measurements.thigh || nextPant.thigh,
            bottom: it.measurements.bottom || nextPant.bottom,
            knee: it.measurements.knee || nextPant.knee,
          };
        } else if (dt.includes('pajama') || dt.includes('selwar') || dt.includes('delwar')) {
          nextPajama = {
            ...nextPajama,
            length: it.measurements.length || nextPajama.length,
            waist: it.measurements.waist || nextPajama.waist,
            hip: it.measurements.hip || nextPajama.hip,
            crotch: it.measurements.crotch || nextPajama.crotch,
            thigh: it.measurements.thigh || nextPajama.thigh,
            bottom: it.measurements.bottom || nextPajama.bottom,
            beltOrElastic: (it.measurements.beltOrElastic as PajamaMeasurements['beltOrElastic']) || nextPajama.beltOrElastic,
          };
        } else if (dt.includes('shirt')) {
          nextShirt = {
            ...nextShirt,
            length: it.measurements.length || nextShirt.length,
            chest: it.measurements.chest || nextShirt.chest,
            chestLoose: it.measurements.chestLoose || nextShirt.chestLoose,
            flare: it.measurements.flare || nextShirt.flare,
            shoulder: it.measurements.shoulder || nextShirt.shoulder,
            sleeve: it.measurements.sleeve || nextShirt.sleeve,
            cuff: it.measurements.cuff || nextShirt.cuff,
            collar: it.measurements.collar || nextShirt.collar,
            collarLoose: it.measurements.collarLoose || nextShirt.collarLoose,
            waist: it.measurements.waist || nextShirt.waist,
          };
        } else {
          nextPunjabi = {
            ...nextPunjabi,
            length: it.measurements.length || nextPunjabi.length,
            chest: it.measurements.chest || nextPunjabi.chest,
            chestLoose: it.measurements.chestLoose || nextPunjabi.chestLoose,
            flare: it.measurements.flare || nextPunjabi.flare,
            shoulder: it.measurements.shoulder || nextPunjabi.shoulder,
            sleeve: it.measurements.sleeve || nextPunjabi.sleeve,
            cuff: it.measurements.cuff || nextPunjabi.cuff,
            collar: it.measurements.collar || nextPunjabi.collar,
            collarLoose: it.measurements.collarLoose || nextPunjabi.collarLoose,
            waist: it.measurements.waist || nextPunjabi.waist,
            hip: it.measurements.hip || nextPunjabi.hip,
            armhole: it.measurements.armhole || nextPunjabi.armhole,
          };
        }
      });
    }

    // 1. Save Customer
    if (customer) {
      const updatedCustomer: Customer = {
        ...customer,
        name: name.trim(),
        phone: phone.trim(),
        altPhone: altPhone.trim() || undefined,
        address: address.trim() || undefined,
        notes: notes.trim() || undefined,
        savedMeasurements: {
          ...customer.savedMeasurements,
          punjabi: nextPunjabi,
          pajama: nextPajama,
          shirt: nextShirt,
          pant: nextPant,
        },
        updatedAt: new Date().toISOString(),
      };
      onSaveCustomer(updatedCustomer);
    }

    // 2. Save Active Order (if any)
    if (activeOriginalOrder && onSaveOrder) {
      const newTotal = finalEditTotalAmount;
      const advance = finalEditAdvancePaid;
      const newDue = Math.max(0, newTotal - advance);
      const updatedOrder: Order = {
        ...activeOriginalOrder,
        customerName: name.trim(),
        customerPhone: phone.trim(),
        customerAddress: address.trim() || undefined,
        orderDate: orderDate || activeOriginalOrder.orderDate,
        deliveryDate: deliveryDate || activeOriginalOrder.deliveryDate,
        isUrgent,
        notes: orderNotes.trim() || undefined,
        items: editableItems,
        totalAmount: newTotal,
        advancePaid: advance,
        dueAmount: newDue,
        paymentStatus: newDue === 0 ? 'paid' : advance > 0 ? 'partial' : 'due',
        updatedAt: new Date().toISOString(),
      };
      onSaveOrder(updatedOrder);
    }

    onClose();
  };

  // Helper to get non-empty measurement entries for Full View
  const getSavedMeasurementBadges = (
    measObj?: Record<string, string | undefined>,
    isLowerGroup?: boolean
  ) => {
    if (!measObj) return [];
    const allowedKeys = isLowerGroup
      ? ['length', 'waist', 'bottom', 'thigh', 'crotch', 'beltOrElastic']
      : ['length', 'chest', 'chestLoose', 'shoulder', 'sleeve', 'cuff', 'collar', 'collarLoose', 'flare'];
    return allowedKeys
      .map((k) => [k, measObj[k]] as [string, string | undefined])
      .filter(([, val]) => val && String(val).trim() !== '');
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-2 sm:p-5 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        className="w-full max-w-4xl rounded-2xl bg-white border border-slate-200 shadow-2xl text-slate-900 flex flex-col max-h-[94vh] overflow-hidden"
      >
        {/* Top Modal Header with Mode Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 sm:p-4 border-b border-slate-200 bg-gradient-to-r from-blue-50/90 via-indigo-50/60 to-emerald-50/70 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-blue-600 text-white shadow-xs shrink-0">
              {mode === 'view' ? <Eye className="w-5 h-5" /> : <Edit3 className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  এডিট / ভিউ — কাস্টমার, পুরো মাপ ও ডিজাইন
                </h2>
                {activeOriginalOrder && (
                  <span className="px-2 py-0.5 rounded-md bg-amber-400 text-slate-950 font-mono font-black text-xs border border-slate-900">
                    অর্ডার #{activeOriginalOrder.tokenNo}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 truncate">
                {name || 'কাস্টমার'} • {phone} {address ? `• ${address}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Mode Switcher Tabs: সম্পূর্ণ ভিউ | এডিট */}
            <div className="flex items-center bg-slate-200/80 p-1 rounded-xl border border-slate-300">
              <button
                type="button"
                onClick={() => setMode('view')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  mode === 'view'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-950'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>সম্পূর্ণ ভিউ</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('edit')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  mode === 'edit'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-950'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>এডিট করুন</span>
              </button>
            </div>

            {activeOriginalOrder && onOpenPrintMemo && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPrintMemo(activeOriginalOrder);
                }}
                className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold border border-slate-300 shadow-2xs transition cursor-pointer"
                title="মেমো ও কাটিং স্লিপ প্রিন্ট করুন"
              >
                <Printer className="w-3.5 h-3.5 text-blue-600" />
                <span>প্রিন্ট</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Order Selector Bar (if customer has multiple orders) */}
        {availableOrders.length > 1 && (
          <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
            <span className="font-bold text-slate-700 flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-blue-600" />
              অর্ডার নির্বাচন করুন ({availableOrders.length}টি অর্ডার):
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {availableOrders.map((ord) => (
                <button
                  key={ord.id}
                  type="button"
                  onClick={() => handleSelectOrder(ord.id)}
                  className={`px-2.5 py-1 rounded-lg font-mono font-bold text-xs border transition cursor-pointer ${
                    ord.id === selectedOrderId
                      ? 'bg-blue-600 text-white border-blue-700 shadow-2xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  #{ord.tokenNo} ({formatDisplayDate(ord.orderDate)})
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ================= MODE 1: সম্পূর্ণ ভিউ (FULL VIEW) ================= */}
        {mode === 'view' ? (
          <div className="overflow-y-auto p-4 sm:p-6 space-y-5 flex-1 bg-slate-50/40">
            {/* 1. Customer Profile & Contact Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <User className="w-4 h-4 text-blue-600" />
                  <span>কাস্টমারের সম্পূর্ণ তথ্য, মোবাইল নাম্বার ও ঠিকানা</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setMode('edit')}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold border border-blue-200 cursor-pointer transition"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>তথ্য ও ঠিকানা এডিট</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-500 font-semibold block">কাস্টমারের নাম</span>
                  <span className="text-sm font-extrabold text-slate-900 mt-0.5 block">{name || '-'}</span>
                </div>

                <div className="p-2.5 rounded-xl bg-blue-50/60 border border-blue-200">
                  <span className="text-[10px] text-blue-800 font-semibold block">মোবাইল নাম্বার</span>
                  <a
                    href={`tel:${phone}`}
                    className="text-sm font-mono font-black text-blue-800 hover:underline flex items-center gap-1 mt-0.5"
                  >
                    <Phone className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>{phone || '-'}</span>
                  </a>
                  {altPhone && (
                    <span className="text-[11px] font-mono text-slate-600 block mt-0.5">বিকল্প: {altPhone}</span>
                  )}
                </div>

                <div className="p-2.5 rounded-xl bg-emerald-50/50 border border-emerald-200 sm:col-span-2">
                  <span className="text-[10px] text-emerald-800 font-semibold block">সম্পূর্ণ ঠিকানা / এলাকা</span>
                  <span className="text-xs sm:text-sm font-bold text-slate-900 flex items-start gap-1.5 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{address || 'ঠিকানা উল্লেখ নেই'}</span>
                  </span>
                </div>
              </div>

              {notes && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 font-medium">
                  <strong className="text-amber-900">বিশেষ নোট:</strong> {notes}
                </div>
              )}
            </div>

            {/* 2. Active Order Full Measurements & Design View */}
            {activeOriginalOrder && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                      <Scissors className="w-4 h-4 text-emerald-600" />
                      <span>অর্ডার #{activeOriginalOrder.tokenNo} — পুরো মাপ ও ডিজাইন</span>
                    </h3>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-mono font-bold">
                      <Calendar className="w-3 h-3" /> অর্ডার: {formatDisplayDate(orderDate)}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 text-[11px] font-mono font-bold">
                      <Clock className="w-3 h-3 text-amber-600" /> ডেলিভারি: {formatDisplayDate(deliveryDate)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setMode('edit')}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-300 cursor-pointer transition"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>মাপ ও ডিজাইন এডিট</span>
                    </button>
                  </div>
                </div>

                {/* Each Dress Item Full Measurements & Design */}
                <div className="space-y-4">
                  {editableItems.map((item, idx) => {
                    const isPant = item.dressType === 'pant';
                    const isLower = isLowerGarmentType(item.dressType);
                    const viewFields = isPant
                      ? PANT_MEASUREMENT_FIELDS
                      : isLower
                      ? LOWER_MEASUREMENT_FIELDS
                      : UPPER_MEASUREMENT_FIELDS;
                    const measEntries = [
                      ...viewFields.map((f) => ({
                        key: f.key,
                        label: f.label,
                        value: item.measurements?.[f.key] || '',
                      })),
                      ...(isLower
                        ? [
                            {
                              key: 'beltOrElastic',
                              label: 'কোমরের ধরন',
                              value: item.measurements?.beltOrElastic || '',
                            },
                          ]
                        : []),
                    ];
                    const filledDesign = [
                      { label: 'ফিটিং ধরন', val: item.styleDetails?.fitStyle },
                      { label: 'কলার', val: item.styleDetails?.collarStyle },
                      { label: 'পকেট', val: item.styleDetails?.pocketStyle },
                      { label: 'হাতা', val: item.styleDetails?.sleeveStyle },
                      { label: 'কাফ', val: item.styleDetails?.cuffStyle },
                      { label: 'চেন', val: item.styleDetails?.zipperStyle },
                      { label: 'বোতাম', val: item.styleDetails?.buttonStyle },
                      { label: 'কোমরের ধরন', val: item.measurements?.beltOrElastic },
                      ...(item.styleDetails?.backPocket
                        ? [
                            {
                              label: 'পিছনে পকেট',
                              val: `${Math.min(2, Math.max(1, Number(item.styleDetails?.backPocketCount) || 1)) === 2 ? '২' : '১'}টি`,
                            },
                          ]
                        : []),
                      ...((item.styleDetails?.stickerDesigns || []).map((st) => ({ label: 'স্টিকার', val: st }))),
                      ...((item.styleDetails?.extraDesigns || []).map((ed) => ({ label: 'অতিরিক্ত ডিজাইন', val: ed }))),
                    ].filter((d) => d.val && String(d.val).trim() !== '');

                    return (
                      <div key={item.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-blue-600 text-white text-xs font-black">
                              পোশাক #{idx + 1}
                            </span>
                            <span className="font-extrabold text-sm text-slate-900">
                              {item.title} ({DRESS_TYPE_LABELS[item.dressType] || item.dressType})
                            </span>
                            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 text-xs font-bold">
                              {item.quantity} পিস
                            </span>
                          </div>
                          <div className="text-xs font-mono font-bold text-slate-700">
                            মজুরি: ৳{item.makingRate} × {item.quantity} = <strong className="text-slate-950">৳{item.makingRate * item.quantity}</strong>
                          </div>
                        </div>

                        {/* Full Measurements Grid */}
                        <div>
                          <span className="text-xs font-bold text-slate-700 flex items-center gap-1 mb-1.5">
                            <Ruler className="w-3.5 h-3.5 text-blue-600" />
                            <span>সম্পূর্ণ মাপসমূহ (ইঞ্চিতে):</span>
                          </span>
                          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                            {measEntries.map((m) => (
                              <div
                                key={m.key}
                                className={`p-2 rounded-lg border text-center ${
                                  m.value
                                    ? 'bg-white border-emerald-400 shadow-2xs'
                                    : 'bg-slate-100/70 border-slate-200 opacity-60'
                                }`}
                              >
                                <span className="text-[10px] text-slate-600 font-bold block">{m.label}</span>
                                <span className="text-sm font-mono font-black text-slate-950">
                                  {m.value ? (m.key === 'beltOrElastic' ? m.value : `${m.value}"`) : '-'}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Full Design Specifications */}
                        <div className="bg-white rounded-xl border border-indigo-200 p-3 space-y-2">
                          <span className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                            <Palette className="w-3.5 h-3.5 text-indigo-600" />
                            <span>পোশাকের ডিজাইন ও স্টাইল বিবরণ:</span>
                          </span>
                          {filledDesign.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              {filledDesign.map((d, i) => (
                                <div key={i} className="px-2.5 py-1 rounded-lg bg-indigo-50/70 border border-indigo-200 text-xs">
                                  <span className="text-indigo-700 font-semibold">{d.label}: </span>
                                  <strong className="text-slate-900 font-bold">{d.val}</strong>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-slate-500">কোনো নির্দিষ্ট ডিজাইন যুক্ত করা হয়নি</span>
                          )}

                          {/* Cloth & Notes */}
                          <div className="flex flex-wrap items-center gap-3 pt-1.5 border-t border-slate-100 text-xs">
                            <span className="text-amber-950 font-semibold">
                              🧵 কাপড়: {item.clothDetails || (item.clothSource === 'customer' ? 'কাস্টমারের নিজস্ব কাপড়' : 'দোকানের কাপড়')}
                            </span>
                            {item.sampleTagNo && (
                              <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 font-mono font-bold text-[11px] flex items-center gap-1">
                                <Tag className="w-3 h-3" /> ট্যাগ: {item.sampleTagNo}
                              </span>
                            )}
                          </div>

                          {item.styleDetails?.specialNotes && (
                            <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 font-medium">
                              <strong>বিশেষ নির্দেশনা:</strong> {item.styleDetails.specialNotes}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Order Financials Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-100 border border-slate-200 text-xs">
                  <div className="flex flex-wrap items-center gap-4">
                    <span>মোট বিল: <strong className="font-mono text-slate-950">৳{activeOriginalOrder.totalAmount}</strong></span>
                    <span className="text-emerald-800">জমা: <strong className="font-mono">৳{activeOriginalOrder.advancePaid}</strong></span>
                    <span className={activeOriginalOrder.dueAmount > 0 ? 'text-rose-700 font-bold' : 'text-slate-600'}>
                      বকেয়া: <strong className="font-mono">৳{activeOriginalOrder.dueAmount}</strong>
                    </span>
                  </div>
                  {orderNotes && <span className="text-slate-700">অর্ডার নোট: <strong>{orderNotes}</strong></span>}
                </div>
              </div>
            )}

            {/* 3. Customer Saved Permanent Measurements Summary */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  <span>কাস্টমারের প্রোফাইলে সংরক্ষিত স্থায়ী মাপসমূহ</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setMode('edit')}
                  className="text-xs text-blue-700 hover:underline font-bold cursor-pointer"
                >
                  স্থায়ী মাপ পরিবর্তন করুন →
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[
                  { label: 'পাঞ্জাবি / জুব্বা / এরাবিয়ান', data: punjabi, color: 'blue', isLower: false },
                  { label: 'পায়জামা / সেলোয়ার', data: pajama, color: 'emerald', isLower: true },
                  { label: 'শার্ট', data: shirt, color: 'sky', isLower: false },
                  { label: 'প্যান্ট', data: pant, color: 'purple', isLower: true },
                ].map((group) => {
                  const entries = getSavedMeasurementBadges(
                    group.data as unknown as Record<string, string | undefined>,
                    group.isLower
                  );
                  if (entries.length === 0) return null;
                  return (
                    <div key={group.label} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      <span className="text-xs font-extrabold text-slate-800 block">{group.label}</span>
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
                        {entries.map(([k, val]) => (
                          <div key={k} className="bg-white px-2 py-1 rounded border border-slate-200 text-center">
                            <span className="text-[10px] text-slate-500 block font-medium">
                              {MEASUREMENT_LABEL_MAP[k] || k}
                            </span>
                            <span className="text-xs font-mono font-black text-slate-900">
                              {k === 'beltOrElastic' ? val : `${val}"`}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {getSavedMeasurementBadges(punjabi as unknown as Record<string, string | undefined>).length === 0 &&
                getSavedMeasurementBadges(pajama as unknown as Record<string, string | undefined>, true).length === 0 &&
                getSavedMeasurementBadges(shirt as unknown as Record<string, string | undefined>).length === 0 &&
                getSavedMeasurementBadges(pant as unknown as Record<string, string | undefined>, true).length === 0 && (
                  <p className="text-xs text-slate-500 italic">কাস্টমারের প্রোফাইলে এখনো আলাদা স্থায়ী মাপ সেভ করা নেই।</p>
                )}
            </div>
          </div>
        ) : (
          /* ================= MODE 2: এডিট মোড (FULL EDIT MODE) ================= */
          <form onSubmit={handleSaveAll} className="overflow-y-auto p-4 sm:p-6 space-y-5 flex-1">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* 1. Customer Basic Info */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
              <h3 className="text-xs sm:text-sm font-extrabold text-slate-800 flex items-center gap-1.5">
                <User className="w-4 h-4 text-blue-600" /> ১. কাস্টমারের তথ্য, মোবাইল নাম্বার ও ঠিকানা এডিট
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-slate-700 font-semibold mb-1">
                    কাস্টমারের নাম <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    autoCapitalize="words"
                    value={name}
                    onChange={(e) => applyTitleCaseOnInput(e.target, setName)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-500 shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-700 font-semibold mb-1">
                    মোবাইল নম্বর <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 font-mono focus:outline-none focus:border-blue-500 shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-700 font-semibold mb-1">ঠিকানা / এলাকা</label>
                  <input
                    type="text"
                    placeholder="যেমন: বদরগঞ্জ রোড, রংপুর"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-500 shadow-2xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-700 font-medium mb-1">কাস্টমারের বিশেষ নোট</label>
                <input
                  type="text"
                  placeholder="যেমন: টাইট ফিটিংস পছন্দ করেন"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500 shadow-2xs"
                />
              </div>
            </div>

            {/* 2. Active Order Measurements, Design & Dress Details Edit */}
            {activeOriginalOrder && onSaveOrder && (
              <div className="bg-emerald-50/40 p-4 rounded-2xl border border-emerald-300 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-200 pb-2.5">
                  <h3 className="text-xs sm:text-sm font-extrabold text-emerald-950 flex items-center gap-1.5">
                    <Scissors className="w-4 h-4 text-emerald-600" />
                    <span>২. অর্ডার #{activeOriginalOrder.tokenNo} — পোশাকের মাপ ও ডিজাইন এডিট</span>
                  </h3>

                  <label className="flex items-center gap-1.5 text-xs font-bold text-emerald-900 cursor-pointer bg-white px-2.5 py-1 rounded-lg border border-emerald-200">
                    <input
                      type="checkbox"
                      checked={syncOrderMeasToCustomer}
                      onChange={(e) => setSyncOrderMeasToCustomer(e.target.checked)}
                      className="rounded text-emerald-600 focus:ring-0 cursor-pointer"
                    />
                    <span>কাস্টমারের স্থায়ী মাপেও আপডেট করুন</span>
                  </label>
                </div>

                {/* Order Dates & Urgent */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-white p-3 rounded-xl border border-emerald-200">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">অর্ডার তারিখ</label>
                    <input
                      type="date"
                      value={orderDate}
                      onChange={(e) => setOrderDate(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">ডেলিভারি তারিখ</label>
                    <input
                      type="date"
                      value={deliveryDate}
                      onChange={(e) => setDeliveryDate(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2 flex items-end gap-3">
                    <div className="flex-1">
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">অর্ডার বিশেষ নোট</label>
                      <input
                        type="text"
                        placeholder="অর্ডার সংক্রান্ত নোট"
                        value={orderNotes}
                        onChange={(e) => setOrderNotes(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
                      />
                    </div>
                    <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800 cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={isUrgent}
                        onChange={(e) => setIsUrgent(e.target.checked)}
                        className="rounded text-rose-600 focus:ring-0"
                      />
                      <span>জরুরি</span>
                    </label>
                  </div>
                </div>

                {/* Each Item Editor */}
                <div className="space-y-4">
                  {editableItems.map((item, idx) => {
                    const isPant = item.dressType === 'pant';
                    const isLower = isLowerGarmentType(item.dressType);
                    const fields = isPant
                      ? PANT_MEASUREMENT_FIELDS
                      : isLower
                      ? LOWER_MEASUREMENT_FIELDS
                      : UPPER_MEASUREMENT_FIELDS;

                    const collarOpts = Array.from(
                      new Set([
                        ...activeDesignOptions.collars,
                        ...(item.styleDetails?.collarStyle ? [item.styleDetails.collarStyle] : []),
                      ])
                    );
                    const pocketOpts = Array.from(
                      new Set([
                        ...activeDesignOptions.pockets,
                        'বুকপকেট ও বগলে পকেট উভয়ই',
                        ...(item.styleDetails?.pocketStyle ? [item.styleDetails.pocketStyle] : []),
                      ])
                    );
                    const sleeveOpts = Array.from(
                      new Set([
                        ...activeDesignOptions.sleeves,
                        ...(item.styleDetails?.sleeveStyle ? [item.styleDetails.sleeveStyle] : []),
                      ])
                    );
                    const zipperOpts = Array.from(
                      new Set([
                        ...activeDesignOptions.zippers,
                        ...(item.styleDetails?.zipperStyle ? [item.styleDetails.zipperStyle] : []),
                      ])
                    );
                    const buttonOpts = Array.from(
                      new Set([
                        ...activeDesignOptions.buttons,
                        ...(item.styleDetails?.buttonStyle ? [item.styleDetails.buttonStyle] : []),
                      ])
                    );

                    return (
                      <div key={item.id} className="bg-white rounded-2xl border border-slate-300 p-3.5 sm:p-4 space-y-3 shadow-2xs">
                        {/* Item Title, Type, Qty, Rate */}
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pb-2.5 border-b border-slate-200">
                          <div className="sm:col-span-3">
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">
                              পোশাক #{idx + 1} ধরন
                            </label>
                            <select
                              value={item.dressType}
                              onChange={(e) => {
                                const newType = e.target.value as DressType;
                                updateItemField(item.id, 'dressType', newType);
                              }}
                              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-900"
                            >
                              {allDressOptions.map((dt) => (
                                <option key={dt.type} value={dt.type}>
                                  {dt.label}
                                </option>
                              ))}
                              {!allDressOptions.some((dt) => dt.type === item.dressType) && (
                                <option value={item.dressType}>
                                  {getDressLabelWithCustom(item.dressType, settings)}
                                </option>
                              )}
                            </select>
                          </div>

                          <div className="sm:col-span-5">
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">ফিটিং ধরন (একক নির্বাচন)</label>
                            <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="ফিটিং ধরন">
                              {FIT_STYLE_OPTIONS.map((fitOpt) => {
                                const isSelected = item.styleDetails?.fitStyle === fitOpt;
                                return (
                                  <button
                                    key={fitOpt}
                                    type="button"
                                    role="radio"
                                    aria-checked={isSelected}
                                    onClick={() => updateItemStyle(item.id, 'fitStyle', isSelected ? '' : fitOpt)}
                                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold border transition cursor-pointer select-none ${
                                      isSelected
                                        ? 'bg-emerald-50 border-emerald-500 text-emerald-900 shadow-2xs'
                                        : 'bg-slate-50 border-slate-300 text-slate-700 hover:border-blue-400'
                                    }`}
                                  >
                                    <span
                                      className={`w-3.5 h-3.5 rounded border flex items-center justify-center text-[10px] font-black transition ${
                                        isSelected
                                          ? 'bg-emerald-600 border-emerald-600 text-white'
                                          : 'bg-white border-slate-400 text-transparent'
                                      }`}
                                    >
                                      ✓
                                    </span>
                                    <span>{fitOpt}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="sm:col-span-2">
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">পরিমাণ (পিস)</label>
                            <input
                              type="number"
                              min={1}
                              value={item.quantity}
                              onChange={(e) => updateItemField(item.id, 'quantity', Math.max(1, parseInt(e.target.value, 10) || 1))}
                              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-slate-900 text-center"
                            />
                          </div>

                          <div className="sm:col-span-2">
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">মজুরি (৳)</label>
                            <input
                              type="number"
                              min={0}
                              value={item.makingRate}
                              onChange={(e) => updateItemField(item.id, 'makingRate', Math.max(0, parseFloat(e.target.value) || 0))}
                              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-slate-900 text-center"
                            />
                          </div>
                        </div>

                        {/* Karigor Wage Auto-Condition Bar */}
                        {(() => {
                          const karigorCalc = calculateKarigorWage(item.dressType, item.styleDetails, settings);
                          const currentWage = item.karigorWage !== undefined ? item.karigorWage : karigorCalc.totalWage;
                          const isManualWage = Boolean(manualWageItemIds[item.id]);
                          return (
                            <div className="flex flex-wrap items-center justify-between gap-2 bg-indigo-50/70 border border-indigo-200 rounded-xl px-3 py-2 text-xs">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-indigo-950 flex items-center gap-1">
                                  <Scissors className="w-3.5 h-3.5 text-indigo-600" />
                                  কারিগর মজুরি (কন্ডিশন):
                                </span>
                                <span className="px-2 py-0.5 rounded bg-white border border-indigo-200 text-indigo-800 font-mono font-bold text-[11px]">
                                  অটো: {karigorCalc.formulaText} ৳
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <input
                                  type="number"
                                  min={0}
                                  value={currentWage}
                                  onChange={(e) =>
                                    updateItemKarigorWage(item.id, e.target.value === '' ? 0 : parseInt(e.target.value, 10) || 0)
                                  }
                                  className="w-24 bg-white border border-indigo-300 rounded-lg px-2 py-1 text-xs font-mono font-bold text-indigo-950 text-right"
                                />
                                <span className="text-[11px] font-semibold text-slate-600">
                                  / পিস {item.quantity > 1 ? `(মোট ৳${toBanglaNum(currentWage * item.quantity)})` : ''}
                                </span>
                                {isManualWage && (
                                  <button
                                    type="button"
                                    onClick={() => resetItemKarigorWageToAuto(item.id)}
                                    className="px-2 py-0.5 rounded bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-900 text-[10.5px] font-bold cursor-pointer"
                                  >
                                    অটো হিসাব
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })()}

                        {/* Order Item Measurements Grid */}
                        <div className="space-y-2">
                          <span className="text-xs font-bold text-blue-900 flex items-center gap-1">
                            <Ruler className="w-3.5 h-3.5 text-blue-600" />
                            <span>পোশাক #{idx + 1} এর পুরো মাপ (ইঞ্চিতে):</span>
                          </span>
                          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
                            {fields.map((f) => {
                              const val = item.measurements?.[f.key] || '';
                              const isEntered = Boolean(val && val.trim() !== '');
                              const isSkipEnter =
                                !isLower && (f.key === 'chestLoose' || f.key === 'collarLoose' || f.key === 'flare');
                              return (
                                <div
                                  key={f.key}
                                  className={`p-1.5 rounded-xl border ${
                                    isEntered ? 'bg-emerald-50/80 border-emerald-400' : 'bg-slate-50 border-slate-200'
                                  }`}
                                >
                                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5 truncate">
                                    {f.label}
                                  </label>
                                  <div className="flex items-center gap-0.5">
                                    <input
                                      type="text"
                                      value={val}
                                      data-skip-enter={isSkipEnter ? 'true' : undefined}
                                      onChange={(e) => updateItemMeasurement(item.id, f.key, e.target.value)}
                                      onKeyDown={handleEditInputKeyDown}
                                      className="w-full text-center font-mono font-black text-xs sm:text-sm bg-white border border-slate-300 rounded px-1 py-1 text-slate-950 focus:border-blue-500 focus:outline-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => stepItemMeasurement(item.id, f.key, 0.5)}
                                      className="px-1.5 py-1 text-[11px] font-bold rounded bg-slate-200 hover:bg-slate-300 text-slate-800 cursor-pointer"
                                    >
                                      +
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => stepItemMeasurement(item.id, f.key, -0.5)}
                                      className="px-1.5 py-1 text-[11px] font-bold rounded bg-slate-200 hover:bg-slate-300 text-slate-800 cursor-pointer"
                                    >
                                      -
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Order Item Design Editor */}
                        <div className="p-3 rounded-xl bg-indigo-50/50 border border-indigo-200 space-y-2.5">
                          <span className="text-xs font-extrabold text-indigo-950 flex items-center gap-1.5">
                            <Palette className="w-3.5 h-3.5 text-indigo-600" />
                            <span>পোশাক #{idx + 1} এর ডিজাইন / স্টাইল এডিট:</span>
                          </span>

                          {isLower ? (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                              <div>
                                <label className="block text-[11px] font-bold text-slate-700 mb-1">কোমরের ধরন</label>
                                <select
                                  value={item.measurements?.beltOrElastic || 'ফিতা'}
                                  onChange={(e) => updateItemMeasurement(item.id, 'beltOrElastic', e.target.value)}
                                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
                                >
                                  <option value="ফিতা">ফিতা</option>
                                  <option value="ইলাস্টিক">ইলাস্টিক</option>
                                  <option value="বেল্ট">বেল্ট</option>
                                </select>
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold text-slate-700 mb-1">চেন (Zipper)</label>
                                <select
                                  value={item.styleDetails?.zipperStyle || ''}
                                  onChange={(e) => updateItemStyle(item.id, 'zipperStyle', e.target.value)}
                                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
                                >
                                  <option value="">নির্বাচন করুন</option>
                                  {zipperOpts.map((opt) => (
                                    <option key={opt} value={opt}>{opt}</option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold text-slate-700 mb-1">পকেট ডিজাইন</label>
                                <select
                                  value={item.styleDetails?.pocketStyle || ''}
                                  onChange={(e) => updateItemStyle(item.id, 'pocketStyle', e.target.value)}
                                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
                                >
                                  <option value="">সাধারণ</option>
                                  {pocketOpts.map((opt) => (
                                    <option key={opt} value={opt}>{opt}</option>
                                  ))}
                                </select>
                              </div>
                              <div className="sm:col-span-3">
                                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                  পিছনে পকেট (সর্বনিম্ন ১, সর্বোচ্চ ২)
                                </label>
                                <div
                                  className={`inline-flex flex-wrap items-center gap-3 px-3 py-1.5 rounded-lg border transition ${
                                    item.styleDetails?.backPocket
                                      ? 'bg-emerald-50 border-emerald-500 text-emerald-950 shadow-2xs'
                                      : 'bg-white border-slate-300 text-slate-700'
                                  }`}
                                >
                                  <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer select-none">
                                    <input
                                      type="checkbox"
                                      checked={Boolean(item.styleDetails?.backPocket)}
                                      onChange={(e) => toggleItemBackPocket(item.id, e.target.checked)}
                                      className="w-3.5 h-3.5 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                                    />
                                    <span>পিছনে পকেট</span>
                                  </label>

                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[11px] font-semibold text-slate-600">সংখ্যা:</span>
                                    <div className="inline-flex items-center rounded-md border border-slate-300 bg-white overflow-hidden">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateItemBackPocketCount(
                                            item.id,
                                            Math.max(1, (Number(item.styleDetails?.backPocketCount) || 1) - 1)
                                          )
                                        }
                                        className="px-2 py-0.5 text-xs font-black text-slate-700 hover:bg-slate-100 cursor-pointer"
                                        title="কমান (সর্বনিম্ন ১)"
                                      >
                                        -
                                      </button>
                                      <input
                                        type="number"
                                        min={1}
                                        max={2}
                                        value={item.styleDetails?.backPocket ? (item.styleDetails?.backPocketCount || 1) : ''}
                                        placeholder="১-২"
                                        onChange={(e) => {
                                          const val = parseInt(e.target.value, 10);
                                          if (!Number.isNaN(val)) updateItemBackPocketCount(item.id, val);
                                        }}
                                        className="w-10 text-center text-xs font-mono font-black text-slate-900 bg-white focus:outline-none py-0.5 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateItemBackPocketCount(
                                            item.id,
                                            Math.min(2, (Number(item.styleDetails?.backPocketCount) || 1) + 1)
                                          )
                                        }
                                        className="px-2 py-0.5 text-xs font-black text-slate-700 hover:bg-slate-100 cursor-pointer"
                                        title="বাড়ান (সর্বোচ্চ ২)"
                                      >
                                        +
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              </div>
                              {extraCustomDesignOptions.length > 0 && (
                                <div className="sm:col-span-3 pt-1">
                                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                    অতিরিক্ত ডিজাইন কন্ডিশন (প্রয়োজনে টিক মার্ক দিন):
                                  </label>
                                  <div className="flex flex-wrap gap-2">
                                    {extraCustomDesignOptions.map((opt) => {
                                      const isChecked = (item.styleDetails?.extraDesigns || []).includes(opt);
                                      return (
                                        <label
                                          key={opt}
                                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer select-none transition ${
                                            isChecked
                                              ? 'bg-emerald-50 border-emerald-500 text-emerald-900 shadow-2xs'
                                              : 'bg-white border-slate-300 text-slate-700 hover:border-blue-400'
                                          }`}
                                        >
                                          <input
                                            type="checkbox"
                                            checked={isChecked}
                                            onChange={() => toggleItemExtraDesign(item.id, opt)}
                                            className="w-3.5 h-3.5 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                                          />
                                          <span>{opt}</span>
                                        </label>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                          ) : (
                            <>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                              <div>
                                <label className="block text-[11px] font-bold text-slate-700 mb-1">কলার (Collar)</label>
                                <select
                                  value={item.styleDetails?.collarStyle || ''}
                                  onChange={(e) => updateItemStyle(item.id, 'collarStyle', e.target.value)}
                                  className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs text-slate-900"
                                >
                                  <option value="">নির্বাচন করুন</option>
                                  {collarOpts.map((opt) => (
                                    <option key={opt} value={opt}>{opt}</option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label className="block text-[11px] font-bold text-slate-700 mb-1">পকেট (Pocket)</label>
                                <select
                                  value={item.styleDetails?.pocketStyle || ''}
                                  onChange={(e) => updateItemStyle(item.id, 'pocketStyle', e.target.value)}
                                  className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs text-slate-900"
                                >
                                  <option value="">নির্বাচন করুন</option>
                                  {pocketOpts.map((opt) => (
                                    <option key={opt} value={opt}>{opt}</option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label className="block text-[11px] font-bold text-slate-700 mb-1">হাতা (Sleeve)</label>
                                <select
                                  value={item.styleDetails?.sleeveStyle || ''}
                                  onChange={(e) => updateItemStyle(item.id, 'sleeveStyle', e.target.value)}
                                  className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs text-slate-900"
                                >
                                  <option value="">নির্বাচন করুন</option>
                                  {sleeveOpts.map((opt) => (
                                    <option key={opt} value={opt}>{opt}</option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label className="block text-[11px] font-bold text-slate-700 mb-1">চেন (Zipper)</label>
                                <select
                                  value={item.styleDetails?.zipperStyle || ''}
                                  onChange={(e) => updateItemStyle(item.id, 'zipperStyle', e.target.value)}
                                  className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs text-slate-900"
                                >
                                  <option value="">নির্বাচন করুন</option>
                                  {zipperOpts.map((opt) => (
                                    <option key={opt} value={opt}>{opt}</option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label className="block text-[11px] font-bold text-slate-700 mb-1">বোতাম (Button)</label>
                                <select
                                  value={item.styleDetails?.buttonStyle || ''}
                                  onChange={(e) => updateItemStyle(item.id, 'buttonStyle', e.target.value)}
                                  className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs text-slate-900"
                                >
                                  <option value="">নির্বাচন করুন</option>
                                  {buttonOpts.map((opt) => (
                                    <option key={opt} value={opt}>{opt}</option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            {/* স্টিকার অপশন */}
                            <div className="pt-1.5">
                              <div className="rounded-xl border border-slate-300 bg-white overflow-hidden shadow-2xs">
                                <button
                                  type="button"
                                  onClick={() => toggleStickerPanel(item.id)}
                                  className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left hover:bg-slate-50 transition cursor-pointer"
                                >
                                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                                    <span className="text-xs font-extrabold text-slate-800">স্টিকার</span>
                                    {(item.styleDetails?.stickerDesigns || []).length > 0 ? (
                                      <div className="flex flex-wrap gap-1">
                                        {(item.styleDetails?.stickerDesigns || []).map((st) => (
                                          <span
                                            key={st}
                                            className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 border border-blue-200 text-[10.5px] font-bold"
                                          >
                                            ✓ {st}
                                          </span>
                                        ))}
                                      </div>
                                    ) : (
                                      <span className="text-[11px] text-slate-400 font-medium">
                                        -- নির্বাচন করুন --
                                      </span>
                                    )}
                                  </div>
                                  <ChevronDown
                                    className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                                      openStickerIds[item.id] ? 'rotate-180' : ''
                                    }`}
                                  />
                                </button>

                                {openStickerIds[item.id] && (
                                  <div className="px-3 py-2 border-t border-slate-200 bg-slate-50/70">
                                    <div className="flex flex-wrap gap-2">
                                      {STICKER_DESIGN_CHECKBOX_OPTIONS.map((stickerOpt) => {
                                        const isChecked = (item.styleDetails?.stickerDesigns || []).includes(stickerOpt);
                                        return (
                                          <label
                                            key={stickerOpt}
                                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer select-none transition ${
                                              isChecked
                                                ? 'bg-blue-50 border-blue-500 text-blue-900 shadow-2xs'
                                                : 'bg-white border-slate-300 text-slate-700 hover:border-blue-400'
                                            }`}
                                          >
                                            <input
                                              type="checkbox"
                                              checked={isChecked}
                                              onChange={() => toggleItemStickerDesign(item.id, stickerOpt)}
                                              className="w-3.5 h-3.5 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                                            />
                                            <span>{stickerOpt}</span>
                                          </label>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="pt-1.5">
                              <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                                অতিরিক্ত ডিজাইন বৈশিষ্ট্য (প্রয়োজনে টিক মার্ক দিন):
                              </label>
                              <div className="flex flex-wrap gap-2">
                                {Array.from(new Set([...EXTRA_DESIGN_CHECKBOX_OPTIONS, ...extraCustomDesignOptions])).map((opt) => {
                                  const isChecked = (item.styleDetails?.extraDesigns || []).includes(opt);
                                  return (
                                    <label
                                      key={opt}
                                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer select-none transition ${
                                        isChecked
                                          ? 'bg-emerald-50 border-emerald-500 text-emerald-900 shadow-2xs'
                                          : 'bg-white border-slate-300 text-slate-700 hover:border-blue-400'
                                      }`}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={isChecked}
                                        onChange={() => toggleItemExtraDesign(item.id, opt)}
                                        className="w-3.5 h-3.5 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                                      />
                                      <span>{opt}</span>
                                    </label>
                                  );
                                })}
                              </div>
                            </div>

                            {/* পিছনে পকেট (টিক মার্ক + সংখ্যা সর্বনিম্ন ১, সর্বোচ্চ ২) */}
                            <div className="pt-1.5">
                              <div
                                className={`inline-flex flex-wrap items-center gap-3 px-3 py-1.5 rounded-lg border transition ${
                                  item.styleDetails?.backPocket
                                    ? 'bg-emerald-50 border-emerald-500 text-emerald-950 shadow-2xs'
                                    : 'bg-white border-slate-300 text-slate-700'
                                }`}
                              >
                                <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer select-none">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(item.styleDetails?.backPocket)}
                                    onChange={(e) => toggleItemBackPocket(item.id, e.target.checked)}
                                    className="w-3.5 h-3.5 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                                  />
                                  <span>পিছনে পকেট</span>
                                </label>

                                <div className="flex items-center gap-1.5">
                                  <span className="text-[11px] font-semibold text-slate-600">সংখ্যা (১-২):</span>
                                  <div className="inline-flex items-center rounded-md border border-slate-300 bg-white overflow-hidden">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateItemBackPocketCount(
                                          item.id,
                                          Math.max(1, (Number(item.styleDetails?.backPocketCount) || 1) - 1)
                                        )
                                      }
                                      className="px-2 py-0.5 text-xs font-black text-slate-700 hover:bg-slate-100 cursor-pointer"
                                      title="কমান (সর্বনিম্ন ১)"
                                    >
                                      -
                                    </button>
                                    <input
                                      type="number"
                                      min={1}
                                      max={2}
                                      value={item.styleDetails?.backPocket ? (item.styleDetails?.backPocketCount || 1) : ''}
                                      placeholder="১-২"
                                      onChange={(e) => {
                                        const val = parseInt(e.target.value, 10);
                                        if (!Number.isNaN(val)) updateItemBackPocketCount(item.id, val);
                                      }}
                                      className="w-10 text-center text-xs font-mono font-black text-slate-900 bg-white focus:outline-none py-0.5 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateItemBackPocketCount(
                                          item.id,
                                          Math.min(2, (Number(item.styleDetails?.backPocketCount) || 1) + 1)
                                        )
                                      }
                                      className="px-2 py-0.5 text-xs font-black text-slate-700 hover:bg-slate-100 cursor-pointer"
                                      title="বাড়ান (সর্বোচ্চ ২)"
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </>
                          )}

                          {/* Cloth details, Tag & Special Notes */}
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
                            <div className="sm:col-span-3">
                              <label className="block text-[10.5px] font-semibold text-slate-700 mb-0.5">কাপড়ের উৎস</label>
                              <select
                                value={item.clothSource}
                                onChange={(e) => updateItemField(item.id, 'clothSource', e.target.value as 'customer' | 'shop')}
                                className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs text-slate-900"
                              >
                                <option value="customer">কাস্টমারের কাপড়</option>
                                <option value="shop">দোকানের কাপড়</option>
                              </select>
                            </div>
                            <div className="sm:col-span-5">
                              <label className="block text-[10.5px] font-semibold text-slate-700 mb-0.5">কাপড়ের বিবরণ</label>
                              <input
                                type="text"
                                placeholder="যেমন: সাদা সুতি / নেভি ব্লু"
                                value={item.clothDetails || ''}
                                onChange={(e) => updateItemField(item.id, 'clothDetails', e.target.value)}
                                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
                              />
                            </div>
                            <div className="sm:col-span-4">
                              <label className="block text-[10.5px] font-semibold text-slate-700 mb-0.5">বিশেষ নির্দেশনা / ডিজাইন নোট</label>
                              <input
                                type="text"
                                placeholder="যেমন: ডাবল সেলাই, গোল ঘের"
                                value={item.styleDetails?.specialNotes || ''}
                                onChange={(e) => updateItemStyle(item.id, 'specialNotes', e.target.value)}
                                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Order Total Bill & Payment Edit Section */}
                <div className="bg-white rounded-2xl border-2 border-blue-200 p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
                  <div>
                    <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">
                      বিল ও পেমেন্ট হিসাব এডিট
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      মোট বিল বা জমা পরিবর্তন করলে বকেয়া স্বয়ংক্রিয়ভাবে হিসাব হবে
                    </p>
                  </div>

                  <div className="flex flex-wrap items-start gap-4 text-right">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        মোট বিল (৳):
                      </label>
                      <input
                        id="input-edit-order-total-bill"
                        type="number"
                        min={0}
                        placeholder="০"
                        value={displayedEditTotalInput}
                        onChange={(e) => {
                          setIsTotalManuallyEdited(true);
                          setTotalAmountInput(e.target.value);
                        }}
                        className="w-32 bg-slate-50 border border-blue-500 rounded-lg px-2.5 py-1.5 text-sm font-mono font-black text-slate-950 text-right focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                      {isTotalManuallyEdited && editItemsCalculatedTotal > 0 && finalEditTotalAmount !== editItemsCalculatedTotal && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsTotalManuallyEdited(false);
                            setTotalAmountInput(String(editItemsCalculatedTotal));
                          }}
                          className="block ml-auto mt-1 text-[10px] font-bold text-blue-700 hover:underline cursor-pointer"
                        >
                          ↺ মজুরির যোগফল (৳{editItemsCalculatedTotal})
                        </button>
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-emerald-800 mb-1">
                        মোট জমা (৳):
                      </label>
                      <input
                        id="input-edit-order-advance-paid"
                        type="number"
                        min={0}
                        placeholder="০"
                        value={advancePaidInput}
                        onChange={(e) => setAdvancePaidInput(e.target.value)}
                        className="w-28 bg-slate-50 border border-emerald-500 rounded-lg px-2.5 py-1.5 text-sm font-mono font-bold text-emerald-800 text-right focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                      />
                    </div>

                    <div>
                      <span className="block text-[11px] font-bold text-slate-600 mb-1">
                        অবশিষ্ট বকেয়া:
                      </span>
                      <span className={`inline-block text-lg font-mono font-black px-2.5 py-1 rounded-lg ${
                        finalEditDueAmount > 0 ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}>
                        ৳{finalEditDueAmount}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 3. Customer Saved Permanent Measurements Tabs */}
            {customer && (
              <div className="space-y-3 bg-white p-4 rounded-2xl border border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs sm:text-sm font-extrabold text-slate-800 flex items-center gap-1.5">
                    <Ruler className="w-4 h-4 text-blue-600" />
                    <span>{activeOriginalOrder ? '৩. ' : '২. '}কাস্টমারের স্থায়ী সংরক্ষিত পরিমাপ (ইঞ্চি)</span>
                  </h3>

                  <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                    {(
                      [
                        { id: 'punjabi', label: 'পাঞ্জাবি / জুব্বা' },
                        { id: 'pajama', label: 'পায়জামা / সেলোয়ার' },
                        { id: 'shirt', label: 'শার্ট' },
                        { id: 'pant', label: 'প্যান্ট' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveSavedTab(tab.id)}
                        className={`px-3 py-1 text-xs font-bold rounded-lg transition cursor-pointer ${
                          activeSavedTab === tab.id ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Punjabi Measurements */}
                {activeSavedTab === 'punjabi' && (
                  <div className="p-3.5 bg-blue-50/40 rounded-xl border border-blue-200 space-y-2.5">
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                      {(
                        [
                          { key: 'length', label: 'লম্বা' },
                          { key: 'chest', label: 'বুক' },
                          { key: 'chestLoose', label: 'বুকের লুজ' },
                          { key: 'shoulder', label: 'পুট' },
                          { key: 'sleeve', label: 'হাতা' },
                          { key: 'cuff', label: 'মুহুরী' },
                          { key: 'collar', label: 'কলার' },
                          { key: 'collarLoose', label: 'কলারের লুজ' },
                          { key: 'flare', label: 'ঘের' },
                        ] as const
                      ).map((f) => {
                        const isEntered = Boolean(punjabi[f.key] && punjabi[f.key]?.trim() !== '');
                        return (
                          <div
                            key={f.key}
                            className={`p-2 rounded-xl border transition-all ${
                              isEntered ? 'bg-emerald-50 border-emerald-500' : 'bg-white border-slate-200'
                            }`}
                          >
                            <label className={`block text-[10px] font-bold mb-1 ${isEntered ? 'text-emerald-900' : 'text-slate-600'}`}>
                              {f.label}
                            </label>
                            <div className="flex items-center gap-0.5">
                              <input
                                type="text"
                                value={punjabi[f.key] || ''}
                                onChange={(e) => setPunjabi((prev) => ({ ...prev, [f.key]: e.target.value }))}
                                className="w-full text-center font-mono font-bold text-sm rounded px-1 py-1 bg-white border border-slate-300 text-slate-900 focus:border-blue-500 focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => handleStepPunjabi(f.key, 0.5)}
                                className="px-1.5 py-1 text-xs font-bold rounded bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                              >
                                +
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStepPunjabi(f.key, -0.5)}
                                className="px-1.5 py-1 text-xs font-bold rounded bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                              >
                                -
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Pajama Measurements */}
                {activeSavedTab === 'pajama' && (
                  <div className="p-3.5 bg-emerald-50/40 rounded-xl border border-emerald-200 space-y-2.5">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {(
                        [
                          { key: 'length', label: 'লম্বা' },
                          { key: 'waist', label: 'কোমর' },
                          { key: 'bottom', label: 'মুহুরী' },
                          { key: 'thigh', label: 'রান' },
                          { key: 'crotch', label: 'হাই' },
                        ] as const
                      ).map((f) => {
                        const isEntered = Boolean(pajama[f.key] && pajama[f.key]?.trim() !== '');
                        return (
                          <div
                            key={f.key}
                            className={`p-2 rounded-xl border ${
                              isEntered ? 'bg-emerald-50 border-emerald-500' : 'bg-white border-slate-200'
                            }`}
                          >
                            <label className="block text-[10px] font-bold text-slate-700 mb-1">{f.label}</label>
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                value={pajama[f.key] || ''}
                                onChange={(e) => setPajama((prev) => ({ ...prev, [f.key]: e.target.value }))}
                                className="w-full text-center font-mono font-bold text-sm rounded px-1 py-1 bg-white border border-slate-300 text-slate-900"
                              />
                              <button
                                type="button"
                                onClick={() => handleStepPajama(f.key, 0.5)}
                                className="px-1.5 py-1 text-xs font-bold rounded bg-slate-100 hover:bg-slate-200 cursor-pointer"
                              >
                                +
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStepPajama(f.key, -0.5)}
                                className="px-1.5 py-1 text-xs font-bold rounded bg-slate-100 hover:bg-slate-200 cursor-pointer"
                              >
                                -
                              </button>
                            </div>
                          </div>
                        );
                      })}
                      <div className="p-2 rounded-xl border bg-white border-slate-200">
                        <label className="block text-[10px] font-bold text-slate-700 mb-1">কোমরের ধরন</label>
                        <select
                          value={pajama.beltOrElastic || 'ফিতা'}
                          onChange={(e) => setPajama((prev) => ({ ...prev, beltOrElastic: e.target.value as PajamaMeasurements['beltOrElastic'] }))}
                          className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs font-bold text-slate-900"
                        >
                          <option value="ফিতা">ফিতা</option>
                          <option value="ইলাস্টিক">ইলাস্টিক</option>
                          <option value="বেল্ট">বেল্ট</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* Shirt Measurements */}
                {activeSavedTab === 'shirt' && (
                  <div className="p-3.5 bg-sky-50/40 rounded-xl border border-sky-200">
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                      {(
                        [
                          { key: 'length', label: 'লম্বা' },
                          { key: 'chest', label: 'বুক' },
                          { key: 'chestLoose', label: 'বুকের লুজ' },
                          { key: 'shoulder', label: 'পুট' },
                          { key: 'sleeve', label: 'হাতা' },
                          { key: 'cuff', label: 'মুহুরী' },
                          { key: 'collar', label: 'কলার' },
                          { key: 'collarLoose', label: 'কলারের লুজ' },
                          { key: 'flare', label: 'ঘের' },
                        ] as const
                      ).map((f) => (
                        <div key={f.key} className="p-2 rounded-xl border bg-white border-slate-200">
                          <label className="block text-[10px] font-bold text-slate-600 mb-1">{f.label}</label>
                          <input
                            type="text"
                            value={shirt[f.key] || ''}
                            onChange={(e) => setShirt((prev) => ({ ...prev, [f.key]: e.target.value }))}
                            className="w-full text-center font-mono font-bold text-sm rounded px-1 py-1 bg-slate-50 border border-slate-300 text-slate-900"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Pant Measurements */}
                {activeSavedTab === 'pant' && (
                  <div className="p-3.5 bg-purple-50/40 rounded-xl border border-purple-200">
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                      {(
                        [
                          { key: 'length', label: 'লম্বা' },
                          { key: 'waist', label: 'কোমর' },
                          { key: 'hip', label: 'হিপ' },
                          { key: 'bottom', label: 'মুহুরী' },
                          { key: 'thigh', label: 'রান' },
                          { key: 'crotch', label: 'হাই' },
                        ] as const
                      ).map((f) => (
                        <div key={f.key} className="p-2 rounded-xl border bg-white border-slate-200">
                          <label className="block text-[10px] font-bold text-slate-600 mb-1">{f.label}</label>
                          <input
                            type="text"
                            value={pant[f.key] || ''}
                            onChange={(e) => setPant((prev) => ({ ...prev, [f.key]: e.target.value }))}
                            className="w-full text-center font-mono font-bold text-sm rounded px-1 py-1 bg-slate-50 border border-slate-300 text-slate-900"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Footer Actions inside Form */}
            <div className="flex flex-wrap items-center justify-between pt-3 border-t border-slate-200 shrink-0 gap-2">
              <div className="flex items-center gap-2">
                {customer && onDeleteCustomer && (
                  <button
                    type="button"
                    onClick={() => onDeleteCustomer(customer)}
                    className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs sm:text-sm font-bold border border-rose-200 transition cursor-pointer flex items-center gap-1.5"
                    title="কাস্টমার মুছে ফেলুন"
                  >
                    <Trash2 className="w-4 h-4 text-rose-600" />
                    <span>কাস্টমার মুছুন</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold border border-slate-200 transition cursor-pointer"
                >
                  বাতিল
                </button>
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-xs transition flex items-center gap-2 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>সব পরিবর্তন সংরক্ষণ করুন</span>
              </button>
            </div>
          </form>
        )}

        {/* Footer Action Bar for View Mode */}
        {mode === 'view' && (
          <div className="p-3.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2">
              {customer && onDeleteCustomer && (
                <button
                  type="button"
                  onClick={() => onDeleteCustomer(customer)}
                  className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold border border-rose-200 transition cursor-pointer flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                  <span>কাস্টমার মুছুন</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold transition cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>

            <div className="flex items-center gap-2">
              {activeOriginalOrder && onOpenPrintMemo && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPrintMemo(activeOriginalOrder);
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold border border-slate-300 shadow-2xs transition cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-blue-600" />
                  <span>রশিদ প্রিন্ট</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setMode('edit')}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-xs transition cursor-pointer"
              >
                <Edit3 className="w-4 h-4" />
                <span>তথ্য, মাপ ও ডিজাইন এডিট করুন</span>
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};
