import React, { useMemo, useState } from 'react';
import {
  AppSettings,
  CustomDressCategory,
  DEFAULT_DESIGN_OPTIONS,
  DEFAULT_KARIGOR_BASE_RATES,
  DEFAULT_KARIGOR_DESIGN_RATES,
  DressStyleDetails,
  DressType,
  EXTRA_DESIGN_CHECKBOX_OPTIONS,
  STICKER_DESIGN_CHECKBOX_OPTIONS,
} from '../types';
import {
  calculateKarigorWage,
  getAllDressItemsForWages,
  getResolvedKarigorBaseRates,
  getResolvedKarigorDesignRates,
  normalizeDesignKey,
  toBanglaNum,
} from '../utils/karigorWageCalculator';
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  Edit3,
  Info,
  Plus,
  RotateCcw,
  Save,
  Scissors,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';

interface ProductPricingViewProps {
  settings: AppSettings;
  onSaveSettings: (newSettings: AppSettings) => void;
  onOpenNewOrderWithDress?: (
    dressType: DressType,
    styleDetails?: DressStyleDetails,
    customRate?: number
  ) => void;
}

export const ProductPricingView: React.FC<ProductPricingViewProps> = ({
  settings,
  onSaveSettings,
  onOpenNewOrderWithDress,
}) => {
  const [karigorBaseRates, setKarigorBaseRates] = useState<Record<string, number>>(() =>
    getResolvedKarigorBaseRates(settings)
  );
  const [karigorDesignRates, setKarigorDesignRates] = useState<Record<string, number>>(() =>
    getResolvedKarigorDesignRates(settings)
  );
  const [customDresses, setCustomDresses] = useState<CustomDressCategory[]>(
    () => settings.customDresses || []
  );
  const [hiddenKarigorDesigns, setHiddenKarigorDesigns] = useState<string[]>(
    () => settings.hiddenKarigorDesigns || []
  );
  const [hiddenDressTypes, setHiddenDressTypes] = useState<string[]>(
    () => settings.hiddenDressTypes || []
  );

  const [activeSubTab, setActiveSubTab] = useState<'garments' | 'designs' | 'simulator'>('garments');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  // Add / Edit Garment modal state
  const [showGarmentModal, setShowGarmentModal] = useState(false);
  const [editingGarmentType, setEditingGarmentType] = useState<string | null>(null);
  const [garmentNameInput, setGarmentNameInput] = useState('');
  const [garmentRateInput, setGarmentRateInput] = useState<number>(185);
  const [garmentCatInput, setGarmentCatInput] = useState<'upper' | 'lower' | 'suit'>('upper');
  const [deletingGarmentType, setDeletingGarmentType] = useState<string | null>(null);

  // Add / Edit Design Condition modal state
  const [showDesignModal, setShowDesignModal] = useState(false);
  const [editingDesignOrigKey, setEditingDesignOrigKey] = useState<string | null>(null);
  const [designNameInput, setDesignNameInput] = useState('');
  const [designRateInput, setDesignRateInput] = useState<number>(20);
  const [deletingDesignKey, setDeletingDesignKey] = useState<string | null>(null);

  // Live Calculator / Simulator state (Defaults to জুব্বা + কলিদার example)
  const [simDress, setSimDress] = useState<string>('jubba');
  const [simCollar, setSimCollar] = useState<string>('');
  const [simCheckedDesigns, setSimCheckedDesigns] = useState<string[]>(['কলিদার']);

  const draftSettings: AppSettings = useMemo(
    () => ({
      ...settings,
      customDresses,
      karigorBaseRates,
      karigorDesignRates,
      hiddenKarigorDesigns,
      hiddenDressTypes,
    }),
    [settings, customDresses, karigorBaseRates, karigorDesignRates, hiddenKarigorDesigns, hiddenDressTypes]
  );

  const garmentList = useMemo(() => getAllDressItemsForWages(draftSettings), [draftSettings]);

  const designEntries = useMemo(
    () => Object.entries(karigorDesignRates),
    [karigorDesignRates]
  );

  const persistSnapshot = (overrides?: Partial<AppSettings>) => {
    const updated: AppSettings = {
      ...draftSettings,
      ...overrides,
    };
    onSaveSettings(updated);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  // Open Add Garment modal
  const openAddGarmentModal = () => {
    setEditingGarmentType(null);
    setGarmentNameInput('');
    setGarmentRateInput(185);
    setGarmentCatInput('upper');
    setShowGarmentModal(true);
  };

  // Open Edit Garment modal
  const openEditGarmentModal = (type: string, label: string, rate: number, cat: 'upper' | 'lower' | 'suit') => {
    setEditingGarmentType(type);
    setGarmentNameInput(label);
    setGarmentRateInput(rate);
    setGarmentCatInput(cat);
    setShowGarmentModal(true);
  };

  // Save Garment (Add or Edit)
  const handleSaveGarment = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = garmentNameInput.trim();
    if (!cleanName) return;
    const cleanRate = Math.max(0, Math.round(Number(garmentRateInput) || 0));

    if (editingGarmentType) {
      const existsInCustom = customDresses.some((d) => d.type === editingGarmentType);
      const nextCustom = existsInCustom
        ? customDresses.map((d) =>
            d.type === editingGarmentType
              ? { ...d, label: cleanName, category: garmentCatInput, defaultKarigorWage: cleanRate }
              : d
          )
        : [
            ...customDresses,
            {
              id: `custom_${Date.now()}`,
              label: cleanName,
              type: editingGarmentType,
              defaultRate: 400,
              defaultKarigorWage: cleanRate,
              category: garmentCatInput,
            },
          ];
      const nextRates = { ...karigorBaseRates, [editingGarmentType]: cleanRate };
      setCustomDresses(nextCustom);
      setKarigorBaseRates(nextRates);
      persistSnapshot({ customDresses: nextCustom, karigorBaseRates: nextRates });
    } else {
      const newType = `custom_${Date.now()}`;
      const newEntry: CustomDressCategory = {
        id: newType,
        label: cleanName,
        type: newType,
        defaultRate: 400,
        defaultKarigorWage: cleanRate,
        category: garmentCatInput,
      };
      const nextCustom = [...customDresses, newEntry];
      const nextRates = { ...karigorBaseRates, [newType]: cleanRate };
      const nextHiddenDresses = hiddenDressTypes.filter((t) => t !== newType);
      setCustomDresses(nextCustom);
      setKarigorBaseRates(nextRates);
      setHiddenDressTypes(nextHiddenDresses);
      persistSnapshot({
        customDresses: nextCustom,
        karigorBaseRates: nextRates,
        hiddenDressTypes: nextHiddenDresses,
      });
    }

    setShowGarmentModal(false);
  };

  const handleConfirmDeleteGarment = (type: string) => {
    const nextCustom = customDresses.filter((d) => d.type !== type);
    const nextRates = { ...karigorBaseRates };
    delete nextRates[type];
    const nextHidden = Array.from(new Set([...hiddenDressTypes, type]));
    setCustomDresses(nextCustom);
    setKarigorBaseRates(nextRates);
    setHiddenDressTypes(nextHidden);
    setDeletingGarmentType(null);
    persistSnapshot({
      customDresses: nextCustom,
      karigorBaseRates: nextRates,
      hiddenDressTypes: nextHidden,
    });
  };

  // Open Add Design Condition modal
  const openAddDesignModal = () => {
    setEditingDesignOrigKey(null);
    setDesignNameInput('');
    setDesignRateInput(20);
    setShowDesignModal(true);
  };

  // Open Edit Design Condition modal
  const openEditDesignModal = (name: string, rate: number) => {
    setEditingDesignOrigKey(name);
    setDesignNameInput(name);
    setDesignRateInput(rate);
    setShowDesignModal(true);
  };

  // Save Design Condition (Add or Edit)
  const handleSaveDesignCondition = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = normalizeDesignKey(designNameInput);
    if (!cleanName) return;
    const cleanRate = Math.max(0, Math.round(Number(designRateInput) || 0));

    const nextDesignRates = { ...karigorDesignRates };
    let nextHidden = hiddenKarigorDesigns.filter((h) => normalizeDesignKey(h) !== cleanName);

    if (editingDesignOrigKey && normalizeDesignKey(editingDesignOrigKey) !== cleanName) {
      delete nextDesignRates[editingDesignOrigKey];
      if (DEFAULT_KARIGOR_DESIGN_RATES[editingDesignOrigKey] !== undefined) {
        nextHidden = Array.from(new Set([...nextHidden, normalizeDesignKey(editingDesignOrigKey)]));
      }
      setSimCheckedDesigns((prev) =>
        prev.map((d) => (d === editingDesignOrigKey ? cleanName : d))
      );
    }

    nextDesignRates[cleanName] = cleanRate;
    setKarigorDesignRates(nextDesignRates);
    setHiddenKarigorDesigns(nextHidden);
    persistSnapshot({
      karigorDesignRates: nextDesignRates,
      hiddenKarigorDesigns: nextHidden,
    });
    setShowDesignModal(false);
  };

  const handleConfirmDeleteDesign = (name: string) => {
    const nextRates = { ...karigorDesignRates };
    delete nextRates[name];
    const norm = normalizeDesignKey(name);
    const nextHidden =
      DEFAULT_KARIGOR_DESIGN_RATES[norm] !== undefined
        ? Array.from(new Set([...hiddenKarigorDesigns, norm]))
        : hiddenKarigorDesigns;
    setKarigorDesignRates(nextRates);
    setHiddenKarigorDesigns(nextHidden);
    setSimCheckedDesigns((prev) => prev.filter((d) => d !== name));
    setDeletingDesignKey(null);
    persistSnapshot({
      karigorDesignRates: nextRates,
      hiddenKarigorDesigns: nextHidden,
    });
  };

  // Save all inline edits
  const handleSaveAll = () => {
    persistSnapshot();
  };

  // Reset to defaults
  const handleConfirmResetDefaults = () => {
    const nextBase = { ...DEFAULT_KARIGOR_BASE_RATES };
    const nextDesign = { ...DEFAULT_KARIGOR_DESIGN_RATES };
    const nextCustom = customDresses.map((d) => ({
      ...d,
      defaultKarigorWage: DEFAULT_KARIGOR_BASE_RATES[d.type] ?? d.defaultKarigorWage,
    }));
    setKarigorBaseRates(nextBase);
    setKarigorDesignRates(nextDesign);
    setHiddenKarigorDesigns([]);
    setHiddenDressTypes([]);
    setCustomDresses(nextCustom);
    setConfirmResetOpen(false);
    persistSnapshot({
      karigorBaseRates: nextBase,
      karigorDesignRates: nextDesign,
      hiddenKarigorDesigns: [],
      hiddenDressTypes: [],
      customDresses: nextCustom,
    });
  };

  const getGarmentCategoryLabel = (cat: string) => {
    if (cat === 'lower') return 'লোয়ার / পায়জামা';
    if (cat === 'suit') return 'স্যুট / সেট পোশাক';
    return 'পাঞ্জাবি ও আপার পোশাক';
  };

  // Quick suggestions for adding new design conditions
  const quickDesignSuggestions = useMemo(() => {
    const pool = Array.from(
      new Set([
        ...EXTRA_DESIGN_CHECKBOX_OPTIONS,
        ...DEFAULT_DESIGN_OPTIONS.collars,
        ...DEFAULT_DESIGN_OPTIONS.pockets,
        ...DEFAULT_DESIGN_OPTIONS.sleeves,
        ...DEFAULT_DESIGN_OPTIONS.zippers,
        ...DEFAULT_DESIGN_OPTIONS.buttons,
        ...STICKER_DESIGN_CHECKBOX_OPTIONS,
        'পিছনে পকেট',
      ])
    );
    return pool.filter((name) => karigorDesignRates[normalizeDesignKey(name)] === undefined);
  }, [karigorDesignRates]);

  // Live Simulator Calculation
  const collarDesignNames = useMemo(
    () =>
      designEntries
        .filter(([name]) => name.includes('কলার') || name.includes('গলা'))
        .map(([name]) => name),
    [designEntries]
  );

  const nonCollarDesignEntries = useMemo(
    () => designEntries.filter(([name]) => !name.includes('কলার') && !name.includes('গলা')),
    [designEntries]
  );

  const simStyleDetails: DressStyleDetails = useMemo(
    () => ({
      collarStyle: simCollar || '',
      extraDesigns: simCheckedDesigns,
    }),
    [simCollar, simCheckedDesigns]
  );

  const simCalc = useMemo(
    () => calculateKarigorWage(simDress, simStyleDetails, draftSettings),
    [simDress, simStyleDetails, draftSettings]
  );

  const selectedSimDressObj = garmentList.find((g) => g.type === simDress);

  const toggleSimDesign = (name: string) => {
    setSimCheckedDesigns((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const applySimPreset = (dress: string, collar: string, extras: string[]) => {
    setSimDress(dress);
    setSimCollar(collar);
    setSimCheckedDesigns(extras);
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 space-y-6 animate-fadeIn">
      {/* Top Banner / Header */}
      <div className="bg-gradient-to-r from-emerald-800 via-teal-900 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden border border-emerald-500/20">
        <div className="absolute -right-12 -top-12 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-1/4 -bottom-12 w-48 h-48 bg-teal-400/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-400/30">
              <UserCheck className="w-3.5 h-3.5" />
              <span>কন্ডিশন অনুযায়ী কারিগর মজুরি নির্ধারণ</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight font-['Hind_Siliguri',sans-serif]">
              ৪. কারিগর মজুরি ও ডিজাইন কন্ডিশন
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              কন্ডিশন অনুযায়ী প্রতিটি পোশাক সেলাইয়ের মূল মজুরি এবং ডিজাইন যুক্ত হলে অতিরিক্ত কারিগর মজুরি নির্ধারণ, এডিট ও নতুন পোশাক বা ডিজাইন যুক্ত করুন। অর্ডার নেওয়ার সময় এই অনুযায়ী স্বয়ংক্রিয় হিসাব হবে।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition flex items-center gap-2 border border-white/10 cursor-pointer"
              title="নির্ধারিত ডিফল্ট কন্ডিশনে রিসেট"
            >
              <RotateCcw className="w-4 h-4 text-amber-300" />
              <span>ডিফল্টে রিসেট</span>
            </button>

            <button
              type="button"
              onClick={handleSaveAll}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-bold text-xs sm:text-sm transition flex items-center gap-2 shadow-lg shadow-emerald-500/25 border border-emerald-400/30 cursor-pointer"
            >
              {saveSuccess ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-white" />
                  <span>সংরক্ষিত হয়েছে!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>পরিবর্তন সংরক্ষণ করুন</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Inline Reset Confirmation Bar */}
        {confirmResetOpen && (
          <div className="relative z-10 mt-4 bg-amber-950/80 border border-amber-400/50 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-bold text-amber-100">
              আপনি কি নিশ্চিত যে সকল পোশাক ও ডিজাইন কন্ডিশনের কারিগর মজুরি ডিফল্ট তালিকায় ফিরিয়ে আনতে চান?
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white font-bold cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={handleConfirmResetDefaults}
                className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-black cursor-pointer"
              >
                হ্যাঁ, রিসেট করুন
              </button>
            </div>
          </div>
        )}

        {/* Quick Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 mt-6 border-t border-white/10 text-xs">
          <div className="bg-white/5 rounded-2xl p-3 border border-white/5">
            <span className="text-slate-400 block text-[11px]">পোশাকের সংখ্যা</span>
            <span className="text-lg font-black text-white">{toBanglaNum(garmentList.length)} টি পোশাক</span>
          </div>
          <div className="bg-white/5 rounded-2xl p-3 border border-white/5">
            <span className="text-slate-400 block text-[11px]">ডিজাইন কন্ডিশন</span>
            <span className="text-lg font-black text-emerald-400">{toBanglaNum(designEntries.length)} টি কন্ডিশন</span>
          </div>
          <div className="bg-white/5 rounded-2xl p-3 border border-white/5">
            <span className="text-slate-400 block text-[11px]">জুব্বা / পাঞ্জাবি মজুরি</span>
            <span className="text-lg font-black text-amber-300">
              ৳ {toBanglaNum(karigorBaseRates['jubba'] ?? 185)}
            </span>
          </div>
          <div className="bg-white/5 rounded-2xl p-3 border border-white/5">
            <span className="text-slate-400 block text-[11px]">প্যান্ট / পায়জামা মজুরি</span>
            <span className="text-lg font-black text-cyan-300">
              ৳ {toBanglaNum(karigorBaseRates['pant'] ?? 200)} / ৳ {toBanglaNum(karigorBaseRates['pant_pajama'] ?? 110)}
            </span>
          </div>
        </div>
      </div>

      {/* Sub Tabs Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveSubTab('garments')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
              activeSubTab === 'garments'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20'
                : 'text-slate-600 hover:text-emerald-700 hover:bg-slate-100'
            }`}
          >
            <Scissors className="w-4 h-4" />
            <span>১. পোশাকের কারিগর মজুরি ({toBanglaNum(garmentList.length)})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('designs')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
              activeSubTab === 'designs'
                ? 'bg-teal-600 text-white shadow-md shadow-teal-500/20'
                : 'text-slate-600 hover:text-teal-700 hover:bg-slate-100'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>২. ডিজাইন কন্ডিশন ও মূল্য ({toBanglaNum(designEntries.length)})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('simulator')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
              activeSubTab === 'simulator'
                ? 'bg-violet-600 text-white shadow-md shadow-violet-500/20'
                : 'text-slate-600 hover:text-violet-700 hover:bg-slate-100'
            }`}
          >
            <Calculator className="w-4 h-4" />
            <span>৩. হিসাব ও কন্ডিশন টেস্ট</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openAddGarmentModal}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-800 hover:bg-emerald-100 font-bold text-xs border border-emerald-200 transition cursor-pointer"
          >
            <Plus className="w-4 h-4 text-emerald-600" />
            <span>পোশাক যুক্ত করুন</span>
          </button>

          <button
            type="button"
            onClick={openAddDesignModal}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-50 text-teal-800 hover:bg-teal-100 font-bold text-xs border border-teal-200 transition cursor-pointer"
          >
            <Plus className="w-4 h-4 text-teal-600" />
            <span>ডিজাইন যোগ করুন</span>
          </button>
        </div>
      </div>

      {/* SECTION 1: Garment Base Karigor Rates (Compact Line List) */}
      {activeSubTab === 'garments' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2">
              <Scissors className="w-5 h-5 text-emerald-600" />
              <span>পোশাক অনুযায়ী কারিগরের মূল সেলাই মূল্য তালিকা</span>
            </h2>
            <span className="text-xs text-slate-500">
              * নতুন অর্ডারে পোশাক ও ডিজাইন সিলেক্ট করলে এই মূল্য অনুযায়ী কারিগর মজুরি স্বয়ংক্রিয়ভাবে হিসাব হবে
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            {/* List Header */}
            <div className="hidden sm:flex items-center justify-between px-5 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
              <span>পোশাকের নাম ও ধরন</span>
              <div className="flex items-center gap-6 pr-2">
                <span className="w-24 text-right">সেলাই মূল্য</span>
                <span className="w-44 text-right">এডিট ও অ্যাকশন</span>
              </div>
            </div>

            <div className="divide-y divide-slate-200/80">
              {garmentList.map((dress, idx) => {
                const currentRate = dress.rate;
                const categoryLabel = getGarmentCategoryLabel(dress.category);

                return (
                  <div
                    key={dress.type}
                    className="px-4 sm:px-5 py-3 hover:bg-emerald-50/40 transition-colors"
                  >
                    <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                      {/* Left: Serial + Garment Name + Category */}
                      <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                        <span className="text-base font-bold text-slate-400 font-mono w-7 shrink-0">
                          {toBanglaNum(idx + 1)}.
                        </span>
                        <span className="text-base font-bold text-slate-900">
                          {dress.label}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
                          {categoryLabel}
                        </span>
                        {dress.isCustom && (
                          <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                            যুক্ত পোশাক
                          </span>
                        )}
                      </div>

                      {/* Right: Sewing Price + Edit + Delete + Order */}
                      <div className="flex items-center gap-3 sm:gap-5 ml-auto shrink-0">
                        <span className="text-base font-mono font-extrabold text-emerald-700 min-w-[80px] text-right">
                          ৳ {toBanglaNum(currentRate)}
                        </span>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditGarmentModal(dress.type, dress.label, currentRate, dress.category)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-sm font-bold transition cursor-pointer"
                            title="পোশাক ও মূল্য এডিট করুন"
                          >
                            <Edit3 className="w-4 h-4" />
                            <span>এডিট</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setDeletingGarmentType(deletingGarmentType === dress.type ? null : dress.type)
                            }
                            className="p-2 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 transition cursor-pointer"
                            title="পোশাক মুছে ফেলুন"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => onOpenNewOrderWithDress?.(dress.type as DressType)}
                            className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold transition cursor-pointer"
                            title="এই পোশাকে নতুন অর্ডার নিন"
                          >
                            <span>অর্ডার</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {deletingGarmentType === dress.type && (
                      <div className="mt-2.5 bg-rose-50 border border-rose-200 rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-rose-900">"{dress.label}" তালিকা থেকে বাদ দেবেন?</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDeletingGarmentType(null)}
                            className="px-2.5 py-1 rounded bg-white border border-slate-200 text-slate-700 font-bold cursor-pointer"
                          >
                            না
                          </button>
                          <button
                            type="button"
                            onClick={() => handleConfirmDeleteGarment(dress.type)}
                            className="px-3 py-1 rounded bg-rose-600 text-white font-bold cursor-pointer"
                          >
                            হ্যাঁ, বাদ দিন
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: Design Condition Wage Additions (Compact Line List) */}
      {activeSubTab === 'designs' && (
        <div className="space-y-4">
          <div className="bg-teal-50 border border-teal-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3 max-w-3xl">
              <Info className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-teal-900 leading-relaxed">
                <p className="font-bold mb-0.5">পোশাকের সাথে ডিজাইন যুক্ত হলে অতিরিক্ত কারিগর মজুরি:</p>
                নিচের কন্ডিশন অনুযায়ী কোনো পোশাকে এই ডিজাইনগুলো যুক্ত হলে পোশাকের মূল মজুরির সাথে নির্ধারিত ডিজাইন মূল্য স্বয়ংক্রিয়ভাবে যোগ হবে। উদাহরণ: জুব্বা (১৮৫) + শার্ট কলার (২০) + কলিদার (২০) = ২২৫ টাকা।
              </div>
            </div>

            <button
              type="button"
              onClick={openAddDesignModal}
              className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>নতুন ডিজাইন কন্ডিশন যোগ করুন</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 bg-slate-50 border-b border-slate-200">
              <h3 className="text-sm sm:text-base font-bold text-slate-800 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-teal-600" />
                <span>সক্রিয় ডিজাইন কন্ডিশন ও মূল্য তালিকা</span>
              </h3>
              <span className="text-xs text-slate-600 font-bold bg-white border border-slate-200 px-2.5 py-0.5 rounded-full">
                মোট {toBanglaNum(designEntries.length)} টি কন্ডিশন
              </span>
            </div>

            <div className="divide-y divide-slate-200/80">
              {designEntries.map(([itemName, rateVal], idx) => {
                const isFree = rateVal === 0;
                return (
                  <div
                    key={itemName}
                    className="px-4 sm:px-5 py-3 hover:bg-teal-50/30 transition-colors"
                  >
                    <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-base font-bold text-slate-400 font-mono w-7 shrink-0">
                          {toBanglaNum(idx + 1)}.
                        </span>
                        <span className="text-base font-bold text-slate-900">
                          {itemName}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 sm:gap-5 ml-auto shrink-0">
                        <span
                          className={`text-base font-mono font-extrabold min-w-[80px] text-right ${
                            isFree ? 'text-slate-500' : 'text-emerald-700'
                          }`}
                        >
                          {isFree ? '৳ ০' : `+ ৳ ${toBanglaNum(rateVal)}`}
                        </span>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditDesignModal(itemName, rateVal)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-sm font-bold transition cursor-pointer"
                            title="কন্ডিশন এডিট করুন"
                          >
                            <Edit3 className="w-4 h-4" />
                            <span>এডিট</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setDeletingDesignKey(deletingDesignKey === itemName ? null : itemName)
                            }
                            className="p-2 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 transition cursor-pointer"
                            title="কন্ডিশন মুছুন"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {deletingDesignKey === itemName && (
                      <div className="mt-2.5 bg-rose-50 border border-rose-200 rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-rose-900">"{itemName}" কন্ডিশনটি মুছে ফেলবেন?</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDeletingDesignKey(null)}
                            className="px-2.5 py-1 rounded bg-white border border-slate-200 text-slate-700 font-bold cursor-pointer"
                          >
                            না
                          </button>
                          <button
                            type="button"
                            onClick={() => handleConfirmDeleteDesign(itemName)}
                            className="px-3 py-1 rounded bg-rose-600 text-white font-bold cursor-pointer"
                          >
                            হ্যাঁ, মুছুন
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: Live Condition Calculator / Simulator */}
      {activeSubTab === 'simulator' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Calculator className="w-5 h-5 text-violet-600" />
                  <span>কন্ডিশন অনুযায়ী কারিগর মজুরি হিসাব ক্যালকুলেটর</span>
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  পোশাক এবং ডিজাইন কন্ডিশন নির্বাচন করে তাৎক্ষণিক মোট কারিগর মজুরির হিসাব দেখুন।
                </p>
              </div>
            </div>

            {/* Quick Example Presets */}
            <div className="bg-violet-50/70 border border-violet-200 rounded-2xl p-3 space-y-2">
              <span className="text-[11px] font-bold text-violet-900 block">
                দ্রুত উদাহরণ হিসাব টেস্ট করুন:
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => applySimPreset('jubba', '', ['কলিদার'])}
                  className="px-2.5 py-1 rounded-lg bg-white hover:bg-violet-100 border border-violet-300 text-xs font-bold text-violet-900 cursor-pointer"
                >
                  জুব্বা + কলিদার = ২০৫
                </button>
                <button
                  type="button"
                  onClick={() => applySimPreset('jubba', 'শার্ট কলার', ['কলিদার'])}
                  className="px-2.5 py-1 rounded-lg bg-white hover:bg-violet-100 border border-violet-300 text-xs font-bold text-violet-900 cursor-pointer"
                >
                  জুব্বা + শার্ট কলার + কলিদার = ২২৫
                </button>
                <button
                  type="button"
                  onClick={() => applySimPreset('jubba', '', ['ডাবল পাইপিং'])}
                  className="px-2.5 py-1 rounded-lg bg-white hover:bg-violet-100 border border-violet-300 text-xs font-bold text-violet-900 cursor-pointer"
                >
                  জুব্বা + ডাবল পাইপিং = ২০৫
                </button>
                <button
                  type="button"
                  onClick={() => applySimPreset('jubba', '', [])}
                  className="px-2.5 py-1 rounded-lg bg-white hover:bg-violet-100 border border-violet-300 text-xs font-bold text-violet-900 cursor-pointer"
                >
                  শুধু জুব্বা = ১৮৫
                </button>
              </div>
            </div>

            <div className="space-y-4 pt-1">
              {/* Garment Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  ১. পোশাক নির্বাচন করুন:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {garmentList.map((d) => (
                    <button
                      key={d.type}
                      type="button"
                      onClick={() => setSimDress(d.type)}
                      className={`p-2.5 rounded-xl text-left border text-xs font-bold transition cursor-pointer flex flex-col ${
                        simDress === d.type
                          ? 'bg-violet-50 border-violet-500 text-violet-900 ring-2 ring-violet-500/20'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span>{d.label}</span>
                      <span className="text-[11px] text-slate-500 font-mono mt-1">
                        মূল মজুরি: ৳{toBanglaNum(d.rate)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Collar Condition Selector */}
              {collarDesignNames.length > 0 && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    ২. কলার কন্ডিশন (প্রযোজ্য হলে):
                  </label>
                  <select
                    value={simCollar}
                    onChange={(e) => setSimCollar(e.target.value)}
                    className="w-full p-2.5 text-xs bg-slate-50 rounded-xl border border-slate-300 font-bold text-slate-800"
                  >
                    <option value="">-- সাধারণ কলার (অতিরিক্ত চার্জ নেই) --</option>
                    {collarDesignNames.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt} (+ ৳{toBanglaNum(karigorDesignRates[opt] || 0)})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Multi-select Design Conditions */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  ৩. অতিরিক্ত ডিজাইন কন্ডিশন (একাধিক নির্বাচন করুন):
                </label>
                <div className="flex flex-wrap gap-2">
                  {nonCollarDesignEntries.map(([name, amount]) => {
                    const isChecked = simCheckedDesigns.includes(name);
                    return (
                      <label
                        key={name}
                        className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer select-none transition ${
                          isChecked
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-900 shadow-2xs'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-violet-400'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSimDesign(name)}
                          className="w-3.5 h-3.5 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                        />
                        <span>{name}</span>
                        <span className="px-1.5 py-0.2 rounded bg-white border border-slate-200 font-mono text-[11px] text-emerald-700">
                          +৳{toBanglaNum(amount)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Simulator Summary Receipt Card */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-6 text-white shadow-xl flex flex-col justify-between space-y-6 border border-slate-700">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-700 pb-3">
                <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                  কারিগর মজুরি হিসাব
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  কন্ডিশন সক্রিয়
                </span>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between items-center text-slate-200 font-bold">
                  <span>পোশাক: {selectedSimDressObj?.label || simDress}</span>
                  <span className="font-mono text-white">৳ {toBanglaNum(simCalc.baseWage)}</span>
                </div>

                {simCalc.designBreakdown.length > 0 ? (
                  simCalc.designBreakdown.map((d) => (
                    <div key={d.label} className="flex justify-between items-center text-slate-300">
                      <span>+ {d.label}</span>
                      <span className="font-mono font-bold text-emerald-400">
                        + ৳{toBanglaNum(d.amount)}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="text-slate-400 italic text-[11px]">
                    কোনো অতিরিক্ত ডিজাইন যুক্ত করা হয়নি
                  </div>
                )}
              </div>

              <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-center space-y-1">
                <span className="text-[10px] text-slate-400 block">হিসাবের সূত্র</span>
                <p className="text-sm font-black font-mono text-amber-300">
                  {simCalc.formulaText}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-700/80 space-y-1">
                <div className="flex justify-between items-center text-xs text-slate-400">
                  <span>মোট অতিরিক্ত ডিজাইন মজুরি:</span>
                  <span className="font-mono font-bold text-emerald-300">
                    + ৳{toBanglaNum(simCalc.designTotal)}
                  </span>
                </div>
                <div className="flex justify-between items-baseline pt-2">
                  <span className="text-sm font-bold text-white">সর্বমোট কারিগর মজুরি:</span>
                  <span className="text-2xl font-black text-amber-300 font-mono">
                    ৳ {toBanglaNum(simCalc.totalWage)}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onOpenNewOrderWithDress?.(
                  simDress as DressType,
                  simStyleDetails
                );
              }}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-bold text-xs sm:text-sm transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 cursor-pointer"
            >
              <span>এই কন্ডিশনে নতুন অর্ডার শুরু করুন</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Modal: Add / Edit Garment Wage */}
      {showGarmentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Scissors className="w-5 h-5 text-emerald-600" />
                <span>{editingGarmentType ? 'পোশাক ও মজুরি এডিট করুন' : 'নতুন পোশাক যুক্ত করুন'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowGarmentModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveGarment} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">পোশাকের নাম:</label>
                <input
                  type="text"
                  required
                  placeholder="যেমন: শেরওয়ানি, স্কার্ফ, বোরকা"
                  value={garmentNameInput}
                  onChange={(e) => setGarmentNameInput(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-hidden focus:border-emerald-500 font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">পোশাকের ধরন / ক্যাটাগরি:</label>
                <select
                  value={garmentCatInput}
                  onChange={(e) => setGarmentCatInput(e.target.value as 'upper' | 'lower' | 'suit')}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50 font-bold"
                >
                  <option value="upper">পাঞ্জাবি ও আপার পোশাক (কলার/পকেট/হাতা মাপ)</option>
                  <option value="lower">লোয়ার / পায়জামা / প্যান্ট</option>
                  <option value="suit">স্যুট / সেট পোশাক</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  কারিগরের মূল সেলাই মূল্য (টাকা):
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={garmentRateInput}
                  onChange={(e) => setGarmentRateInput(parseInt(e.target.value, 10) || 0)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-hidden focus:border-emerald-500 font-mono font-bold text-base"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowGarmentModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer shadow-md shadow-emerald-500/25"
                >
                  {editingGarmentType ? 'আপডেট করুন' : 'যুক্ত করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add / Edit Design Condition */}
      {showDesignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-teal-600" />
                <span>
                  {editingDesignOrigKey ? 'ডিজাইন কন্ডিশন এডিট করুন' : 'নতুন ডিজাইন কন্ডিশন যোগ করুন'}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setShowDesignModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveDesignCondition} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  ডিজাইনের নাম:
                </label>
                <input
                  type="text"
                  required
                  placeholder="যেমন: চেন হাতা, বুক পকেটে স্টিকার, হ্যান্ড স্টিচ"
                  value={designNameInput}
                  onChange={(e) => setDesignNameInput(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-hidden focus:border-teal-500 font-bold"
                />
              </div>

              {!editingDesignOrigKey && quickDesignSuggestions.length > 0 && (
                <div>
                  <span className="block text-[11px] font-bold text-slate-500 mb-1.5">
                    অথবা বিদ্যমান ডিজাইন থেকে দ্রুত বেছে নিন:
                  </span>
                  <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-2 bg-slate-50 rounded-xl border border-slate-200">
                    {quickDesignSuggestions.map((sug) => (
                      <button
                        key={sug}
                        type="button"
                        onClick={() => setDesignNameInput(sug)}
                        className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                          designNameInput === sug
                            ? 'bg-teal-600 text-white border-teal-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-teal-400'
                        }`}
                      >
                        + {sug}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  অতিরিক্ত কারিগর মজুরি (টাকা):
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={designRateInput}
                  onChange={(e) => setDesignRateInput(parseInt(e.target.value, 10) || 0)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-hidden focus:border-teal-500 font-mono font-bold text-base"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowDesignModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer shadow-md shadow-teal-500/25"
                >
                  {editingDesignOrigKey ? 'আপডেট করুন' : 'যোগ করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
