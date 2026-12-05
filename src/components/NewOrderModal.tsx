import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { 
  Customer, 
  Order, 
  DressItem, 
  DressType, 
  DressStyleDetails,
  Karigor, 
  PunjabiMeasurements, 
  PajamaMeasurements, 
  PantMeasurements,
  DRESS_TYPE_LABELS, 
  PRIMARY_DRESS_TYPES,
  FIT_STYLE_OPTIONS,
  EXTRA_DESIGN_CHECKBOX_OPTIONS,
  STICKER_DESIGN_CHECKBOX_OPTIONS,
  AppSettings
} from '../types';
import { 
  Plus, 
  Trash2, 
  X, 
  Scissors, 
  User, 
  Phone, 
  MapPin, 
  Calendar, 
  Clock, 
  AlertCircle, 
  Check, 
  Tag, 
  Info,
  Printer,
  Eye,
  EyeOff,
  Sparkles,
  RotateCcw,
  Save,
  Download,
  MessageSquare,
  CheckCircle,
  Share2,
  Lock,
  Edit3,
  Search,
  SlidersHorizontal,
  ChevronDown
} from 'lucide-react';
import { formatDisplayDate } from '../utils/dateFormatter';
import { parseOrderSerialNumber, sortOrdersSerialLatestTop } from '../utils/orderSort';
import {
  MeasurementFormulaRules,
  DEFAULT_MEASUREMENT_RULES,
  FitStyleKey,
  ConditionCollarKey,
  loadMeasurementRules,
  saveMeasurementRules,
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

export type SaveOrderActionType = 'save_only' | 'save_direct_a5' | 'save_print' | 'save_sms' | 'save_pdf' | boolean;

interface NewOrderModalProps {
  existingCustomers: Customer[];
  existingOrders?: Order[];
  selectedCustomer?: Customer | null;
  repeatOrder?: Order | null;
  karigors?: Karigor[];
  shopLogoUrl?: string;
  settings?: AppSettings;
  initialDressType?: DressType;
  initialStyleDetails?: any;
  initialMakingRate?: number;
  initialCatalogTitle?: string;
  onClose: () => void;
  onSaveOrder: (newOrder: Order, updatedCustomer: Customer, actionOption?: SaveOrderActionType) => void;
}

export const NewOrderModal: React.FC<NewOrderModalProps> = ({
  existingCustomers,
  existingOrders = [],
  selectedCustomer,
  repeatOrder,
  karigors = [],
  shopLogoUrl,
  settings,
  initialDressType,
  initialStyleDetails,
  initialMakingRate,
  initialCatalogTitle,
  onClose,
  onSaveOrder,
}) => {
  // Option to hide/show Karigor distribution & wage section (User Request)
  const [hideKarigorSection, setHideKarigorSection] = useState<boolean>(() => {
    const saved = localStorage.getItem('iv_hide_karigor_section');
    return saved !== null ? saved === 'true' : true; // Default hidden to speed up order intake
  });

  const toggleKarigorSection = () => {
    setHideKarigorSection((prev) => {
      const next = !prev;
      localStorage.setItem('iv_hide_karigor_section', String(next));
      return next;
    });
  };

  // Customizable fit & collar calculation formula rules
  const [formulaRules, setFormulaRules] = useState<MeasurementFormulaRules>(() => loadMeasurementRules());
  const [showRuleCustomizer, setShowRuleCustomizer] = useState<boolean>(false);
  const [manualWageItemIds, setManualWageItemIds] = useState<Record<string, boolean>>({});
  const allDressOptions = useMemo(() => getAllDressItemsForWages(settings), [settings]);
  const extraCustomDesignOptions = useMemo(() => getExtraCustomDesignsForOrder(settings), [settings]);

  // Automatic sequential order number generation (101, 102, 103...)
  const nextAutoOrderNo = useMemo(() => {
    if (!existingOrders || existingOrders.length === 0) return 101;
    const maxToken = Math.max(...existingOrders.map((o) => parseOrderSerialNumber(o)), 100);
    return maxToken + 1;
  }, [existingOrders]);

  const [orderNoInput, setOrderNoInput] = useState<string>(() =>
    repeatOrder ? String(repeatOrder.tokenNo) : String(nextAutoOrderNo)
  );
  const [isOrderNoEdited, setIsOrderNoEdited] = useState<boolean>(Boolean(repeatOrder));
  const [keepOldOrderNo, setKeepOldOrderNo] = useState<boolean>(Boolean(repeatOrder));
  const [formError, setFormError] = useState<string | null>(null);
  const isSavingRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isOrderNoEdited && !keepOldOrderNo) {
      setOrderNoInput(String(nextAutoOrderNo));
    }
  }, [nextAutoOrderNo, isOrderNoEdited, keepOldOrderNo]);

  const parsedOrderNo = (() => {
    const bn = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    const normalized = orderNoInput.replace(/[০-৯]/g, (d) => String(bn.indexOf(d))).replace(/[^0-9]/g, '');
    const num = parseInt(normalized, 10);
    return Number.isFinite(num) && num > 0 ? num : nextAutoOrderNo;
  })();
  const orderNo = parsedOrderNo;

  // Customer info
  const initialCustomer = selectedCustomer || (repeatOrder ? existingCustomers.find((c) => c.id === repeatOrder.customerId) || null : null);
  const [isNewCustomer, setIsNewCustomer] = useState<boolean>(!initialCustomer && !repeatOrder);
  const [customerId, setCustomerId] = useState<string>(initialCustomer?.id || repeatOrder?.customerId || '');
  const [customerName, setCustomerName] = useState<string>(initialCustomer?.name || repeatOrder?.customerName || '');
  const [customerPhone, setCustomerPhone] = useState<string>(initialCustomer?.phone || repeatOrder?.customerPhone || '');
  const [customerAltPhone, setCustomerAltPhone] = useState<string>(initialCustomer?.altPhone || '');
  const [customerAddress, setCustomerAddress] = useState<string>(initialCustomer?.address || repeatOrder?.customerAddress || '');
  const [customerNotes, setCustomerNotes] = useState<string>(initialCustomer?.notes || '');
  const [suggestedCustomer, setSuggestedCustomer] = useState<Customer | null>(null);
  const [oldCustomerSearchQuery, setOldCustomerSearchQuery] = useState<string>('');
  const [selectedRefOrderId, setSelectedRefOrderId] = useState<string>(repeatOrder?.id || '');
  const [quickAddDressType, setQuickAddDressType] = useState<DressType>('fara_punjabi');

  // Dates helper: local YYYY-MM-DD, +7 days delivery date, skipping Friday -> Saturday
  const getLocalTodayStr = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const calculateDefaultDeliveryDate = (baseOrderDateStr: string): string => {
    const parts = (baseOrderDateStr || '').split('-').map((n) => parseInt(n, 10));
    let target: Date;
    if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
      target = new Date(parts[0], parts[1] - 1, parts[2] + 7);
    } else {
      const now = new Date();
      target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7);
    }
    // 5 = Friday -> shift to Saturday (+1 day)
    if (target.getDay() === 5) {
      target.setDate(target.getDate() + 1);
    }
    const y = target.getFullYear();
    const m = String(target.getMonth() + 1).padStart(2, '0');
    const d = String(target.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const isFridayDateStr = (dateStr: string): boolean => {
    const parts = (dateStr || '').split('-').map((n) => parseInt(n, 10));
    if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return false;
    return new Date(parts[0], parts[1] - 1, parts[2]).getDay() === 5;
  };

  const todayStr = getLocalTodayStr();
  const deliveryStr = calculateDefaultDeliveryDate(todayStr);

  const [orderDate, setOrderDate] = useState<string>(todayStr);
  const [deliveryDate, setDeliveryDate] = useState<string>(deliveryStr);
  const [isDeliveryDateEdited, setIsDeliveryDateEdited] = useState<boolean>(false);
  const [isUrgent, setIsUrgent] = useState<boolean>(false);
  const [orderNotes, setOrderNotes] = useState<string>('');

  // Default empty measurements on order creation (User Request: "অর্ডার গ্রহণের সময় মাপের ঘর গুলো খালি চাই")
  const initialPunjabi: PunjabiMeasurements = {
    length: '',
    chest: '',
    chestLoose: '',
    shoulder: '',
    sleeve: '',
    cuff: '',
    collar: '',
    collarLoose: '',
    flare: '',
  };

  const initialPajama: PajamaMeasurements = {
    length: '',
    waist: '',
    bottom: '',
    thigh: '',
    crotch: '',
    beltOrElastic: 'ইলাস্টিক',
  };

  // Filter active karigors (ledgers not closed)
  const activeKarigors = karigors.filter((k) => k.isActive !== false && k.status !== 'closed');
  const initialActiveKarigor = activeKarigors[0] || (karigors.length > 0 ? karigors[0] : null);

  const titles: Record<string, string> = {
    jubba: 'জুব্বা',
    arabian: 'এরাবিয়ান',
    fara_punjabi: 'ফারা পাঞ্জাবি',
    madani: 'মাদানী',
    pant_pajama: 'প্যান্ট কাটিং পায়জামা',
    selwar: 'সেলোয়ার',
    pant: 'প্যান্ট',
    shirt: 'শার্ট',
    koti: 'কটি',
    court: 'কোর্ট',
    kabli_set: 'কাবলি সেট',
    fotua: 'ফতুয়া',
    // Aliases
    punjabi: 'ফারা পাঞ্জাবি',
    jubba_arabian: 'এরাবিয়ান',
    pajama: 'প্যান্ট কাটিং পায়জামা',
    delwar: 'সেলোয়ার',
    kabli: 'কাবলি সেট',
    safari: 'কোর্ট'
  };

  // Helper to clone items from a previous order with fresh IDs and preserved measurements/styles
  const cloneItemsFromOrder = (refOrd: Order): DressItem[] => {
    const baseStamp = Date.now();
    return (refOrd.items || []).map((orig, index) => {
      const clonedStyles: DressStyleDetails = {
        collarStyle: orig.styleDetails?.collarStyle || '',
        pocketStyle: orig.styleDetails?.pocketStyle || '',
        sleeveStyle: orig.styleDetails?.sleeveStyle || '',
        zipperStyle: orig.styleDetails?.zipperStyle || '',
        buttonStyle: orig.styleDetails?.buttonStyle || '',
        fitStyle: orig.styleDetails?.fitStyle || '',
        extraDesigns: Array.isArray(orig.styleDetails?.extraDesigns)
          ? [...orig.styleDetails.extraDesigns]
          : [],
        stickerDesigns: Array.isArray(orig.styleDetails?.stickerDesigns)
          ? [...orig.styleDetails.stickerDesigns]
          : [],
        backPocket: Boolean(orig.styleDetails?.backPocket),
        backPocketCount: orig.styleDetails?.backPocket
          ? Math.min(2, Math.max(1, Number(orig.styleDetails?.backPocketCount) || 1))
          : undefined,
        specialNotes: orig.styleDetails?.specialNotes || '',
      };
      const autoWage = calculateKarigorWage(orig.dressType, clonedStyles, settings).totalWage;
      return {
        id: `ITEM-${baseStamp}-${index + 1}`,
        dressType: orig.dressType,
        title: getDressLabelWithCustom(orig.dressType, settings) || orig.title || titles[orig.dressType] || 'পোশাক',
        quantity: orig.quantity || 1,
        makingRate: 0,
        clothSource: orig.clothSource || 'customer',
        clothDetails: '',
        measurements: { ...(orig.measurements || {}) },
        styleDetails: clonedStyles,
        assignedKarigorId: initialActiveKarigor ? initialActiveKarigor.id : undefined,
        assignedKarigorName: initialActiveKarigor ? initialActiveKarigor.name : undefined,
        karigorWage: autoWage,
      };
    });
  };

  // Initial Dress item (User Request: "পোশাকের মজুরি স্বয়ংক্রিয় করবে না" — starts at 0/blank unless passed explicitly from catalog; if repeatOrder is provided, clone its items & lock measurements as "পূর্বের মাপ বহাল")
  const [items, setItems] = useState<DressItem[]>(() => {
    if (repeatOrder && repeatOrder.items && repeatOrder.items.length > 0) {
      return cloneItemsFromOrder(repeatOrder);
    }

    const startType = initialDressType || 'fara_punjabi';
    const isLower = startType === 'pant_pajama' || startType === 'selwar' || startType === 'delwar' || startType === 'pajama' || startType === 'pant';
    const defaultStyles: DressStyleDetails = initialStyleDetails || {
      collarStyle: '',
      pocketStyle: '',
      sleeveStyle: '',
      zipperStyle: '',
      buttonStyle: '',
      fitStyle: '',
      extraDesigns: [],
      stickerDesigns: [],
      backPocket: false,
      backPocketCount: undefined,
      specialNotes: ''
    };
    const finalRate = initialMakingRate !== undefined ? initialMakingRate : 0;
    const autoKarigorWage = calculateKarigorWage(startType, defaultStyles, settings).totalWage;

    return [
      {
        id: `ITEM-${Date.now()}-1`,
        dressType: startType,
        title: initialCatalogTitle || getDressLabelWithCustom(startType, settings) || titles[startType] || 'পোশাক',
        quantity: 1,
        makingRate: finalRate,
        clothSource: 'customer',
        clothDetails: '',
        measurements:
          startType === 'pant'
            ? { length: '', waist: '', hip: '', bottom: '', thigh: '', crotch: '', beltOrElastic: 'বেল্ট' }
            : isLower
            ? { length: '', waist: '', bottom: '', thigh: '', crotch: '', beltOrElastic: 'ইলাস্টিক' }
            : ({ ...initialPunjabi } as unknown as Record<string, string>),
        styleDetails: defaultStyles,
        assignedKarigorId: initialActiveKarigor ? initialActiveKarigor.id : undefined,
        assignedKarigorName: initialActiveKarigor ? initialActiveKarigor.name : undefined,
        karigorWage: autoKarigorWage
      }
    ];
  });

  // Per-item lock state for "পূর্বের মাপ বহাল" vs "এডিট"
  const [lockedItemIds, setLockedItemIds] = useState<Record<string, boolean>>(() => {
    if (repeatOrder && repeatOrder.items && repeatOrder.items.length > 0) {
      const map: Record<string, boolean> = {};
      items.forEach((it) => {
        map[it.id] = true;
      });
      return map;
    }
    return {};
  });

  // Active returning customer & their past orders
  const activeCustomer = useMemo(() => {
    return existingCustomers.find((c) => c.id === customerId) || selectedCustomer || null;
  }, [existingCustomers, customerId, selectedCustomer]);

  const customerPastOrders = useMemo(() => {
    if (!activeCustomer && !repeatOrder) return [];
    const targetId = activeCustomer?.id || repeatOrder?.customerId;
    const targetPhone = (activeCustomer?.phone || repeatOrder?.customerPhone || '').replace(/[^0-9]/g, '');
    const filtered = existingOrders.filter((ord) => {
      if (targetId && ord.customerId === targetId) return true;
      if (targetPhone && targetPhone.length >= 6) {
        const ordDigits = (ord.customerPhone || '').replace(/[^0-9]/g, '');
        return ordDigits === targetPhone;
      }
      return false;
    });
    return sortOrdersSerialLatestTop(filtered);
  }, [existingOrders, activeCustomer, repeatOrder]);

  const activeRefOrder = useMemo(() => {
    if (selectedRefOrderId) {
      const found = customerPastOrders.find((o) => o.id === selectedRefOrderId);
      if (found) return found;
    }
    if (repeatOrder) return repeatOrder;
    return customerPastOrders[0] || null;
  }, [customerPastOrders, selectedRefOrderId, repeatOrder]);

  // Fast returning-customer lookup by Order No, Name, or Phone
  const oldCustomerMatches = useMemo(() => {
    const q = oldCustomerSearchQuery.trim();
    if (!q) return [];
    const bn = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    const normalizedQ = q.replace(/[০-৯]/g, (d) => String(bn.indexOf(d))).toLowerCase();
    const numericQ = normalizedQ.replace(/[^0-9]/g, '');

    const results: Array<{ customer: Customer; order?: Order; matchLabel: string }> = [];
    const seenKeys = new Set<string>();

    // 1. Match by Order Number first
    if (numericQ) {
      sortOrdersSerialLatestTop(existingOrders).forEach((ord) => {
        const tokenStr = String(ord.tokenNo || '');
        if (tokenStr === numericQ || tokenStr.includes(numericQ)) {
          const cust = existingCustomers.find((c) => c.id === ord.customerId) || {
            id: ord.customerId,
            name: ord.customerName,
            phone: ord.customerPhone,
            address: ord.customerAddress,
            savedMeasurements: {},
            createdAt: ord.createdAt,
            updatedAt: ord.updatedAt,
          };
          const key = `ORD-${ord.id}`;
          if (!seenKeys.has(key)) {
            seenKeys.add(key);
            results.push({
              customer: cust,
              order: ord,
              matchLabel: `অর্ডার নং #${ord.tokenNo}`,
            });
          }
        }
      });
    }

    // 2. Match by customer name or phone
    existingCustomers.forEach((c) => {
      const cName = (c.name || '').toLowerCase();
      const cPhone = (c.phone || '').replace(/[^0-9]/g, '');
      const nameHit = cName.includes(normalizedQ);
      const phoneHit = numericQ.length >= 3 && cPhone.includes(numericQ);
      if (nameHit || phoneHit) {
        const latestOrd = sortOrdersSerialLatestTop(
          existingOrders.filter((o) => o.customerId === c.id)
        )[0];
        const key = latestOrd ? `ORD-${latestOrd.id}` : `CUST-${c.id}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          results.push({
            customer: c,
            order: latestOrd,
            matchLabel: latestOrd ? `সর্বশেষ অর্ডার #${latestOrd.tokenNo}` : 'সংরক্ষিত কাস্টমার',
          });
        }
      }
    });

    return results.slice(0, 6);
  }, [oldCustomerSearchQuery, existingOrders, existingCustomers]);

  // Billing (User Request: "অগ্রিম জমা ঘর ফকা থাকবে" ও "মোট বিল এডিট করার অপশন")
  const [advancePaidInput, setAdvancePaidInput] = useState<string>('');
  const advancePaid = advancePaidInput === '' ? 0 : Math.max(0, parseInt(advancePaidInput) || 0);
  const [customTotalBillInput, setCustomTotalBillInput] = useState<string>('');
  const [isTotalManuallyEdited, setIsTotalManuallyEdited] = useState<boolean>(false);

  // When customer selection changes
  const handleSelectCustomer = (id: string, refOrd?: Order) => {
    setCustomerId(id);
    setSuggestedCustomer(null);
    setOldCustomerSearchQuery('');
    if (id === 'NEW') {
      setIsNewCustomer(true);
      setCustomerName('');
      setCustomerPhone('');
      setCustomerAltPhone('');
      setCustomerAddress('');
      setCustomerNotes('');
      setSelectedRefOrderId('');
      setKeepOldOrderNo(false);
      setIsOrderNoEdited(false);
      setOrderNoInput(String(nextAutoOrderNo));
      setLockedItemIds({});
      return;
    }
    const found = existingCustomers.find((c) => c.id === id);
    if (found) {
      setIsNewCustomer(false);
      setCustomerName(found.name);
      setCustomerPhone(found.phone);
      setCustomerAltPhone(found.altPhone || '');
      setCustomerAddress(found.address || '');
      setCustomerNotes(found.notes || '');
      if (refOrd) {
        setSelectedRefOrderId(refOrd.id);
      } else {
        const latest = sortOrdersSerialLatestTop(
          existingOrders.filter((o) => o.customerId === found.id)
        )[0];
        setSelectedRefOrderId(latest?.id || '');
      }
    }
  };

  const handleToggleKeepOldOrderNo = (keep: boolean, targetNo?: number) => {
    if (keep && targetNo) {
      setKeepOldOrderNo(true);
      setIsOrderNoEdited(true);
      setOrderNoInput(String(targetNo));
    } else {
      setKeepOldOrderNo(false);
      setIsOrderNoEdited(false);
      setOrderNoInput(String(nextAutoOrderNo));
    }
  };

  const handleApplyKeepPrevMeasurements = () => {
    if (activeRefOrder && activeRefOrder.items && activeRefOrder.items.length > 0) {
      const cloned = cloneItemsFromOrder(activeRefOrder);
      setItems(cloned);
      const nextLocks: Record<string, boolean> = {};
      cloned.forEach((it) => {
        nextLocks[it.id] = true;
      });
      setLockedItemIds(nextLocks);
      return;
    }

    if (activeCustomer?.savedMeasurements) {
      const nextLocks: Record<string, boolean> = {};
      setItems((prev) =>
        prev.map((item) => {
          const isLower =
            item.dressType === 'pant_pajama' ||
            item.dressType === 'selwar' ||
            item.dressType === 'delwar' ||
            item.dressType === 'pajama' ||
            item.dressType === 'pant';
          if (item.dressType === 'pant' && activeCustomer.savedMeasurements?.pant) {
            nextLocks[item.id] = true;
            return {
              ...item,
              measurements: {
                ...item.measurements,
                ...(activeCustomer.savedMeasurements.pant as unknown as Record<string, string>),
              },
            };
          } else if (isLower && activeCustomer.savedMeasurements?.pajama) {
            nextLocks[item.id] = true;
            return {
              ...item,
              measurements: {
                ...item.measurements,
                ...(activeCustomer.savedMeasurements.pajama as unknown as Record<string, string>),
              },
            };
          } else if (!isLower && activeCustomer.savedMeasurements?.punjabi) {
            nextLocks[item.id] = true;
            return {
              ...item,
              measurements: {
                ...item.measurements,
                ...(activeCustomer.savedMeasurements.punjabi as unknown as Record<string, string>),
              },
            };
          }
          return item;
        })
      );
      setLockedItemIds((prev) => ({ ...prev, ...nextLocks }));
    }
  };

  const handleUnlockAllMeasurementsForEdit = () => {
    setLockedItemIds({});
  };

  const addItem = (type: DressType) => {
    let initialMeas: Record<string, string> = {};
    const isLower = type === 'pant_pajama' || type === 'selwar' || type === 'delwar' || type === 'pajama' || type === 'pant';

    if (
      type === 'fara_punjabi' || 
      type === 'punjabi' || 
      type === 'jubba' || 
      type === 'arabian' || 
      type === 'jubba_arabian' || 
      type === 'madani' || 
      type === 'fotua' || 
      type === 'kabli_set' || 
      type === 'kabli' || 
      type === 'koti' || 
      type === 'court' || 
      type === 'safari' ||
      type === 'shirt'
    ) {
      initialMeas = { 
        length: '', 
        chest: '', 
        chestLoose: '', 
        shoulder: '', 
        sleeve: '', 
        cuff: '', 
        collar: '', 
        collarLoose: '',
        flare: ''
      };
    } else if (type === 'pant_pajama' || type === 'selwar' || type === 'delwar' || type === 'pajama') {
      initialMeas = { length: '', waist: '', bottom: '', thigh: '', crotch: '', beltOrElastic: 'ইলাস্টিক' };
    } else if (type === 'pant') {
      initialMeas = { length: '', waist: '', hip: '', bottom: '', thigh: '', crotch: '', beltOrElastic: 'বেল্ট' };
    } else {
      initialMeas = { 
        length: '', 
        chest: '', 
        chestLoose: '', 
        shoulder: '', 
        sleeve: '', 
        cuff: '', 
        collar: '', 
        collarLoose: '',
        flare: ''
      };
    }

    const defaultStyles: DressStyleDetails = {
      collarStyle: '',
      pocketStyle: '',
      sleeveStyle: '',
      zipperStyle: '',
      buttonStyle: '',
      fitStyle: '',
      extraDesigns: [],
      stickerDesigns: [],
      backPocket: false,
      backPocketCount: undefined,
      specialNotes: ''
    };

    const autoKarigorWage = calculateKarigorWage(type, defaultStyles, settings).totalWage;

    setItems((prev) => [
      ...prev,
      {
        id: `ITEM-${Date.now()}-${prev.length + 1}`,
        dressType: type,
        title: getDressLabelWithCustom(type, settings) || titles[type] || 'পোশাক',
        quantity: 1,
        makingRate: 0,
        karigorWage: autoKarigorWage,
        clothSource: 'customer',
        measurements: initialMeas,
        styleDetails: defaultStyles
      }
    ]);
  };

  const clearItemMeasurements = (itemId: string) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const emptyMeas: Record<string, string> = {};
        Object.keys(item.measurements || {}).forEach((k) => {
          emptyMeas[k] = k === 'beltOrElastic' ? 'ইলাস্টিক' : '';
        });
        return { ...item, measurements: emptyMeas };
      })
    );
  };

  const loadCustomerSavedMeasurements = (itemId: string) => {
    const cust = existingCustomers.find((c) => c.id === customerId) || selectedCustomer;
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const isLower = item.dressType === 'pant_pajama' || item.dressType === 'selwar' || item.dressType === 'delwar' || item.dressType === 'pajama' || item.dressType === 'pant';

        // Prefer matching item from active reference order first, fallback to savedMeasurements
        const matchingOrderItem = activeRefOrder?.items?.find((refIt) => {
          const refIsLower = refIt.dressType === 'pant_pajama' || refIt.dressType === 'selwar' || refIt.dressType === 'delwar' || refIt.dressType === 'pajama' || refIt.dressType === 'pant';
          return refIsLower === isLower;
        });

        if (matchingOrderItem?.measurements) {
          const nextStyleDetails = matchingOrderItem.styleDetails
            ? {
                ...item.styleDetails,
                ...matchingOrderItem.styleDetails,
                extraDesigns: Array.isArray(matchingOrderItem.styleDetails.extraDesigns)
                  ? [...matchingOrderItem.styleDetails.extraDesigns]
                  : item.styleDetails.extraDesigns,
                stickerDesigns: Array.isArray(matchingOrderItem.styleDetails.stickerDesigns)
                  ? [...matchingOrderItem.styleDetails.stickerDesigns]
                  : item.styleDetails.stickerDesigns,
                backPocket: Boolean(matchingOrderItem.styleDetails.backPocket),
                backPocketCount: matchingOrderItem.styleDetails.backPocket
                  ? Math.min(2, Math.max(1, Number(matchingOrderItem.styleDetails.backPocketCount) || 1))
                  : undefined,
              }
            : item.styleDetails;
          const nextWage = manualWageItemIds[itemId]
            ? item.karigorWage
            : calculateKarigorWage(item.dressType, nextStyleDetails, settings).totalWage;
          return {
            ...item,
            measurements: {
              ...item.measurements,
              ...matchingOrderItem.measurements
            },
            styleDetails: nextStyleDetails,
            karigorWage: nextWage,
          };
        }

        if (item.dressType === 'pant' && cust?.savedMeasurements?.pant) {
          return {
            ...item,
            measurements: {
              ...item.measurements,
              ...(cust.savedMeasurements.pant as unknown as Record<string, string>)
            }
          };
        } else if (isLower && cust?.savedMeasurements?.pajama) {
          return {
            ...item,
            measurements: {
              ...item.measurements,
              ...(cust.savedMeasurements.pajama as unknown as Record<string, string>)
            }
          };
        } else if (!isLower && cust?.savedMeasurements?.punjabi) {
          return {
            ...item,
            measurements: {
              ...item.measurements,
              ...(cust.savedMeasurements.punjabi as unknown as Record<string, string>)
            }
          };
        }
        return item;
      })
    );
    setLockedItemIds((prev) => ({ ...prev, [itemId]: true }));
  };

  const unlockItemMeasurements = (itemId: string) => {
    setLockedItemIds((prev) => ({ ...prev, [itemId]: false }));
  };

  const removeItem = (id: string) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const updateItemDressType = (itemId: string, newType: DressType) => {
    const isLower = newType === 'pant_pajama' || newType === 'selwar' || newType === 'delwar' || newType === 'pajama' || newType === 'pant';
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const wasLower = item.dressType === 'pant_pajama' || item.dressType === 'selwar' || item.dressType === 'delwar' || item.dressType === 'pajama' || item.dressType === 'pant';
        const nextMeasurements =
          isLower === wasLower
            ? newType === 'pant'
              ? {
                  ...item.measurements,
                  hip: item.measurements.hip || '',
                  beltOrElastic: item.measurements.beltOrElastic || 'বেল্ট',
                }
              : item.measurements
            : isLower
            ? {
                length: item.measurements.length || '',
                waist: item.measurements.waist || '',
                ...(newType === 'pant' ? { hip: item.measurements.hip || '' } : {}),
                bottom: item.measurements.bottom || '',
                thigh: item.measurements.thigh || '',
                crotch: item.measurements.crotch || '',
                beltOrElastic: item.measurements.beltOrElastic || (newType === 'pant' ? 'বেল্ট' : 'ইলাস্টিক'),
              }
            : {
                ...initialPunjabi,
                length: item.measurements.length || '',
                waist: item.measurements.waist || '',
              };
        const newStyle = {
          ...item.styleDetails,
          collarStyle: !isLower ? (item.styleDetails.collarStyle || '') : '',
          pocketStyle: !isLower ? (item.styleDetails.pocketStyle || '') : '',
          sleeveStyle: !isLower ? (item.styleDetails.sleeveStyle || '') : '',
          zipperStyle: item.styleDetails.zipperStyle || '',
          buttonStyle: !isLower ? (item.styleDetails.buttonStyle || '') : '',
        };
        const nextWage = manualWageItemIds[itemId]
          ? item.karigorWage
          : calculateKarigorWage(newType, newStyle, settings).totalWage;
        return {
          ...item,
          dressType: newType,
          title: getDressLabelWithCustom(newType, settings) || titles[newType] || item.title,
          measurements: nextMeasurements,
          styleDetails: newStyle,
          karigorWage: nextWage,
        };
      })
    );
  };

  const isLowerDress = (dressType: string) =>
    dressType === 'pant_pajama' ||
    dressType === 'selwar' ||
    dressType === 'delwar' ||
    dressType === 'pajama' ||
    dressType === 'pant';

  const applyFormulaRulesToItems = (nextRules: MeasurementFormulaRules) => {
    setItems((prev) =>
      prev.map((item) => {
        if (isLowerDress(item.dressType) || lockedItemIds[item.id]) return item;
        const nextMeas = { ...item.measurements };
        const fitStyle = item.styleDetails?.fitStyle;
        if (isFitStyleKey(fitStyle)) {
          const derived = calculateChestDerivedMeasurements(nextMeas.chest, fitStyle, nextRules);
          if (derived) {
            nextMeas.chestLoose = derived.chestLoose;
            nextMeas.flare = derived.flare;
          }
        }
        const collarStyle = item.styleDetails?.collarStyle;
        if (hasSelectedCollarStyle(collarStyle)) {
          const cLoose = calculateCollarLoose(nextMeas.collar, collarStyle, nextRules);
          if (cLoose !== null) {
            nextMeas.collarLoose = cLoose;
          }
        }
        return { ...item, measurements: nextMeas };
      })
    );
  };

  const handleUpdateFitRule = (fitKey: FitStyleKey, field: 'chestAdd' | 'flareAdd', rawVal: string) => {
    const parsed = parseFloat(rawVal);
    const safeVal = Number.isFinite(parsed) ? parsed : 0;
    const nextRules: MeasurementFormulaRules = {
      ...formulaRules,
      fit: {
        ...formulaRules.fit,
        [fitKey]: {
          ...formulaRules.fit[fitKey],
          [field]: safeVal,
        },
      },
    };
    setFormulaRules(nextRules);
    saveMeasurementRules(nextRules);
    applyFormulaRulesToItems(nextRules);
  };

  const handleUpdateCollarRule = (collarKey: ConditionCollarKey, rawVal: string) => {
    const parsed = parseFloat(rawVal);
    const safeVal = Number.isFinite(parsed) ? parsed : 0;
    const nextRules: MeasurementFormulaRules = {
      ...formulaRules,
      collar: {
        ...formulaRules.collar,
        [collarKey]: safeVal,
      },
    };
    setFormulaRules(nextRules);
    saveMeasurementRules(nextRules);
    applyFormulaRulesToItems(nextRules);
  };

  const handleResetFormulaRules = () => {
    const resetRules: MeasurementFormulaRules = {
      fit: {
        'ফিটিং': { ...DEFAULT_MEASUREMENT_RULES.fit['ফিটিং'] },
        'মিডিয়াম': { ...DEFAULT_MEASUREMENT_RULES.fit['মিডিয়াম'] },
        'লুজ': { ...DEFAULT_MEASUREMENT_RULES.fit['লুজ'] },
      },
      collar: { ...DEFAULT_MEASUREMENT_RULES.collar },
    };
    setFormulaRules(resetRules);
    saveMeasurementRules(resetRules);
    applyFormulaRulesToItems(resetRules);
  };

  const updateItemMeasurement = (itemId: string, key: string, value: string) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const nextMeas: Record<string, string> = {
          ...item.measurements,
          [key]: value,
        };
        if (!isLowerDress(item.dressType)) {
          if (key === 'chest' && isFitStyleKey(item.styleDetails?.fitStyle)) {
            if (!value.trim()) {
              nextMeas.chestLoose = '';
              nextMeas.flare = '';
            } else {
              const derived = calculateChestDerivedMeasurements(value, item.styleDetails.fitStyle, formulaRules);
              if (derived) {
                nextMeas.chestLoose = derived.chestLoose;
                nextMeas.flare = derived.flare;
              }
            }
          }
          if (key === 'collar' && hasSelectedCollarStyle(item.styleDetails?.collarStyle)) {
            if (!value.trim()) {
              nextMeas.collarLoose = '';
            } else {
              const cLoose = calculateCollarLoose(value, item.styleDetails.collarStyle, formulaRules);
              if (cLoose !== null) {
                nextMeas.collarLoose = cLoose;
              }
            }
          }
        }
        return {
          ...item,
          measurements: nextMeas,
        };
      })
    );
  };

  const updateItemStyle = (itemId: string, key: string, value: string) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const newStyle = {
          ...item.styleDetails,
          [key]: value,
        };
        const nextMeas: Record<string, string> = { ...item.measurements };
        if (!isLowerDress(item.dressType) && !lockedItemIds[item.id]) {
          if (key === 'fitStyle' && isFitStyleKey(value)) {
            const derived = calculateChestDerivedMeasurements(nextMeas.chest, value, formulaRules);
            if (derived) {
              nextMeas.chestLoose = derived.chestLoose;
              nextMeas.flare = derived.flare;
            }
          }
          if (key === 'collarStyle' && hasSelectedCollarStyle(value)) {
            const cLoose = calculateCollarLoose(nextMeas.collar, value, formulaRules);
            if (cLoose !== null) {
              nextMeas.collarLoose = cLoose;
            }
          }
        }
        const nextWage = manualWageItemIds[itemId]
          ? item.karigorWage
          : calculateKarigorWage(item.dressType, newStyle, settings).totalWage;
        return {
          ...item,
          measurements: nextMeas,
          styleDetails: newStyle,
          karigorWage: nextWage,
        };
      })
    );
  };

  const [openStickerIds, setOpenStickerIds] = useState<Record<string, boolean>>({});

  const toggleStickerPanel = (itemId: string) => {
    setOpenStickerIds((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  };

  const toggleExtraDesign = (itemId: string, designLabel: string) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const current = Array.isArray(item.styleDetails.extraDesigns)
          ? item.styleDetails.extraDesigns
          : [];
        const exists = current.includes(designLabel);
        const nextExtra = exists
          ? current.filter((d) => d !== designLabel)
          : [...current, designLabel];
        const nextStyle = {
          ...item.styleDetails,
          extraDesigns: nextExtra
        };
        const nextWage = manualWageItemIds[itemId]
          ? item.karigorWage
          : calculateKarigorWage(item.dressType, nextStyle, settings).totalWage;
        return {
          ...item,
          styleDetails: nextStyle,
          karigorWage: nextWage,
        };
      })
    );
  };

  const toggleStickerDesign = (itemId: string, stickerLabel: string) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const current = Array.isArray(item.styleDetails.stickerDesigns)
          ? item.styleDetails.stickerDesigns
          : [];
        const exists = current.includes(stickerLabel);
        const nextStickers = exists
          ? current.filter((d) => d !== stickerLabel)
          : [...current, stickerLabel];
        const nextStyle = {
          ...item.styleDetails,
          stickerDesigns: nextStickers
        };
        const nextWage = manualWageItemIds[itemId]
          ? item.karigorWage
          : calculateKarigorWage(item.dressType, nextStyle, settings).totalWage;
        return {
          ...item,
          styleDetails: nextStyle,
          karigorWage: nextWage,
        };
      })
    );
  };

  const toggleBackPocket = (itemId: string, checked: boolean) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const nextStyle = {
          ...item.styleDetails,
          backPocket: checked,
          backPocketCount: checked
            ? Math.min(2, Math.max(1, Number(item.styleDetails.backPocketCount) || 1))
            : undefined,
        };
        const nextWage = manualWageItemIds[itemId]
          ? item.karigorWage
          : calculateKarigorWage(item.dressType, nextStyle, settings).totalWage;
        return {
          ...item,
          styleDetails: nextStyle,
          karigorWage: nextWage,
        };
      })
    );
  };

  const updateBackPocketCount = (itemId: string, rawCount: number) => {
    const clamped = Math.min(2, Math.max(1, Math.round(Number(rawCount) || 1)));
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const nextStyle = {
          ...item.styleDetails,
          backPocket: true,
          backPocketCount: clamped,
        };
        const nextWage = manualWageItemIds[itemId]
          ? item.karigorWage
          : calculateKarigorWage(item.dressType, nextStyle, settings).totalWage;
        return {
          ...item,
          styleDetails: nextStyle,
          karigorWage: nextWage,
        };
      })
    );
  };

  const updateItemKarigor = (itemId: string, karigorId: string) => {
    const kg = karigors.find((k) => k.id === karigorId);
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== itemId) return it;
        const autoWage = calculateKarigorWage(it.dressType, it.styleDetails, settings).totalWage;
        return {
          ...it,
          assignedKarigorId: karigorId || undefined,
          assignedKarigorName: kg?.name || undefined,
          karigorWage: it.karigorWage && it.karigorWage > 0 ? it.karigorWage : autoWage
        };
      })
    );
  };

  const updateItemKarigorWage = (itemId: string, wage: number) => {
    setManualWageItemIds((prev) => ({ ...prev, [itemId]: true }));
    setItems((prev) =>
      prev.map((it) => (it.id === itemId ? { ...it, karigorWage: Math.max(0, wage) } : it))
    );
  };

  const resetItemKarigorWageToAuto = (itemId: string) => {
    setManualWageItemIds((prev) => {
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== itemId) return it;
        return {
          ...it,
          karigorWage: calculateKarigorWage(it.dressType, it.styleDetails, settings).totalWage,
        };
      })
    );
  };

  // Keyboard navigation: Enter moves to next input (skipping বুকের লুজ, কলারের লুজ, ঘের), Ctrl+Enter saves order
  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement | HTMLSelectElement>) => {
    if (e.key === 'Enter') {
      if (e.ctrlKey || e.metaKey) {
        return; // Handled by form onSubmit
      }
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

  // Fast Phone lookup - shows suggestion without abruptly wiping or auto-overwriting current user input
  const handleCustomerPhoneChange = (val: string) => {
    setCustomerPhone(val);
    const rawDigits = val.replace(/[^0-9]/g, '');
    if (rawDigits.length >= 11) {
      const found = existingCustomers.find((c) => {
        const cDigits = c.phone.replace(/[^0-9]/g, '');
        return cDigits === rawDigits || cDigits.endsWith(rawDigits) || rawDigits.endsWith(cDigits);
      });
      if (found && found.id !== customerId) {
        setSuggestedCustomer(found);
      } else {
        setSuggestedCustomer(null);
      }
    } else {
      setSuggestedCustomer(null);
    }
  };

  // Mouse Stepper (+/- 0.5 inch)
  const stepMeasurement = (itemId: string, key: string, delta: number) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const currVal = parseFloat(item.measurements[key] || '0') || 0;
        const nextVal = Math.max(0, Math.round((currVal + delta) * 2) / 2);
        const nextValStr = nextVal.toString();
        const nextMeas: Record<string, string> = {
          ...item.measurements,
          [key]: nextValStr,
        };
        if (!isLowerDress(item.dressType)) {
          if (key === 'chest' && isFitStyleKey(item.styleDetails?.fitStyle)) {
            const derived = calculateChestDerivedMeasurements(nextValStr, item.styleDetails.fitStyle, formulaRules);
            if (derived) {
              nextMeas.chestLoose = derived.chestLoose;
              nextMeas.flare = derived.flare;
            }
          }
          if (key === 'collar' && hasSelectedCollarStyle(item.styleDetails?.collarStyle)) {
            const cLoose = calculateCollarLoose(nextValStr, item.styleDetails.collarStyle, formulaRules);
            if (cLoose !== null) {
              nextMeas.collarLoose = cLoose;
            }
          }
        }
        return {
          ...item,
          measurements: nextMeas,
        };
      })
    );
  };

  // Fast Punjabi Measurement Presets for Mouse Users
  const applyPunjabiPreset = (itemId: string, presetName: '38' | '40' | '42' | '44') => {
    const presets = {
      '38': { length: '40', chest: '38', chestLoose: '4', shoulder: '17.5', sleeve: '22', cuff: '9.5', collar: '15', collarLoose: '0.5', flare: '26' },
      '40': { length: '41', chest: '40', chestLoose: '4', shoulder: '18', sleeve: '23', cuff: '10', collar: '15.5', collarLoose: '0.5', flare: '27' },
      '42': { length: '42', chest: '42', chestLoose: '4.5', shoulder: '18.5', sleeve: '24', cuff: '10.5', collar: '16', collarLoose: '0.5', flare: '28' },
      '44': { length: '43', chest: '44', chestLoose: '5', shoulder: '19', sleeve: '25', cuff: '11', collar: '16.5', collarLoose: '0.5', flare: '29' }
    };
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const nextMeas: Record<string, string> = { ...item.measurements, ...presets[presetName] };
        if (isFitStyleKey(item.styleDetails?.fitStyle)) {
          const derived = calculateChestDerivedMeasurements(nextMeas.chest, item.styleDetails.fitStyle, formulaRules);
          if (derived) {
            nextMeas.chestLoose = derived.chestLoose;
            nextMeas.flare = derived.flare;
          }
        }
        if (hasSelectedCollarStyle(item.styleDetails?.collarStyle)) {
          const cLoose = calculateCollarLoose(nextMeas.collar, item.styleDetails.collarStyle, formulaRules);
          if (cLoose !== null) {
            nextMeas.collarLoose = cLoose;
          }
        }
        return { ...item, measurements: nextMeas };
      })
    );
  };

  // Fast Pajama / Selwar Measurement Presets for Mouse Users
  const applyLowerPreset = (itemId: string, presetName: '38' | '40' | '42') => {
    const presets = {
      '38': { length: '38', waist: '34', bottom: '15', thigh: '26', crotch: '15', beltOrElastic: 'ইলাস্টিক' },
      '40': { length: '40', waist: '36', bottom: '16', thigh: '28', crotch: '15.5', beltOrElastic: 'ইলাস্টিক' },
      '42': { length: '42', waist: '38', bottom: '17', thigh: '30', crotch: '16', beltOrElastic: 'ইলাস্টিক' }
    };
    setItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? { ...item, measurements: { ...item.measurements, ...presets[presetName] } }
          : item
      )
    );
  };

  const itemsCalculatedTotal = items.reduce((sum, item) => sum + (Number(item.makingRate) || 0) * (Number(item.quantity) || 1), 0);
  const totalBill = isTotalManuallyEdited
    ? customTotalBillInput === ''
      ? 0
      : Math.max(0, parseInt(customTotalBillInput, 10) || 0)
    : itemsCalculatedTotal;
  const displayedTotalBillInput = isTotalManuallyEdited
    ? customTotalBillInput
    : itemsCalculatedTotal === 0
    ? ''
    : String(itemsCalculatedTotal);
  const totalKarigorWages = items.reduce((sum, item) => sum + (Number(item.karigorWage) || 0) * (Number(item.quantity) || 1), 0);
  const due = Math.max(0, totalBill - advancePaid);

  // Delivery date garment count & >15 pieces overload check
  const deliveryDateStats = useMemo(() => {
    const targetDate = (deliveryDate || '').trim();
    const currentPiecesCount = items.reduce((sum, it) => sum + (Number(it.quantity) || 1), 0);
    if (!targetDate) {
      return {
        existingOrdersCount: 0,
        existingPiecesCount: 0,
        currentPiecesCount,
        totalWithCurrent: currentPiecesCount,
        isOverLimit: currentPiecesCount > 15,
      };
    }
    let existingOrdersCount = 0;
    let existingPiecesCount = 0;
    for (const ord of existingOrders || []) {
      if (!ord || ord.orderStatus === 'cancelled') continue;
      if ((ord.deliveryDate || '').trim() === targetDate) {
        existingOrdersCount += 1;
        const pieces = (ord.items || []).reduce((sum, it) => sum + (Number(it.quantity) || 1), 0);
        existingPiecesCount += pieces;
      }
    }
    const totalWithCurrent = existingPiecesCount + currentPiecesCount;
    return {
      existingOrdersCount,
      existingPiecesCount,
      currentPiecesCount,
      totalWithCurrent,
      isOverLimit: totalWithCurrent > 15 || existingPiecesCount > 15,
    };
  }, [existingOrders, deliveryDate, items]);

  // Professional Auto-Save Draft System
  const DRAFT_KEY = 'iv_tailor_new_order_draft_v1';
  const [hasSavedDraft, setHasSavedDraft] = useState<boolean>(false);
  const [draftCustomerName, setDraftCustomerName] = useState<string>('');
  const [isAutoSavedFeedback, setIsAutoSavedFeedback] = useState<boolean>(false);

  // Check draft on mount
  useEffect(() => {
    if (!selectedCustomer && !repeatOrder) {
      try {
        const saved = localStorage.getItem(DRAFT_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed.customerName || parsed.customerPhone || (parsed.items && parsed.items.length > 0)) {
            setHasSavedDraft(true);
            setDraftCustomerName(parsed.customerName || 'নামবিহীন');
          }
        }
      } catch {
        // ignore
      }
    }
  }, [selectedCustomer, repeatOrder]);

  // Restore draft handler
  const handleRestoreDraft = () => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) {
        const d = JSON.parse(saved);
        if (d.customerName) setCustomerName(d.customerName);
        if (d.customerPhone) setCustomerPhone(d.customerPhone);
        if (d.customerAltPhone) setCustomerAltPhone(d.customerAltPhone);
        if (d.customerAddress) setCustomerAddress(d.customerAddress);
        if (d.customerNotes) setCustomerNotes(d.customerNotes);
        if (d.orderDate) setOrderDate(d.orderDate);
        if (d.deliveryDate) {
          setDeliveryDate(d.deliveryDate);
          setIsDeliveryDateEdited(true);
        }
        if (d.isUrgent !== undefined) setIsUrgent(d.isUrgent);
        if (d.orderNotes) setOrderNotes(d.orderNotes);
        if (d.advancePaidInput) setAdvancePaidInput(d.advancePaidInput);
        if (d.isTotalManuallyEdited) {
          setIsTotalManuallyEdited(true);
          setCustomTotalBillInput(d.customTotalBillInput || '');
        }
        if (d.items && d.items.length > 0) setItems(d.items);
      }
    } catch {
      // ignore
    }
    setHasSavedDraft(false);
  };

  const handleClearDraft = () => {
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      // ignore
    }
    setHasSavedDraft(false);
  };

  // Auto-save draft timer
  useEffect(() => {
    if (selectedCustomer || repeatOrder) return;
    const timer = setTimeout(() => {
      if (customerName.trim() || customerPhone.trim() || items.length > 0) {
        try {
          const draft = {
            customerName,
            customerPhone,
            customerAltPhone,
            customerAddress,
            customerNotes,
            orderDate,
            deliveryDate,
            isUrgent,
            orderNotes,
            advancePaidInput,
            customTotalBillInput,
            isTotalManuallyEdited,
            items,
            savedAt: new Date().toISOString()
          };
          localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
          setIsAutoSavedFeedback(true);
          setTimeout(() => setIsAutoSavedFeedback(false), 2000);
        } catch {
          // ignore
        }
      }
    }, 1200);
    return () => clearTimeout(timer);
  }, [customerName, customerPhone, customerAltPhone, customerAddress, customerNotes, orderDate, deliveryDate, isUrgent, orderNotes, advancePaidInput, customTotalBillInput, isTotalManuallyEdited, items, selectedCustomer]);

  const handleExecuteSave = (actionOption: SaveOrderActionType = 'save_only') => {
    if (isSavingRef.current) return;

    if (!customerName.trim()) {
      setFormError('অনুগ্রহ করে কাস্টমারের নাম লিখুন।');
      const el = document.getElementById('new-order-customer-name');
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el?.focus();
      return;
    }
    if (!customerPhone.trim()) {
      setFormError('অনুগ্রহ করে মোবাইল নম্বর লিখুন।');
      const el = document.getElementById('new-order-customer-phone');
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el?.focus();
      return;
    }

    isSavingRef.current = true;
    setTimeout(() => {
      isSavingRef.current = false;
    }, 1500);

    setFormError(null);

    // Clear auto-saved draft
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      // ignore
    }

    const uniqueSuffix = Math.random().toString(36).slice(2, 6);
    const assignedCustId =
      customerId && customerId !== 'NEW'
        ? customerId
        : `CUST-${Date.now()}-${uniqueSuffix}`;

    const punjabiItem = items.find(
      (i) =>
        i.dressType === 'fara_punjabi' ||
        i.dressType === 'punjabi' ||
        i.dressType === 'jubba' ||
        i.dressType === 'arabian' ||
        i.dressType === 'madani' ||
        i.dressType === 'kabli_set' ||
        i.dressType === 'fotua'
    );
    const pajamaItem = items.find(
      (i) =>
        i.dressType === 'pant_pajama' ||
        i.dressType === 'pajama' ||
        i.dressType === 'selwar' ||
        i.dressType === 'delwar'
    );
    const pantItem = items.find((i) => i.dressType === 'pant');

    const existingCustRecord = existingCustomers.find((c) => c.id === assignedCustId) || selectedCustomer;

    const updatedCustomer: Customer = {
      id: assignedCustId,
      name: customerName.trim(),
      phone: customerPhone.trim(),
      altPhone: customerAltPhone.trim() || undefined,
      address: customerAddress.trim() || undefined,
      savedMeasurements: {
        punjabi: punjabiItem ? (punjabiItem.measurements as unknown as PunjabiMeasurements) : existingCustRecord?.savedMeasurements?.punjabi,
        pajama: pajamaItem ? (pajamaItem.measurements as unknown as PajamaMeasurements) : existingCustRecord?.savedMeasurements?.pajama,
        shirt: existingCustRecord?.savedMeasurements?.shirt,
        pant: pantItem ? (pantItem.measurements as unknown as PantMeasurements) : existingCustRecord?.savedMeasurements?.pant,
      },
      notes: customerNotes.trim() || undefined,
      createdAt: existingCustRecord?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const newOrder: Order = {
      id: `IVT-${Date.now()}-${uniqueSuffix}`,
      tokenNo: parsedOrderNo,
      customerId: assignedCustId,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerAddress: customerAddress.trim() || undefined,
      orderDate,
      deliveryDate,
      items,
      totalAmount: totalBill,
      advancePaid,
      dueAmount: due,
      paymentStatus: due === 0 ? 'paid' : advancePaid > 0 ? 'partial' : 'due',
      orderStatus: 'received',
      isUrgent,
      notes: orderNotes.trim() || undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    onSaveOrder(newOrder, updatedCustomer, actionOption);
  };

  // Keyboard shortcut: Ctrl + S or Ctrl + Enter to quick save
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 's' || e.key === 'Enter')) {
        e.preventDefault();
        e.stopPropagation();
        handleExecuteSave('save_only');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleExecuteSave('save_only');
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-5xl rounded-2xl bg-white border border-slate-200 shadow-2xl text-slate-900 flex flex-col max-h-[96vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-gradient-to-r from-blue-50/70 to-emerald-50/70 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full overflow-hidden border border-blue-200 p-0.5 bg-white shrink-0 shadow-xs">
              <img
                src={shopLogoUrl || '/logo.png'}
                alt="Shop Logo"
                className="w-full h-full object-contain rounded-full"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/logo.png';
                }}
              />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 font-['Hind_Siliguri',sans-serif]">
                {repeatOrder
                  ? `পুনরায় অর্ডার (পুরাতন মাপ ও অর্ডার নং) - ${customerName || repeatOrder.customerName}`
                  : activeCustomer
                  ? `পোশাক ও নতুন অর্ডার - ${activeCustomer.name}`
                  : 'নতুন কাস্টমার ও পোশাক অর্ডার ফরম'}
              </h2>
              <p className="text-xs text-slate-600">আই.ভি টেইলার্স • লেটেস্ট পাঞ্জাবী স্পেশালিস্ট (রংপুর)</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Auto-Draft & Keyboard status indicator */}
            <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold shadow-2xs">
              <span className={`w-2 h-2 rounded-full ${isAutoSavedFeedback ? 'bg-emerald-600 animate-ping' : 'bg-emerald-500'}`}></span>
              <span>{isAutoSavedFeedback ? 'ড্রাফট সেভ হয়েছে ✓' : 'অটো-সেভ সচল'}</span>
              <kbd className="ml-1 px-1.5 py-0.2 bg-white text-emerald-900 border border-emerald-300 rounded font-mono text-[10px] shadow-2xs">
                Ctrl+S
              </kbd>
            </div>

            {/* Auto-Generated or Preserved Order Number Badge */}
            <div className={`flex items-center gap-1.5 sm:gap-2 bg-white/95 border-2 px-2.5 py-1 rounded-xl shadow-2xs ${
              keepOldOrderNo ? 'border-indigo-500' : 'border-blue-500/80'
            }`}>
              <span className="text-xs font-black text-blue-900 whitespace-nowrap">অর্ডার নং:</span>
              <span className="text-base sm:text-lg font-black font-mono text-blue-700">#</span>
              <input
                type="text"
                inputMode="numeric"
                value={orderNoInput}
                onChange={(e) => {
                  setIsOrderNoEdited(true);
                  setOrderNoInput(e.target.value);
                }}
                onBlur={() => {
                  if (!orderNoInput.trim()) {
                    setIsOrderNoEdited(false);
                    setKeepOldOrderNo(false);
                    setOrderNoInput(String(nextAutoOrderNo));
                  }
                }}
                className="w-16 sm:w-20 px-1 py-0.5 text-base sm:text-lg font-black text-blue-700 bg-blue-50/50 border border-blue-300 rounded-lg text-center font-mono focus:border-blue-600 focus:outline-none"
                title="ক্রমিক অর্ডার নম্বর (পুরাতন অর্ডার নম্বর ঠিক রাখতে বা এডিট করতে পারেন)"
              />
              {keepOldOrderNo ? (
                <span className="hidden sm:inline-block text-[10px] text-indigo-900 bg-indigo-100 border border-indigo-300 px-1.5 py-0.5 rounded font-bold">
                  পূর্বের নং বহাল
                </span>
              ) : (
                <span className="hidden sm:inline-block text-[10px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded font-bold">
                  স্বয়ংক্রিয়
                </span>
              )}
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Saved Draft Restore Banner */}
        {hasSavedDraft && (
          <div className="bg-amber-50 border-b border-amber-300 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs text-amber-950 shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-base">💾</span>
              <span>
                পূর্বে সংরক্ষিত অসম্পূর্ণ ড্রাফট পাওয়া গেছে: <strong>{draftCustomerName}</strong>। আপনি কি পূর্বের ড্রাফট লোড করতে চান?
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRestoreDraft}
                className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold text-xs shadow-2xs cursor-pointer active:scale-95"
              >
                ড্রাফট ফিরিয়ে আনুন
              </button>
              <button
                type="button"
                onClick={handleClearDraft}
                className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg font-medium text-xs cursor-pointer"
              >
                নতুন অর্ডার শুরু করুন
              </button>
            </div>
          </div>
        )}

        {/* Scrollable Form Content */}
        <form 
          onSubmit={handleSubmit} 
          noValidate
          onKeyDown={(e) => {
            // Allow Ctrl+Enter / Cmd+Enter to save; prevent plain Enter from accidentally submitting
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              handleExecuteSave('save_only');
              return;
            }
            if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'TEXTAREA') {
              e.preventDefault();
            }
          }}
          className="overflow-y-auto p-4 sm:p-6 space-y-5"
        >
          {/* Quick Dual-Input Guide Banner (Keyboard & Mouse Optimization) */}
          <div className="bg-gradient-to-r from-blue-50 via-indigo-50/40 to-emerald-50 border border-blue-200/90 rounded-xl p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 text-xs shadow-2xs">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-blue-700 text-white font-bold text-[10px] shrink-0">
                ⚡ দ্রুত এন্ট্রি মোড
              </span>
              <span className="text-slate-700 font-medium">
                <strong>কীবোর্ডে:</strong> মান লিখে <kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-[11px] font-mono font-bold shadow-2xs">Enter</kbd> চাপলে পরের ঘরে যাবে। <kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-[11px] font-mono font-bold shadow-2xs">Ctrl + Enter</kbd> চাপলে সরাসরি অর্ডার সেভ হবে।
              </span>
            </div>
            <div className="text-emerald-800 font-semibold flex items-center gap-1.5 shrink-0">
              <span>🖱️ <strong>মাউসে:</strong> রেডি সাইজ বাটনে ১ ক্লিকেই মাপ বসে যাবে।</span>
            </div>
          </div>

          {/* Section 1: Customer Details */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
              <h3 className="text-sm font-bold text-blue-800 flex items-center gap-1.5">
                <User className="w-4 h-4 text-blue-600" /> কাস্টমারের তথ্য (Customer Details)
              </h3>

              {existingCustomers.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {/* Search returning customer by Old Order No, Phone, or Name */}
                  <div className="relative">
                    <div className="flex items-center bg-white border border-indigo-300 rounded-lg px-2 py-1 shadow-2xs focus-within:border-indigo-600 focus-within:ring-1 focus-within:ring-indigo-300">
                      <Search className="w-3.5 h-3.5 text-indigo-600 mr-1.5 shrink-0" />
                      <input
                        type="text"
                        id="input-old-customer-lookup"
                        value={oldCustomerSearchQuery}
                        onChange={(e) => setOldCustomerSearchQuery(e.target.value)}
                        placeholder="পুরাতন অর্ডার নং / মোবাইল..."
                        className="w-40 sm:w-48 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none bg-transparent"
                      />
                      {oldCustomerSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setOldCustomerSearchQuery('')}
                          className="text-slate-400 hover:text-slate-700 cursor-pointer ml-1"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    {oldCustomerMatches.length > 0 && (
                      <div className="absolute right-0 top-full mt-1 w-72 sm:w-80 bg-white border border-indigo-200 rounded-xl shadow-xl z-40 p-1.5 space-y-1 max-h-60 overflow-y-auto">
                        <div className="px-2 py-1 text-[10px] font-bold text-indigo-700 bg-indigo-50 rounded-md">
                          পুরাতন কাস্টমার / অর্ডার নির্বাচন করুন:
                        </div>
                        {oldCustomerMatches.map((m, idx) => (
                          <button
                            key={`${m.customer.id}-${m.order?.id || idx}`}
                            type="button"
                            onClick={() => handleSelectCustomer(m.customer.id, m.order)}
                            className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-indigo-50 border border-transparent hover:border-indigo-200 flex items-center justify-between gap-2 text-xs transition cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 truncate">{m.customer.name}</p>
                              <p className="text-[11px] font-mono text-slate-500">{m.customer.phone}</p>
                            </div>
                            <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-mono font-bold text-[10px] shrink-0">
                              {m.matchLabel}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-slate-500 font-medium">পুরাতন কাস্টমার:</span>
                    <select
                      id="select-existing-customer"
                      value={isNewCustomer ? 'NEW' : customerId}
                      onChange={(e) => handleSelectCustomer(e.target.value)}
                      className="bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-xs text-slate-800 focus:outline-none focus:border-blue-500 shadow-2xs"
                    >
                      <option value="NEW">+ নতুন কাস্টমার এন্ট্রি</option>
                      {existingCustomers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.phone})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* Returning Customer Quick Controls: Keep Old Order No, পূর্বের মাপ বহাল, Edit, Add New Dress */}
            {!isNewCustomer && (activeCustomer || repeatOrder) && (
              <div className="bg-gradient-to-r from-indigo-50 via-blue-50/70 to-emerald-50/70 border border-indigo-200 rounded-xl p-3 space-y-2.5 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded-md bg-indigo-600 text-white font-bold text-[11px]">
                      পুরাতন কাস্টমার মোড
                    </span>
                    <span className="font-bold text-slate-900">
                      {customerName || activeCustomer?.name}
                    </span>
                    {customerPastOrders.length > 0 && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-slate-600">পূর্বের অর্ডার:</span>
                        <select
                          value={activeRefOrder?.id || ''}
                          onChange={(e) => {
                            const nextOrd = customerPastOrders.find((o) => o.id === e.target.value);
                            setSelectedRefOrderId(e.target.value);
                            if (nextOrd && keepOldOrderNo) {
                              setIsOrderNoEdited(true);
                              setOrderNoInput(String(nextOrd.tokenNo));
                            }
                          }}
                          className="bg-white border border-indigo-300 rounded-lg px-2 py-0.5 text-[11px] font-bold text-indigo-900 focus:outline-none cursor-pointer"
                        >
                          {customerPastOrders.map((o) => (
                            <option key={o.id} value={o.id}>
                              অর্ডার #{o.tokenNo} ({o.items?.map((i) => i.title).join(', ') || 'পোশাক'} — {formatDisplayDate(o.orderDate)})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Order Number Option: Keep Old Order No vs New Order No */}
                  {activeRefOrder && (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <button
                        type="button"
                        id="btn-keep-old-order-no"
                        onClick={() => handleToggleKeepOldOrderNo(true, activeRefOrder.tokenNo)}
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold border transition cursor-pointer ${
                          keepOldOrderNo
                            ? 'bg-indigo-600 text-white border-indigo-700 shadow-xs'
                            : 'bg-white hover:bg-indigo-50 text-indigo-800 border-indigo-300'
                        }`}
                        title="এই কাস্টমারের পূর্বের অর্ডার নাম্বার ঠিক রেখে নতুন অর্ডার নিন"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>পূর্বের অর্ডার নং ঠিক রাখুন (#{activeRefOrder.tokenNo})</span>
                      </button>

                      <button
                        type="button"
                        id="btn-use-new-order-no"
                        onClick={() => handleToggleKeepOldOrderNo(false)}
                        className={`px-2.5 py-1 rounded-lg font-bold border transition cursor-pointer ${
                          !keepOldOrderNo
                            ? 'bg-blue-600 text-white border-blue-700 shadow-xs'
                            : 'bg-white hover:bg-blue-50 text-blue-800 border-blue-300'
                        }`}
                        title="নতুন সিরিয়াল অর্ডার নাম্বার ব্যবহার করুন"
                      >
                        নতুন অর্ডার নং (#{nextAutoOrderNo})
                      </button>
                    </div>
                  )}
                </div>

                {/* Actions: পূর্বের মাপ বহাল, এডিট অপশন, এবং নতুন পোশাক এড */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-indigo-200/70">
                  <div className="flex flex-wrap items-center gap-2">
                    {(activeRefOrder || activeCustomer?.savedMeasurements?.punjabi || activeCustomer?.savedMeasurements?.pajama) && (
                      <>
                        <button
                          type="button"
                          id="btn-keep-prev-measurements"
                          onClick={handleApplyKeepPrevMeasurements}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer shadow-2xs ${
                            Object.values(lockedItemIds).some(Boolean)
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-300'
                          }`}
                          title="পূর্বের মাপে নতুন পোশাক তৈরি করতে পূর্বের মাপ বহাল রাখুন"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>পূর্বের মাপ বহাল</span>
                        </button>

                        <button
                          type="button"
                          id="btn-edit-prev-measurements"
                          onClick={handleUnlockAllMeasurementsForEdit}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer shadow-2xs ${
                            !Object.values(lockedItemIds).some(Boolean)
                              ? 'bg-amber-500 text-white border-amber-600'
                              : 'bg-white hover:bg-amber-50 text-amber-800 border-amber-300'
                          }`}
                          title="পূর্বের মাপে কোনো পরিবর্তন করতে চাইলে এডিট অপশন চালু করুন"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>মাপ এডিট করুন</span>
                        </button>
                      </>
                    )}
                  </div>

                  {/* Quick Add New Dress right in Returning Customer Bar */}
                  <div className="flex items-center gap-1.5">
                    <select
                      value={quickAddDressType}
                      onChange={(e) => setQuickAddDressType(e.target.value as DressType)}
                      className="bg-white border border-blue-300 rounded-lg px-2 py-1 text-xs font-bold text-slate-800 focus:outline-none cursor-pointer"
                    >
                      <option value="jubba">জুব্বা</option>
                      <option value="arabian">এরাবিয়ান</option>
                      <option value="fara_punjabi">ফারা পাঞ্জাবি</option>
                      <option value="madani">মাদানী</option>
                      <option value="pant_pajama">প্যান্ট কাটিং পায়জামা</option>
                      <option value="selwar">সেলোয়ার</option>
                      <option value="pant">প্যান্ট</option>
                      <option value="shirt">শার্ট</option>
                      <option value="koti">কটি</option>
                      <option value="court">কোর্ট</option>
                      <option value="kabli_set">কাবলি সেট</option>
                      <option value="fotua">ফতুয়া</option>
                    </select>
                    <button
                      type="button"
                      id="btn-old-customer-add-dress"
                      onClick={() => addItem(quickAddDressType)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-2xs transition cursor-pointer"
                      title="নতুন কোনো পোশাক এই অর্ডারে যোগ করুন"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>নতুন পোশাক এড করুন</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-slate-700 font-semibold mb-1">
                  কাস্টমারের নাম <span className="text-rose-500">*</span>
                </label>
                <input
                  id="new-order-customer-name"
                  type="text"
                  required
                  autoCapitalize="words"
                  placeholder="যেমন: মো: আরিফুল ইসলাম"
                  value={customerName}
                  onChange={(e) => {
                    applyTitleCaseOnInput(e.target, setCustomerName);
                    if (formError) setFormError(null);
                  }}
                  onKeyDown={handleInputKeyDown}
                  className={`w-full bg-white border rounded-lg px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 shadow-2xs ${
                    formError && !customerName.trim() ? 'border-rose-500 ring-2 ring-rose-200' : 'border-slate-300'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs text-slate-700 font-semibold mb-1">
                  মোবাইল নম্বর <span className="text-rose-500">*</span>
                </label>
                <input
                  id="new-order-customer-phone"
                  type="tel"
                  required
                  placeholder="01716-XXXXXX"
                  value={customerPhone}
                  onChange={(e) => {
                    handleCustomerPhoneChange(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  onKeyDown={handleInputKeyDown}
                  className={`w-full bg-white border rounded-lg px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 shadow-2xs ${
                    formError && !customerPhone.trim() ? 'border-rose-500 ring-2 ring-rose-200' : 'border-slate-300'
                  }`}
                />
                {suggestedCustomer && (
                  <div className="mt-1.5 p-2 bg-blue-50 border border-blue-200 rounded-lg flex items-center justify-between text-[11px] animate-fadeIn">
                    <span className="text-blue-900 font-medium">
                      বিদ্যমান কাস্টমার: <b>{suggestedCustomer.name}</b>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleSelectCustomer(suggestedCustomer.id)}
                        className="px-2 py-0.5 bg-blue-600 hover:bg-blue-700 text-white rounded font-bold transition cursor-pointer"
                      >
                        তথ্য লোড করুন
                      </button>
                      <button
                        type="button"
                        onClick={() => setSuggestedCustomer(null)}
                        className="px-1.5 py-0.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded transition cursor-pointer"
                      >
                        বাদ
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs text-slate-700 font-medium mb-1">ঠিকানা / এলাকা</label>
                <input
                  type="text"
                  placeholder="সুলতান মোড় / রংপুর"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  onKeyDown={handleInputKeyDown}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 shadow-2xs"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Order Dates & Urgency */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-slate-600 mb-1 flex items-center gap-1 font-medium">
                  <Calendar className="w-3.5 h-3.5 text-slate-500" /> অর্ডার তারিখ
                </label>
                <input
                  type="date"
                  value={orderDate}
                  onChange={(e) => {
                    const nextOrdDate = e.target.value;
                    setOrderDate(nextOrdDate);
                    if (!isDeliveryDateEdited && nextOrdDate) {
                      setDeliveryDate(calculateDefaultDeliveryDate(nextOrdDate));
                    }
                  }}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm text-slate-800 focus:border-blue-500 shadow-2xs"
                />
              </div>

              <div>
                <label className="block text-xs text-blue-800 mb-1 flex items-center gap-1 font-bold">
                  <Clock className="w-3.5 h-3.5 text-blue-600" /> ডেলিভারি তারিখ <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={deliveryDate}
                  onChange={(e) => {
                    setIsDeliveryDateEdited(true);
                    setDeliveryDate(e.target.value);
                  }}
                  className={`w-full bg-white border rounded-lg px-3 py-1.5 text-sm font-semibold focus:border-blue-500 shadow-2xs ${
                    deliveryDateStats.isOverLimit
                      ? 'border-rose-400 text-rose-900 bg-rose-50/40'
                      : 'border-blue-300 text-blue-900'
                  }`}
                />
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold border ${
                      deliveryDateStats.isOverLimit
                        ? 'bg-rose-100 text-rose-800 border-rose-300'
                        : deliveryDateStats.existingPiecesCount > 0
                        ? 'bg-blue-100/80 text-blue-900 border-blue-200'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    }`}
                  >
                    <span>পূর্বে ডেলিভারি নির্ধারিত: {deliveryDateStats.existingPiecesCount} টি পোশাক</span>
                  </span>
                  {isFridayDateStr(deliveryDate) && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                      শুক্রবার
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center">
                <label className="flex items-center gap-2 cursor-pointer mt-2 sm:mt-0 p-2 rounded-lg bg-rose-50/70 border border-rose-200 hover:border-rose-300 select-none transition">
                  <input
                    type="checkbox"
                    checked={isUrgent}
                    onChange={(e) => setIsUrgent(e.target.checked)}
                    className="w-4 h-4 rounded text-rose-600 focus:ring-rose-500 border-rose-300"
                  />
                  <span className="text-xs font-bold text-rose-700">অতীব জরুরি অর্ডার (Urgent)</span>
                </label>
              </div>
            </div>

            {deliveryDateStats.isOverLimit && (
              <div
                id="delivery-date-overload-warning"
                className="p-2.5 rounded-xl bg-amber-50 border-2 border-amber-400 text-amber-950 text-xs font-bold flex items-center gap-2 shadow-2xs"
              >
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>
                  সতর্কতা: এই তারিখে আগে থেকে {deliveryDateStats.existingPiecesCount}টি পোশাকের ডেলিভারি রয়েছে (বর্তমান অর্ডারসহ মোট {deliveryDateStats.totalWithCurrent}টি পোশাক, যা ১৫টির বেশি)! প্রয়োজনে পরবর্তী ডেলিভারি তারিখ নির্বাচন করুন।
                </span>
              </div>
            )}
          </div>

          {/* Section 3: Dress Items List & Specialist Selection */}
          <div className="space-y-4">
            <div className="flex items-center justify-end border-b border-slate-200 pb-2">
              <div className="flex flex-wrap items-center gap-2">
                {/* Karigor & Wage Hide/Show Toggle (User Request) */}
                <button
                  type="button"
                  onClick={toggleKarigorSection}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition border cursor-pointer shadow-2xs ${
                    hideKarigorSection
                      ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
                      : 'bg-blue-50 hover:bg-blue-100 text-blue-900 border-blue-300'
                  }`}
                  title="অর্ডার নেওয়ার সময় বাঁচাতে কারিগর বন্টন ও মজুরি অপশনটি হাইড/শো করুন"
                >
                  {hideKarigorSection ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5 text-amber-600" />
                      <span>কারিগর বণ্টন ও মজুরি: হাইড (দেখাতে ক্লিক)</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5 text-blue-600" />
                      <span>কারিগর বণ্টন ও মজুরি: দৃশ্যমান (হাইড করতে ক্লিক)</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Render Each Item */}
            {items.map((item, idx) => {
              // Conditional logic: If Selwar, Pajama, or Pant => ONLY Zipper option is active! Others are hidden!
              const isLowerGarment = item.dressType === 'pant_pajama' || item.dressType === 'selwar' || item.dressType === 'delwar' || item.dressType === 'pajama' || item.dressType === 'pant';

              return (
                <div
                  key={item.id}
                  className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 space-y-4 relative"
                >
                  {/* Top Bar for item */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-600 text-white font-bold text-xs shadow-2xs">
                        {idx + 1}
                      </span>

                      {/* Dress Type Dropdown - Canonical + Custom Garments */}
                      <select
                        value={item.dressType}
                        onChange={(e) => updateItemDressType(item.id, e.target.value as DressType)}
                        className="bg-slate-50 border border-slate-300 text-blue-900 font-bold rounded-lg px-2.5 py-1 text-sm focus:border-blue-500 shadow-2xs"
                      >
                        {allDressOptions.map((opt) => (
                          <option key={opt.type} value={opt.type}>
                            {opt.label}
                          </option>
                        ))}
                        {/* Backward-compatibility entries */}
                        <option value="punjabi" className="hidden">পাঞ্জাবি</option>
                        <option value="jubba_arabian" className="hidden">জব্বা এরাবিয়ান</option>
                        <option value="delwar" className="hidden">সেলোয়ার</option>
                        <option value="pajama" className="hidden">পাজামা</option>
                        <option value="kabli" className="hidden">কাবলি</option>
                        <option value="safari" className="hidden">কোট</option>
                      </select>

                      {/* Single-select Fit Options: ফিটিং - মিডিয়াম - লুজ */}
                      <div className="flex flex-wrap items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1" role="radiogroup" aria-label="ফিটিং ধরন">
                        {FIT_STYLE_OPTIONS.map((fitOpt) => {
                          const isSelected = item.styleDetails.fitStyle === fitOpt;
                          return (
                            <button
                              key={fitOpt}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              onClick={() => updateItemStyle(item.id, 'fitStyle', isSelected ? '' : fitOpt)}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold border transition cursor-pointer select-none ${
                                isSelected
                                  ? 'bg-emerald-50 border-emerald-500 text-emerald-900 shadow-2xs'
                                  : 'bg-white border-slate-300 text-slate-700 hover:border-blue-400'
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

                      {item.clothDetails && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 truncate max-w-[200px]" title={item.clothDetails}>
                          🧵 কাপড়: {item.clothDetails} {item.sampleTagNo ? `[#${item.sampleTagNo}]` : ''}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1.5">
                        <label className="text-xs text-slate-600 font-medium">পরিমাণ:</label>
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => {
                            const val = Math.max(1, parseInt(e.target.value) || 1);
                            setItems((prev) => prev.map((it) => (it.id === item.id ? { ...it, quantity: val } : it)));
                          }}
                          onKeyDown={handleInputKeyDown}
                          className="w-14 bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs text-center text-slate-900 font-bold shadow-2xs"
                        />
                      </div>

                      <div className="flex flex-col items-end gap-0.5">
                        <div className="flex items-center gap-1.5">
                          <label className="text-xs text-slate-600 font-medium">পোশাকের মজুরি (৳):</label>
                          <input
                            type="number"
                            min="0"
                            placeholder="মজুরি লিখুন"
                            value={item.makingRate === 0 ? '' : item.makingRate}
                            onChange={(e) => {
                              const val = e.target.value === '' ? 0 : Math.max(0, parseInt(e.target.value) || 0);
                              setItems((prev) => prev.map((it) => (it.id === item.id ? { ...it, makingRate: val } : it)));
                            }}
                            onKeyDown={handleInputKeyDown}
                            className="w-24 bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs text-right text-emerald-700 font-bold shadow-2xs placeholder:text-slate-400 placeholder:font-normal"
                          />
                        </div>
                      </div>

                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          className="p-1 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer transition"
                          title="এই পোশাকটি বাদ দিন"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Dedicated Karigor & Wage Assignment Block (User Request: Can be hidden) */}
                  {!hideKarigorSection && (
                    <div className="bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-blue-50/40 border border-blue-200/90 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs shadow-2xs">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-blue-100 text-blue-700 border border-blue-200">
                          <Scissors className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                            কারিগর বন্টন ও কাজের মজুরি নির্ধারণ
                            <span className="text-[10px] font-semibold text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded">প্রডাকশন ও হিসাব</span>
                          </span>
                          <span className="text-[11px] text-slate-500">
                            কোন কারিগরকে কাজটি দিচ্ছেন এবং তার মজুরি কত হবে
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-1.5">
                          <label className="text-xs font-semibold text-slate-700">কারিগর:</label>
                          <select
                            value={item.assignedKarigorId || ''}
                            onChange={(e) => updateItemKarigor(item.id, e.target.value)}
                            onKeyDown={handleInputKeyDown}
                            className="bg-white border border-blue-300 rounded-lg px-2.5 py-1.5 text-xs text-blue-950 font-bold shadow-2xs focus:border-blue-500"
                          >
                            <option value="">-- কারিগর নির্বাচন করুন --</option>
                            {karigors.map((kg) => {
                              const isClosed = kg.isActive === false || kg.status === 'closed';
                              return (
                                <option
                                  key={kg.id}
                                  value={kg.id}
                                  disabled={isClosed && item.assignedKarigorId !== kg.id}
                                >
                                  {kg.name} ({kg.role} - বেসিক ৳{kg.ratePerPiece}) {isClosed ? '— [🔒 খাতা বন্ধ / প্রাক্তন]' : ''}
                                </option>
                              );
                            })}
                          </select>
                        </div>

                        {(() => {
                          const karigorCalc = calculateKarigorWage(item.dressType, item.styleDetails, settings);
                          const isManualWage = Boolean(manualWageItemIds[item.id]);
                          return (
                            <>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <label className="text-xs font-semibold text-slate-700">কারিগর মজুরি (৳):</label>
                                <input
                                  type="number"
                                  min="0"
                                  value={item.karigorWage !== undefined ? item.karigorWage : karigorCalc.totalWage}
                                  onChange={(e) => updateItemKarigorWage(item.id, e.target.value === '' ? 0 : parseInt(e.target.value) || 0)}
                                  onKeyDown={handleInputKeyDown}
                                  placeholder="মজুরি লিখুন"
                                  className="w-24 bg-white border border-blue-300 rounded-lg px-2.5 py-1.5 text-xs text-right font-mono font-bold text-blue-900 shadow-2xs focus:border-blue-500 placeholder:text-slate-400 placeholder:font-sans placeholder:font-normal"
                                />
                                <span className="text-[11px] text-slate-500 font-medium">/ পিস</span>
                                <span
                                  className="px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-indigo-800 text-[10.5px] font-bold font-mono"
                                  title="কন্ডিশন অনুযায়ী স্বয়ংক্রিয় হিসাব"
                                >
                                  অটো: {karigorCalc.formulaText} ৳
                                </span>
                                {isManualWage && (
                                  <button
                                    type="button"
                                    onClick={() => resetItemKarigorWageToAuto(item.id)}
                                    className="px-2 py-0.5 rounded bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-900 text-[10.5px] font-bold cursor-pointer transition"
                                  >
                                    অটো হিসাব
                                  </button>
                                )}
                              </div>

                              {(item.karigorWage ?? karigorCalc.totalWage) > 0 && item.quantity > 1 && (
                                <span className="px-2 py-1 bg-blue-100/80 text-blue-800 rounded font-semibold text-[11px]">
                                  মোট কারিগর পাওনা: ৳{toBanglaNum((item.karigorWage ?? karigorCalc.totalWage) * item.quantity)}
                                </span>
                              )}
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  )}

                  {/* Measurements Box */}
                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2.5">
                    {(() => {
                      const upperFields = [
                        { key: 'length', label: 'লম্বা', ph: 'যেমন: 41' },
                        { key: 'chest', label: 'বুক', ph: 'যেমন: 38' },
                        { key: 'chestLoose', label: 'বুকের লুজ', ph: 'যেমন: 4' },
                        { key: 'shoulder', label: 'পুট', ph: 'যেমন: 17.5' },
                        { key: 'sleeve', label: 'হাতা', ph: 'যেমন: 23' },
                        { key: 'cuff', label: 'মুহুরী', ph: 'যেমন: 9.5' },
                        { key: 'collar', label: 'কলার', ph: 'যেমন: 15.5' },
                        { key: 'collarLoose', label: 'কলারের লুজ', ph: 'যেমন: 0.5' },
                        { key: 'flare', label: 'ঘের', ph: 'যেমন: 27' },
                      ];

                      const isPantGarment = item.dressType === 'pant';
                      const lowerFields = [
                        { key: 'length', label: 'লম্বা', ph: 'যেমন: 39' },
                        { key: 'waist', label: 'কোমর', ph: 'যেমন: 34' },
                        ...(isPantGarment ? [{ key: 'hip', label: 'হিপ', ph: 'যেমন: 38' }] : []),
                        { key: 'bottom', label: 'মুহুরী', ph: 'যেমন: 15' },
                        { key: 'thigh', label: 'রান', ph: 'যেমন: 26' },
                        { key: 'crotch', label: 'হাই', ph: 'যেমন: 15' },
                      ];

                      const relevantFields = isLowerGarment ? lowerFields : upperFields;
                      const isValEntered = (v: string | undefined | null) => typeof v === 'string' && v.trim().length > 0;
                      const filledCount = relevantFields.filter((f) => isValEntered(item.measurements[f.key])).length;
                      const totalCount = relevantFields.length;

                      const activeCust = existingCustomers.find((c) => c.id === customerId) || selectedCustomer;
                      const isMeasurementLocked = Boolean(lockedItemIds[item.id]);
                      const hasMatchingOrderMeas = Boolean(
                        activeRefOrder?.items?.some((refIt) => {
                          const refIsLower =
                            refIt.dressType === 'pant_pajama' ||
                            refIt.dressType === 'selwar' ||
                            refIt.dressType === 'delwar' ||
                            refIt.dressType === 'pajama' ||
                            refIt.dressType === 'pant';
                          return (
                            refIsLower === isLowerGarment &&
                            refIt.measurements &&
                            Object.values(refIt.measurements).some(isValEntered)
                          );
                        })
                      );
                      const hasSaved =
                        hasMatchingOrderMeas ||
                        (isPantGarment
                          ? !!(
                              (activeCust?.savedMeasurements?.pant && Object.values(activeCust.savedMeasurements.pant).some(isValEntered)) ||
                              (activeCust?.savedMeasurements?.pajama && Object.values(activeCust.savedMeasurements.pajama).some(isValEntered))
                            )
                          : isLowerGarment
                          ? !!(activeCust?.savedMeasurements?.pajama && Object.values(activeCust.savedMeasurements.pajama).some(isValEntered))
                          : !!(activeCust?.savedMeasurements?.punjabi && Object.values(activeCust.savedMeasurements.punjabi).some(isValEntered)));

                      return (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[11px] font-bold text-blue-900 flex items-center gap-1">
                                <Tag className="w-3.5 h-3.5 text-blue-600" />
                                <span>
                                  {isPantGarment
                                    ? 'প্যান্ট মাপ (ইঞ্চি)'
                                    : isLowerGarment
                                    ? 'পায়জামা / ট্রাউজার / সেলোয়ার মাপ (ইঞ্চি)'
                                    : `${item.title || 'পাঞ্জাবি/জুব্বা'} (ঢাকের মাপ - ইঞ্চি)`}
                                </span>
                              </span>
                              {!isLowerGarment && (
                                <span className="text-[10px] bg-amber-100 text-amber-900 border border-amber-300 font-bold px-1.5 py-0.5 rounded shadow-2xs">
                                  ঢাকের মাপ
                                </span>
                              )}

                              {/* Color Status Indicator */}
                              <div className="flex items-center gap-2 text-[10px] bg-white px-2 py-0.5 rounded-md border border-slate-200 shadow-2xs">
                                <span className="flex items-center gap-1 text-slate-600 font-medium">
                                  <span className="w-2.5 h-2.5 rounded-xs bg-white border border-slate-300 inline-block shadow-2xs"></span>
                                  <span>সাদা = খালি ঘর</span>
                                </span>
                                <span className="flex items-center gap-1 text-emerald-800 font-bold">
                                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 border border-emerald-600 inline-block shadow-2xs"></span>
                                  <span>সবুজ = মাপ ইনপুট সম্পন্ন</span>
                                </span>
                              </div>

                              {/* Filled Count Pill */}
                              <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold border flex items-center gap-1 transition-colors ${
                                filledCount > 0
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                  : 'bg-slate-100 text-slate-600 border-slate-300'
                              }`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${filledCount > 0 ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}></span>
                                <span>পরিমাপ: {filledCount}/{totalCount} টি</span>
                              </span>
                            </div>

                            {/* Actions: পূর্বের মাপ বহাল / এডিট & 1-Click Size Presets */}
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                              {isMeasurementLocked ? (
                                <>
                                  <span className="px-2.5 py-0.5 rounded bg-emerald-600 text-white font-bold border border-emerald-700 shadow-2xs flex items-center gap-1">
                                    <Lock className="w-3 h-3" />
                                    <span>পূর্বের মাপ বহাল</span>
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => unlockItemMeasurements(item.id)}
                                    className="px-2.5 py-0.5 rounded bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold border border-amber-300 shadow-2xs transition cursor-pointer flex items-center gap-1"
                                    title="মাপ পরিবর্তন করতে চাইলে এডিট করুন"
                                  >
                                    <Edit3 className="w-3 h-3 text-amber-700" />
                                    <span>এডিট</span>
                                  </button>
                                </>
                              ) : (
                                <>
                                  {filledCount > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => clearItemMeasurements(item.id)}
                                      className="px-2 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold border border-rose-200 shadow-2xs transition cursor-pointer flex items-center gap-1"
                                      title="এই পোশাকের সমস্ত মাপ খালি করুন"
                                    >
                                      <RotateCcw className="w-3 h-3 text-rose-600" />
                                      <span>সব খালি করুন</span>
                                    </button>
                                  )}

                                  {hasSaved && (
                                    <button
                                      type="button"
                                      onClick={() => loadCustomerSavedMeasurements(item.id)}
                                      className="px-2 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-bold border border-emerald-300 shadow-2xs transition cursor-pointer flex items-center gap-1"
                                      title="কাস্টমারের পূর্বে সংরক্ষিত মাপ বহাল রাখুন"
                                    >
                                      <Lock className="w-3 h-3 text-emerald-700" />
                                      <span>পূর্বের মাপ বহাল</span>
                                    </button>
                                  )}

                                  <span className="text-slate-500 font-medium ml-1">১-ক্লিক সাইজ:</span>
                                  {isLowerGarment ? (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => applyLowerPreset(item.id, '38')}
                                        className="px-2 py-0.5 rounded bg-white hover:bg-blue-50 text-blue-700 font-bold border border-blue-200 shadow-2xs transition cursor-pointer"
                                      >
                                        ৩৮"
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => applyLowerPreset(item.id, '40')}
                                        className="px-2 py-0.5 rounded bg-white hover:bg-blue-50 text-blue-700 font-bold border border-blue-200 shadow-2xs transition cursor-pointer"
                                      >
                                        ৪০"
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => applyLowerPreset(item.id, '42')}
                                        className="px-2 py-0.5 rounded bg-white hover:bg-blue-50 text-blue-700 font-bold border border-blue-200 shadow-2xs transition cursor-pointer"
                                      >
                                        ৪২"
                                      </button>
                                    </>
                                  ) : (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => applyPunjabiPreset(item.id, '38')}
                                        className="px-2 py-0.5 rounded bg-white hover:bg-blue-50 text-blue-700 font-bold border border-blue-200 shadow-2xs transition cursor-pointer"
                                      >
                                        ৩৮"
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => applyPunjabiPreset(item.id, '40')}
                                        className="px-2 py-0.5 rounded bg-white hover:bg-blue-50 text-blue-700 font-bold border border-blue-200 shadow-2xs transition cursor-pointer"
                                      >
                                        ৪০"
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => applyPunjabiPreset(item.id, '42')}
                                        className="px-2 py-0.5 rounded bg-white hover:bg-blue-50 text-blue-700 font-bold border border-blue-200 shadow-2xs transition cursor-pointer"
                                      >
                                        ৪২"
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => applyPunjabiPreset(item.id, '44')}
                                        className="px-2 py-0.5 rounded bg-white hover:bg-blue-50 text-blue-700 font-bold border border-blue-200 shadow-2xs transition cursor-pointer"
                                      >
                                        ৪৪"
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setShowRuleCustomizer((prev) => !prev)}
                                        className={`ml-1 px-2 py-0.5 rounded font-bold border shadow-2xs transition cursor-pointer flex items-center gap-1 ${
                                          showRuleCustomizer
                                            ? 'bg-indigo-600 text-white border-indigo-700'
                                            : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border-indigo-200'
                                        }`}
                                        title="অটো ক্যালকুলেশন সূত্র কাস্টমাইজ করুন"
                                      >
                                        <SlidersHorizontal className="w-3 h-3" />
                                        <span>সূত্র কাস্টমাইজ</span>
                                      </button>
                                    </>
                                  )}
                                </>
                              )}
                            </div>
                          </div>

                          {/* Collapsible Auto-Calculation Formula Customizer Panel */}
                          {!isLowerGarment && showRuleCustomizer && (
                            <div className="bg-indigo-50/70 border border-indigo-200 rounded-xl p-3 space-y-2.5 text-xs">
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-200 pb-1.5">
                                <div className="font-bold text-indigo-950 flex items-center gap-1.5">
                                  <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600" />
                                  <span>অটো মাপ ক্যালকুলেশন সূত্র কাস্টমাইজ (ইঞ্চি)</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={handleResetFormulaRules}
                                  className="px-2 py-0.5 rounded bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 font-bold text-[11px] flex items-center gap-1 cursor-pointer transition"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                  <span>ডিফল্ট রিসেট</span>
                                </button>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {/* Fit Style Rules */}
                                <div className="bg-white rounded-lg border border-indigo-100 p-2.5 space-y-2">
                                  <div className="text-[11px] font-bold text-slate-700">
                                    ফিটিং কন্ডিশন (বুকের লুজ = বুক + মান; ঘের = (বুকের লুজ/৪ + মান) × ২):
                                  </div>
                                  <div className="space-y-1.5">
                                    {(['ফিটিং', 'মিডিয়াম', 'লুজ'] as FitStyleKey[]).map((fk) => (
                                      <div key={fk} className="grid grid-cols-12 items-center gap-2">
                                        <span className="col-span-4 font-bold text-slate-800 text-[11px]">{fk}</span>
                                        <label className="col-span-4 flex items-center gap-1 text-[11px] text-slate-600">
                                          <span>বুক+</span>
                                          <input
                                            type="number"
                                            step="0.25"
                                            data-skip-enter="true"
                                            value={formulaRules.fit[fk].chestAdd}
                                            onChange={(e) => handleUpdateFitRule(fk, 'chestAdd', e.target.value)}
                                            onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }}
                                            className="w-16 bg-slate-50 border border-slate-300 rounded px-1.5 py-0.5 text-center font-mono font-bold text-slate-900"
                                          />
                                        </label>
                                        <label className="col-span-4 flex items-center gap-1 text-[11px] text-slate-600">
                                          <span>ঘের+</span>
                                          <input
                                            type="number"
                                            step="0.25"
                                            data-skip-enter="true"
                                            value={formulaRules.fit[fk].flareAdd}
                                            onChange={(e) => handleUpdateFitRule(fk, 'flareAdd', e.target.value)}
                                            onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }}
                                            className="w-16 bg-slate-50 border border-slate-300 rounded px-1.5 py-0.5 text-center font-mono font-bold text-slate-900"
                                          />
                                        </label>
                                      </div>
                                    ))}
                                  </div>
                                </div>

                                {/* Collar Style Rules */}
                                <div className="bg-white rounded-lg border border-indigo-100 p-2.5 space-y-2">
                                  <div className="text-[11px] font-bold text-slate-700">
                                    কলার কন্ডিশন (কলারের লুজ = কলার + মান):
                                  </div>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {(['শেরওয়ানি কলার', '১-১/৪ ইঞ্চি কলার', '১-১/২ ইঞ্চি কলার'] as ConditionCollarKey[]).map((ck) => (
                                      <div key={ck} className="flex items-center justify-between gap-2 bg-slate-50 px-2 py-1 rounded border border-slate-200">
                                        <span className="font-bold text-slate-800 text-[11px] truncate">{ck}</span>
                                        <div className="flex items-center gap-1">
                                          <span className="text-[11px] text-slate-500">+</span>
                                          <input
                                            type="number"
                                            step="0.25"
                                            data-skip-enter="true"
                                            value={formulaRules.collar[ck]}
                                            onChange={(e) => handleUpdateCollarRule(ck, e.target.value)}
                                            onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }}
                                            className="w-14 bg-white border border-slate-300 rounded px-1 py-0.5 text-center font-mono font-bold text-slate-900"
                                          />
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Dynamic Inputs Grid */}
                          {isLowerGarment ? (
                            <div className={`grid gap-2 ${isPantGarment ? 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-7' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'}`}>
                              {lowerFields.map((f) => {
                                const val = item.measurements[f.key] || '';
                                const isEntered = isValEntered(val);
                                return (
                                  <div
                                    key={f.key}
                                    className={`p-2 rounded-xl border transition-all duration-200 ${
                                      isEntered
                                        ? 'bg-emerald-50 border-2 border-emerald-500 shadow-xs ring-1 ring-emerald-400/40'
                                        : 'bg-white border border-slate-300 hover:border-slate-400 shadow-2xs'
                                    }`}
                                  >
                                    <label className={`block text-[11px] font-bold mb-1 transition-colors flex items-center justify-between ${
                                      isEntered ? 'text-emerald-900' : 'text-slate-700'
                                    }`}>
                                      <span>{f.label}</span>
                                      {isEntered ? (
                                        <span className="text-[10px] text-emerald-700 font-black">✓ মাপ</span>
                                      ) : (
                                        <span className="text-[9px] text-slate-400 font-normal">খালি</span>
                                      )}
                                    </label>
                                    <input
                                      type="text"
                                      placeholder={f.ph}
                                      value={val}
                                      readOnly={isMeasurementLocked}
                                      onChange={(e) => {
                                        if (!isMeasurementLocked) updateItemMeasurement(item.id, f.key, e.target.value);
                                      }}
                                      onKeyDown={handleInputKeyDown}
                                      className={`w-full rounded-lg px-2 py-1.5 text-xs text-center font-mono transition-all duration-200 ${
                                        isMeasurementLocked
                                          ? 'bg-emerald-100/70 border border-emerald-400 text-emerald-950 font-black cursor-not-allowed select-none'
                                          : isEntered
                                          ? 'bg-emerald-100 border-2 border-emerald-600 text-emerald-950 font-black shadow-xs focus:bg-emerald-200/70 focus:border-emerald-700 focus:outline-none'
                                          : 'bg-white border border-slate-300 text-slate-900 font-bold shadow-2xs focus:border-blue-500 focus:bg-blue-50/20 focus:outline-none placeholder:text-slate-300'
                                      }`}
                                    />
                                    {!isMeasurementLocked && (
                                      <div className="flex items-center justify-end gap-1 mt-1.5">
                                        <button
                                          type="button"
                                          onClick={() => stepMeasurement(item.id, f.key, -0.5)}
                                          className={`px-1.5 py-0.5 text-[10px] rounded border shadow-2xs cursor-pointer transition ${
                                            isEntered
                                              ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border-emerald-300 font-bold'
                                              : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
                                          }`}
                                        >
                                          -0.5
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => stepMeasurement(item.id, f.key, +0.5)}
                                          className={`px-1.5 py-0.5 text-[10px] rounded border shadow-2xs cursor-pointer transition ${
                                            isEntered
                                              ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border-emerald-300 font-bold'
                                              : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
                                          }`}
                                        >
                                          +0.5
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}

                              {/* Belt or Elastic Type */}
                              <div className="p-2 rounded-xl border bg-emerald-50 border-2 border-emerald-500 shadow-xs ring-1 ring-emerald-400/40 transition-all duration-200">
                                <label className="block text-[11px] font-bold text-emerald-900 mb-1 flex items-center justify-between">
                                  <span>কোমরের ধরন</span>
                                  <span className="text-[10px] text-emerald-700 font-black">✓</span>
                                </label>
                                <select
                                  value={item.measurements.beltOrElastic || 'ইলাস্টিক'}
                                  disabled={isMeasurementLocked}
                                  onChange={(e) => updateItemMeasurement(item.id, 'beltOrElastic', e.target.value)}
                                  onKeyDown={handleInputKeyDown}
                                  className={`w-full bg-emerald-100 border-2 border-emerald-600 rounded-lg px-2 py-1.5 text-xs text-emerald-950 font-black shadow-xs focus:border-emerald-700 focus:outline-none ${
                                    isMeasurementLocked ? 'cursor-not-allowed opacity-85' : 'cursor-pointer'
                                  }`}
                                >
                                  <option value="ইলাস্টিক">ইলাস্টিক</option>
                                  <option value="ফিতা">ফিতা</option>
                                  <option value="বেল্ট">বেল্ট</option>
                                </select>
                              </div>
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-2">
                              {upperFields.map((f) => {
                                const val = item.measurements[f.key] || '';
                                const isEntered = isValEntered(val);
                                const isAutoSkipEnter =
                                  f.key === 'chestLoose' || f.key === 'collarLoose' || f.key === 'flare';
                                const isAutoCalculatedActive =
                                  ((f.key === 'chestLoose' || f.key === 'flare') && isFitStyleKey(item.styleDetails?.fitStyle)) ||
                                  (f.key === 'collarLoose' && hasSelectedCollarStyle(item.styleDetails?.collarStyle));
                                return (
                                  <div
                                    key={f.key}
                                    className={`p-2 rounded-xl border transition-all duration-200 ${
                                      isEntered
                                        ? 'bg-emerald-50 border-2 border-emerald-500 shadow-xs ring-1 ring-emerald-400/40'
                                        : 'bg-white border border-slate-300 hover:border-slate-400 shadow-2xs'
                                    }`}
                                  >
                                    <label className={`block text-[11px] font-bold mb-1 transition-colors flex items-center justify-between gap-1 ${
                                      isEntered ? 'text-emerald-900' : 'text-slate-700'
                                    }`}>
                                      <span className="truncate">{f.label}</span>
                                      <span className="flex items-center gap-0.5 shrink-0">
                                        {isAutoCalculatedActive && (
                                          <span className="text-[9px] bg-indigo-100 text-indigo-800 px-1 rounded font-bold" title="শর্ত অনুযায়ী অটো হিসাব (এডিটযোগ্য)">
                                            অটো
                                          </span>
                                        )}
                                        {isEntered ? (
                                          <span className="text-[10px] text-emerald-700 font-black">✓</span>
                                        ) : (
                                          <span className="text-[9px] text-slate-400 font-normal">খালি</span>
                                        )}
                                      </span>
                                    </label>
                                    <input
                                      type="text"
                                      placeholder={f.ph}
                                      value={val}
                                      readOnly={isMeasurementLocked}
                                      data-skip-enter={isAutoSkipEnter ? 'true' : undefined}
                                      onChange={(e) => {
                                        if (!isMeasurementLocked) updateItemMeasurement(item.id, f.key, e.target.value);
                                      }}
                                      onKeyDown={handleInputKeyDown}
                                      className={`w-full rounded-lg px-1.5 py-1.5 text-xs text-center font-mono transition-all duration-200 ${
                                        isMeasurementLocked
                                          ? 'bg-emerald-100/70 border border-emerald-400 text-emerald-950 font-black cursor-not-allowed select-none'
                                          : isEntered
                                          ? 'bg-emerald-100 border-2 border-emerald-600 text-emerald-950 font-black shadow-xs focus:bg-emerald-200/70 focus:border-emerald-700 focus:outline-none'
                                          : 'bg-white border border-slate-300 text-slate-900 font-bold shadow-2xs focus:border-blue-500 focus:bg-blue-50/20 focus:outline-none placeholder:text-slate-300'
                                      }`}
                                    />
                                    {!isMeasurementLocked && (
                                      <div className="flex items-center justify-end gap-1 mt-1.5">
                                        <button
                                          type="button"
                                          onClick={() => stepMeasurement(item.id, f.key, -0.5)}
                                          className={`px-1 py-0.5 text-[9px] rounded border shadow-2xs cursor-pointer transition ${
                                            isEntered
                                              ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border-emerald-300 font-bold'
                                              : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
                                          }`}
                                        >
                                          -0.5
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => stepMeasurement(item.id, f.key, +0.5)}
                                          className={`px-1 py-0.5 text-[9px] rounded border shadow-2xs cursor-pointer transition ${
                                            isEntered
                                              ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border-emerald-300 font-bold'
                                              : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
                                          }`}
                                        >
                                          +0.5
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>

                  {/* DESIGN TAB (ডিজাইন ট্যাব) - EXACT USER CONDITIONAL RULES */}
                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                      <div className="flex items-center gap-2">
                        <Scissors className="w-4 h-4 text-blue-600" />
                        <h4 className="text-xs font-bold text-blue-900 uppercase tracking-wide">
                          ডিজাইন অপশনসমূহ (Design Specifications)
                        </h4>
                      </div>

                      {/* Rule Badge */}
                      {isLowerGarment ? (
                        <span className="text-[11px] px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1 font-medium">
                          <Info className="w-3 h-3" />
                          <span>পায়জামা/প্যান্ট/সেলোয়ার: শুধুমাত্র চেন ডিজাইন প্রযোজ্য (বাকিগুলো হাইড)</span>
                        </span>
                      ) : (
                        <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                          পূর্ণ ডিজাইন ট্যাব চালু (কলার, পকেট, হাতা, চেন, বোতাম)
                        </span>
                      )}
                    </div>

                    {/* CONDITIONAL RENDERING */}
                    {isLowerGarment ? (
                      /* For Delwar, Pajama, Pant: CHAIN (চেন) + BACK POCKET (পিছনে পকেট) + NOTES */
                      <div className="space-y-3 pt-1">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              চেন (Zipper) ডিজাইন
                            </label>
                            <select
                              value={item.styleDetails.zipperStyle || ''}
                              onChange={(e) => updateItemStyle(item.id, 'zipperStyle', e.target.value)}
                              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:border-blue-500 shadow-2xs"
                            >
                              <option value="">-- নির্বাচন করুন --</option>
                              <option value="পকেটে চেন">পকেটে চেন</option>
                              <option value="হাই/সামনে চেন (Fly Zipper)">হাই/সামনে চেন (Fly Zipper)</option>
                            </select>
                          </div>

                          {/* পিছনে পকেট (টিক মার্ক + সংখ্যা ১ থেকে ২) */}
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              পিছনে পকেট (সর্বনিম্ন ১, সর্বোচ্চ ২)
                            </label>
                            <div
                              className={`flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg border transition ${
                                item.styleDetails.backPocket
                                  ? 'bg-emerald-50 border-emerald-500 text-emerald-950 shadow-2xs'
                                  : 'bg-white border-slate-300 text-slate-700'
                              }`}
                            >
                              <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer select-none">
                                <input
                                  type="checkbox"
                                  checked={Boolean(item.styleDetails.backPocket)}
                                  onChange={(e) => toggleBackPocket(item.id, e.target.checked)}
                                  className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                                />
                                <span>পিছনে পকেট</span>
                              </label>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="text-[11px] font-semibold text-slate-600">সংখ্যা:</span>
                                <div className="inline-flex items-center rounded-md border border-slate-300 bg-white overflow-hidden">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateBackPocketCount(
                                        item.id,
                                        Math.max(1, (Number(item.styleDetails.backPocketCount) || 1) - 1)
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
                                    value={item.styleDetails.backPocket ? (item.styleDetails.backPocketCount || 1) : ''}
                                    placeholder="১-২"
                                    onChange={(e) => {
                                      const val = parseInt(e.target.value, 10);
                                      if (!Number.isNaN(val)) updateBackPocketCount(item.id, val);
                                    }}
                                    className="w-10 text-center text-xs font-mono font-black text-slate-900 bg-white focus:outline-none py-0.5 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateBackPocketCount(
                                        item.id,
                                        Math.min(2, (Number(item.styleDetails.backPocketCount) || 1) + 1)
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
                        </div>

                        {extraCustomDesignOptions.length > 0 && (
                          <div className="pt-1">
                            <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                              অতিরিক্ত ডিজাইন কন্ডিশন (প্রয়োজনে টিক মার্ক দিন):
                            </label>
                            <div className="flex flex-wrap gap-2">
                              {extraCustomDesignOptions.map((opt) => {
                                const isChecked = (item.styleDetails.extraDesigns || []).includes(opt);
                                return (
                                  <label
                                    key={opt}
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer select-none transition ${
                                      isChecked
                                        ? 'bg-emerald-50 border-emerald-500 text-emerald-900 shadow-2xs'
                                        : 'bg-white border-slate-300 text-slate-700 hover:border-blue-400'
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      onChange={() => toggleExtraDesign(item.id, opt)}
                                      className="w-3.5 h-3.5 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                                    />
                                    <span>{opt}</span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            কাটিং মাস্টারের বিশেষ নির্দেশনা / সেলাই নোট
                          </label>
                          <input
                            type="text"
                            placeholder="যেমন: ডান সাইডে মোবাইল পকেট, সোজা বটম"
                            value={item.styleDetails.specialNotes || ''}
                            onChange={(e) => updateItemStyle(item.id, 'specialNotes', e.target.value)}
                            className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 shadow-2xs focus:border-blue-500"
                          />
                        </div>
                      </div>
                    ) : (
                      /* For all other garments: FULL DESIGN TAB WITH ALL 5 SPECIFIED CATEGORIES (Starts blank) */
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-1">
                          {/* কলার */}
                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">
                              কলার (Collar)
                            </label>
                            <select
                              value={item.styleDetails.collarStyle || ''}
                              onChange={(e) => updateItemStyle(item.id, 'collarStyle', e.target.value)}
                              className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs text-slate-800 focus:border-blue-500 shadow-2xs"
                            >
                              <option value="">-- নির্বাচন করুন --</option>
                              <option value="শেরওয়ানি কলার">শেরওয়ানি কলার</option>
                              <option value="১-১/৪ ইঞ্চি কলার">১-১/৪ ইঞ্চি কলার</option>
                              <option value="১-১/২ ইঞ্চি কলার">১-১/২ ইঞ্চি কলার</option>
                              <option value="শার্ট কলার">শার্ট কলার</option>
                              <option value="গোল গলা">গোল গলা</option>
                              <option value="চেন কলার">চেন কলার</option>
                            </select>
                          </div>

                          {/* পকেট */}
                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">
                              পকেট (Pocket)
                            </label>
                            <select
                              value={item.styleDetails.pocketStyle || ''}
                              onChange={(e) => updateItemStyle(item.id, 'pocketStyle', e.target.value)}
                              className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs text-slate-800 focus:border-blue-500 shadow-2xs"
                            >
                              <option value="">-- নির্বাচন করুন --</option>
                              <option value="বুকপকেট">বুকপকেট</option>
                              <option value="বগলে পকেট ভিতরে পকেট">বগলে পকেট ভিতরে পকেট</option>
                              <option value="বুকপকেট ও বগলে পকেট উভয়ই">বুকপকেট ও বগলে পকেট উভয়ই</option>
                            </select>
                          </div>

                          {/* হাতা */}
                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">
                              হাতা (Sleeve)
                            </label>
                            <select
                              value={item.styleDetails.sleeveStyle || ''}
                              onChange={(e) => updateItemStyle(item.id, 'sleeveStyle', e.target.value)}
                              className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs text-slate-800 focus:border-blue-500 shadow-2xs"
                            >
                              <option value="">-- নির্বাচন করুন --</option>
                              <option value="প্লেন হাতা">প্লেন হাতা</option>
                              <option value="চেন হাতা">চেন হাতা</option>
                              <option value="কপ্লিন হাতা">কপ্লিন হাতা</option>
                              <option value="সাট হাতা">সাট হাতা</option>
                              <option value="কফ হাতা">কফ হাতা</option>
                            </select>
                          </div>

                          {/* চেন */}
                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">
                              চেন (Zipper)
                            </label>
                            <select
                              value={item.styleDetails.zipperStyle || ''}
                              onChange={(e) => updateItemStyle(item.id, 'zipperStyle', e.target.value)}
                              className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs text-slate-800 focus:border-blue-500 shadow-2xs"
                            >
                              <option value="">-- নির্বাচন করুন --</option>
                              <option value="পকেটে চেন">পকেটে চেন</option>
                            </select>
                          </div>

                          {/* বোতাম */}
                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">
                              বোতাম (Button)
                            </label>
                            <select
                              value={item.styleDetails.buttonStyle || ''}
                              onChange={(e) => updateItemStyle(item.id, 'buttonStyle', e.target.value)}
                              className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs text-slate-800 focus:border-blue-500 shadow-2xs"
                            >
                              <option value="">-- নির্বাচন করুন --</option>
                              <option value="ম্যাচিং সাধারণ বোতাম">ম্যাচিং সাধারণ বোতাম</option>
                              <option value="টিপবোতাম">টিপবোতাম</option>
                              <option value="স্পেশাল বোতাম">স্পেশাল বোতাম</option>
                              <option value="চেন ও স্পেশাল বোতাম">চেন ও স্পেশাল বোতাম</option>
                              <option value="স্নাপ বোতাম">স্নাপ বোতাম</option>
                            </select>
                          </div>
                        </div>

                        {/* স্টিকার অপশন (স্বাভাবিক অবস্থায় ফাঁকা, ভিতরে টিক মার্ক অপশন) */}
                        <div className="pt-1">
                          <div className="rounded-xl border border-slate-300 bg-white overflow-hidden shadow-2xs">
                            <button
                              type="button"
                              onClick={() => toggleStickerPanel(item.id)}
                              className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left hover:bg-slate-50 transition cursor-pointer"
                            >
                              <div className="flex flex-wrap items-center gap-2 min-w-0">
                                <span className="text-xs font-extrabold text-slate-800">
                                  স্টিকার
                                </span>
                                {(item.styleDetails.stickerDesigns || []).length > 0 ? (
                                  <div className="flex flex-wrap gap-1">
                                    {(item.styleDetails.stickerDesigns || []).map((st) => (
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
                              <div className="px-3 py-2.5 border-t border-slate-200 bg-slate-50/70">
                                <div className="flex flex-wrap gap-2">
                                  {STICKER_DESIGN_CHECKBOX_OPTIONS.map((stickerOpt) => {
                                    const isChecked = (item.styleDetails.stickerDesigns || []).includes(stickerOpt);
                                    return (
                                      <label
                                        key={stickerOpt}
                                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer select-none transition ${
                                          isChecked
                                            ? 'bg-blue-50 border-blue-500 text-blue-900 shadow-2xs'
                                            : 'bg-white border-slate-300 text-slate-700 hover:border-blue-400'
                                        }`}
                                      >
                                        <input
                                          type="checkbox"
                                          checked={isChecked}
                                          onChange={() => toggleStickerDesign(item.id, stickerOpt)}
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

                        {/* অতিরিক্ত ডিজাইন টিক মার্ক অপশন (স্বাভাবিক অবস্থায় আনটিক থাকবে) */}
                        <div className="pt-1">
                          <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                            অতিরিক্ত ডিজাইন বৈশিষ্ট্য (প্রয়োজনে টিক মার্ক দিন):
                          </label>
                          <div className="flex flex-wrap gap-2">
                            {Array.from(new Set([...EXTRA_DESIGN_CHECKBOX_OPTIONS, ...extraCustomDesignOptions])).map((opt) => {
                              const isChecked = (item.styleDetails.extraDesigns || []).includes(opt);
                              return (
                                <label
                                  key={opt}
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer select-none transition ${
                                    isChecked
                                      ? 'bg-emerald-50 border-emerald-500 text-emerald-900 shadow-2xs'
                                      : 'bg-white border-slate-300 text-slate-700 hover:border-blue-400'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => toggleExtraDesign(item.id, opt)}
                                    className="w-3.5 h-3.5 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                                  />
                                  <span>{opt}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>

                        {/* পিছনে পকেট (টিক মার্ক + সংখ্যা সর্বনিম্ন ১, সর্বোচ্চ ২) */}
                        <div className="pt-1">
                          <div
                            className={`inline-flex flex-wrap items-center gap-3 px-3 py-1.5 rounded-lg border transition ${
                              item.styleDetails.backPocket
                                ? 'bg-emerald-50 border-emerald-500 text-emerald-950 shadow-2xs'
                                : 'bg-white border-slate-300 text-slate-700'
                            }`}
                          >
                            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={Boolean(item.styleDetails.backPocket)}
                                onChange={(e) => toggleBackPocket(item.id, e.target.checked)}
                                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                              />
                              <span>পিছনে পকেট</span>
                            </label>

                            <div className="flex items-center gap-1.5">
                              <span className="text-[11px] font-semibold text-slate-600">সংখ্যা (১-২):</span>
                              <div className="inline-flex items-center rounded-md border border-slate-300 bg-white overflow-hidden">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateBackPocketCount(
                                      item.id,
                                      Math.max(1, (Number(item.styleDetails.backPocketCount) || 1) - 1)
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
                                  value={item.styleDetails.backPocket ? (item.styleDetails.backPocketCount || 1) : ''}
                                  placeholder="১-২"
                                  onChange={(e) => {
                                    const val = parseInt(e.target.value, 10);
                                    if (!Number.isNaN(val)) updateBackPocketCount(item.id, val);
                                  }}
                                  className="w-10 text-center text-xs font-mono font-black text-slate-900 bg-white focus:outline-none py-0.5 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateBackPocketCount(
                                      item.id,
                                      Math.min(2, (Number(item.styleDetails.backPocketCount) || 1) + 1)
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

                        {/* সেলাই নোট (Sewing Note) */}
                        <div className="pt-1">
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            কাটিং মাস্টারের বিশেষ নির্দেশনা / সেলাই নোট:
                          </label>
                          <input
                            type="text"
                            placeholder="যেমন: ডাবল সেলাই, সাইডে হালকা চেরা, কুঁচি একটু চওড়া হবে"
                            value={item.styleDetails.specialNotes || ''}
                            onChange={(e) => updateItemStyle(item.id, 'specialNotes', e.target.value)}
                            className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-800 shadow-2xs focus:border-blue-500"
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Quick Add Dress Buttons - Placed after design options to add next dress smoothly */}
            <div className="flex flex-wrap gap-1.5 p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
              <span className="text-[11px] font-bold text-slate-600 self-center mr-1">দ্রুত যোগ করুন:</span>
              {allDressOptions.map((opt) => (
                <button
                  key={opt.type}
                  type="button"
                  onClick={() => addItem(opt.type as DressType)}
                  className={`px-2.5 py-1 rounded-lg text-xs transition cursor-pointer shadow-2xs flex items-center gap-1 ${
                    opt.type === 'fara_punjabi'
                      ? 'bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold'
                      : opt.isCustom
                      ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold'
                      : 'bg-white hover:bg-blue-50 text-blue-800 border border-slate-200 hover:border-blue-300 font-semibold'
                  }`}
                >
                  {opt.type === 'fara_punjabi' ? <Plus className="w-3 h-3" /> : '+'} {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Section 4: Billing & Summary */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div>
              <label className="block text-xs text-slate-600 font-medium mb-1">অর্ডার সম্পর্কিত অতিরিক্ত মন্তব্য / নোট</label>
              <input
                type="text"
                placeholder="যেমন: জরুরি অনুষ্ঠান / কাস্টমার ট্রায়াল দিয়ে নিবেন"
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                className="w-full sm:w-80 bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-800 shadow-2xs focus:border-blue-500"
              />
            </div>

            <div className="flex flex-wrap items-start gap-4 text-right">
              <div>
                <span className="block text-xs text-slate-600 font-bold mb-1">মোট বিল (৳):</span>
                <input
                  id="input-new-order-total-bill"
                  type="number"
                  min="0"
                  placeholder="০"
                  value={displayedTotalBillInput}
                  onChange={(e) => {
                    setIsTotalManuallyEdited(true);
                    setCustomTotalBillInput(e.target.value);
                  }}
                  className="w-32 bg-white border border-blue-500 rounded-lg px-2.5 py-1 text-base font-black text-slate-900 text-right font-mono shadow-2xs focus:outline-none focus:ring-2 focus:ring-blue-500/30 placeholder:text-slate-400"
                />
                {isTotalManuallyEdited && itemsCalculatedTotal > 0 && totalBill !== itemsCalculatedTotal && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsTotalManuallyEdited(false);
                      setCustomTotalBillInput('');
                    }}
                    className="block ml-auto mt-1 text-[10px] font-bold text-blue-700 hover:underline cursor-pointer"
                    title="পোশাকের মজুরি অনুযায়ী অটো যোগফল বসান"
                  >
                    ↺ অটো হিসাব (৳{itemsCalculatedTotal})
                  </button>
                )}
              </div>

              <div>
                <span className="block text-xs text-slate-600 font-bold mb-1">অগ্রিম জমা (৳):</span>
                <input
                  type="number"
                  min="0"
                  placeholder="ফাঁকা (৳০)"
                  value={advancePaidInput}
                  onChange={(e) => setAdvancePaidInput(e.target.value)}
                  className="w-28 bg-white border border-emerald-500 rounded-lg px-2.5 py-1 text-base font-bold text-emerald-700 text-right font-mono shadow-2xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30 placeholder:text-slate-400 placeholder:text-xs"
                />
              </div>

              <div>
                <span className="block text-xs text-slate-500 font-medium mb-1">অবশিষ্ট বকেয়া:</span>
                <span className={`text-xl font-bold font-mono ${due > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                  ৳{due}
                </span>
              </div>
            </div>
          </div>

          {/* Pre-Save Financial & Summary Card */}
          <div className="mt-4 p-3 bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-emerald-50/80 border border-blue-200/80 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
            <div className="flex items-center gap-3">
              <div className="px-2.5 py-1 bg-blue-600 text-white font-mono font-bold rounded-lg shadow-2xs">
                অর্ডার #{orderNo || nextAutoOrderNo}
              </div>
              <div className="text-slate-700">
                <span className="font-semibold text-slate-900">{customerName || 'গ্রাহকের নাম'}</span>
                {customerPhone && <span className="ml-1 text-slate-500 font-mono">({customerPhone})</span>}
                <span className="mx-1.5 text-slate-300">•</span>
                <span className="text-blue-700 font-medium">{items.length}টি পোশাক</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-slate-600">
                ডেলিভারি: <strong className="text-rose-600 font-bold">{deliveryDate}</strong>
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-slate-600">
                মোট বিল: <strong className="text-slate-900 font-bold">৳{totalBill}</strong>
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-slate-600">
                জমা: <strong className="text-emerald-700 font-bold">৳{advancePaid}</strong>
              </span>
              <span className="text-slate-300">•</span>
              <span className={`px-2 py-0.5 rounded-md font-bold ${due > 0 ? 'bg-rose-100 text-rose-700 border border-rose-200' : 'bg-emerald-100 text-emerald-800 border border-emerald-200'}`}>
                বাকি: ৳{due}
              </span>
            </div>
          </div>

          {/* Inline Validation Error Banner (never blocked by iframe alert restrictions) */}
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border-2 border-rose-300 text-rose-800 text-xs sm:text-sm font-bold flex items-center justify-between gap-2 shadow-xs">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{formError}</span>
              </div>
              <button
                type="button"
                onClick={() => setFormError(null)}
                className="p-1 rounded hover:bg-rose-100 text-rose-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Professional Footer Actions Suite */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 shrink-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-semibold border border-slate-300 transition cursor-pointer"
              >
                ✕ বাতিল
              </button>
              <span className="hidden lg:inline text-[11px] text-slate-400 font-medium">
                কিবোর্ড শর্টকাট: <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-300 rounded text-[10px] font-mono text-slate-600">Ctrl + S</kbd>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              {/* Option 1: Quick Save Only (Ctrl+S) */}
              <button
                id="btn-save-order-only"
                type="button"
                onClick={() => handleExecuteSave('save_only')}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 active:scale-98 text-white font-bold text-xs sm:text-sm shadow-xs hover:shadow-md transition flex items-center gap-1.5 cursor-pointer"
                title="অর্ডারটি ডাটাবেজে দ্রুত সেভ হবে (কোনো পপআপ বা প্রিন্ট ছাড়া)"
              >
                <Save className="w-4 h-4 text-emerald-400" />
                <span>শুধু সেভ</span>
                <span className="hidden sm:inline text-[10px] bg-slate-700 px-1.5 py-0.5 rounded text-slate-300 font-mono">Ctrl+S</span>
              </button>

              {/* Option 2: Save & Direct A5 Print (Clean 1-Page) */}
              <button
                id="btn-save-and-direct-a5"
                type="button"
                onClick={() => handleExecuteSave('save_direct_a5')}
                className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-98 text-white font-bold text-xs sm:text-sm shadow-md hover:shadow-lg transition flex items-center gap-1.5 cursor-pointer ring-2 ring-blue-300/60"
                title="অর্ডারটি সেভ হবে এবং সরাসরি ফ্রেম ছাড়া পরিচ্ছন্ন ১-পেজ A5 প্রিন্ট ট্যাব খুলবে"
              >
                <Printer className="w-4 h-4 text-blue-200" />
                <span>সেভ ও A5 প্রিন্ট</span>
                <span className="text-[10px] bg-blue-500/80 px-1 py-0.5 rounded font-medium text-blue-100">সরাসরি</span>
              </button>

              {/* Option 3: Save & WhatsApp/SMS */}
              <button
                id="btn-save-and-sms"
                type="button"
                onClick={() => handleExecuteSave('save_sms')}
                className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white font-bold text-xs sm:text-sm shadow-xs hover:shadow-md transition flex items-center gap-1.5 cursor-pointer"
                title="অর্ডারটি সেভ হবে এবং গ্রাহককে WhatsApp/SMS কনফার্মেশন পাঠানোর উইন্ডো খুলবে"
              >
                <MessageSquare className="w-4 h-4 text-emerald-200" />
                <span>সেভ ও WhatsApp/SMS</span>
              </button>
            </div>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};
