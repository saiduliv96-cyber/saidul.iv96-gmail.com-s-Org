import React, { useState, useRef } from 'react';
import { motion } from 'motion/react';
import { 
  AppSettings, 
  ShopProfile, 
  DEFAULT_BASE_MAKING_RATES, 
  DEFAULT_DESIGN_SURCHARGES,
  DEFAULT_KARIGOR_BASE_RATES,
  DEFAULT_KARIGOR_DESIGN_RATES,
  PRIMARY_DRESS_TYPES 
} from '../types';
import {
  Settings as SettingsIcon,
  Store,
  Scissors,
  Palette,
  Save,
  RotateCcw,
  CheckCircle2,
  Plus,
  Trash2,
  Image,
  Phone,
  MapPin,
  Sparkles,
  Upload,
  ImagePlus,
  FileImage,
  Check,
  AlertCircle,
  Eye,
  RefreshCw,
  DollarSign
} from 'lucide-react';
import { getDefaultSettings } from '../utils/storage';

interface SettingsModalProps {
  settings: AppSettings;
  onClose: () => void;
  onSaveSettings: (newSettings: AppSettings) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onClose,
  onSaveSettings,
}) => {
  const [activeTab, setActiveTab] = useState<'shop' | 'dresses' | 'design' | 'pricing' | 'theme'>('shop');

  // Karigor Wage & Design Condition rates state
  const [baseRates, setBaseRates] = useState<Record<string, number>>(() => ({
    ...DEFAULT_KARIGOR_BASE_RATES,
    ...(settings.karigorBaseRates || {})
  }));

  const [designSurcharges, setDesignSurcharges] = useState<Record<string, number>>(() => ({
    ...DEFAULT_KARIGOR_DESIGN_RATES,
    ...(settings.karigorDesignRates || {})
  }));

  // Shop Profile state
  const [shopName, setShopName] = useState(settings.shopInfo.name);
  const [proprietor, setProprietor] = useState(settings.shopInfo.proprietor);
  const [address, setAddress] = useState(settings.shopInfo.address);
  const [phone, setPhone] = useState(
    settings.shopInfo.phone || (settings.shopInfo.phones && settings.shopInfo.phones[0]) || ''
  );
  const [altPhone, setAltPhone] = useState(
    settings.shopInfo.altPhone || (settings.shopInfo.phones && settings.shopInfo.phones[1]) || ''
  );
  const [specialty, setSpecialty] = useState(settings.shopInfo.specialty);
  const [tagline, setTagline] = useState(settings.shopInfo.tagline || '');
  const [logoUrl, setLogoUrl] = useState(settings.shopInfo.logoUrl || '/logo.png');

  // Logo file upload state & handlers
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [logoFeedback, setLogoFeedback] = useState<string | null>(null);
  const [isProcessingLogo, setIsProcessingLogo] = useState<boolean>(false);
  const [isDraggingLogo, setIsDraggingLogo] = useState<boolean>(false);

  const processAndSetLogoFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('অনুগ্রহ করে একটি ছবি ফাইল নির্বাচন করুন (PNG, JPG, WEBP)।');
      return;
    }

    setIsProcessingLogo(true);
    setLogoFeedback(null);

    const reader = new FileReader();
    reader.onload = (readerEvent) => {
      const img = new window.Image();
      img.onload = () => {
        try {
          // Offscreen canvas to resize & optimize
          const maxDimension = 512;
          let width = img.width;
          let height = img.height;

          if (width > maxDimension || height > maxDimension) {
            if (width > height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, 0, 0, width, height);
            const optimizedDataUrl = canvas.toDataURL('image/png');
            setLogoUrl(optimizedDataUrl);
            setLogoFeedback('লোগো সফলভাবে লোড হয়েছে! নিশ্চিত করতে নিচে "সকল সেটিংস সংরক্ষণ করুন" বাটনে চাপুন।');
          }
        } catch (err) {
          console.error('Error processing logo:', err);
          if (readerEvent.target?.result) {
            setLogoUrl(readerEvent.target.result as string);
            setLogoFeedback('লোগো লোড হয়েছে। নিশ্চিত করতে নিচের বাটনে চাপুন।');
          }
        } finally {
          setIsProcessingLogo(false);
        }
      };
      img.onerror = () => {
        setIsProcessingLogo(false);
        alert('ছবিটি লোড করা সম্ভব হয়নি। অনুগ্রহ করে অন্য ছবি নির্বাচন করুন।');
      };
      img.src = readerEvent.target?.result as string;
    };
    reader.onerror = () => {
      setIsProcessingLogo(false);
      alert('ফাইলটি পড়া যায়নি। অনুগ্রহ করে পুনরায় চেষ্টা করুন।');
    };
    reader.readAsDataURL(file);
  };

  const handleLogoFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processAndSetLogoFile(file);
    }
  };

  const handleLogoDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingLogo(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processAndSetLogoFile(file);
    }
  };

  // Dress Categories state
  const [customDresses, setCustomDresses] = useState(settings.customDresses || []);
  const [newDressName, setNewDressName] = useState('');
  const [newDressWage, setNewDressWage] = useState<number>(350);

  // Design Options state
  const [collars, setCollars] = useState<string[]>(
    settings.designOptions?.collars || ['ব্যান্ড কলার (Band)', 'শার্ট কলার (Shirt)', 'গোল কলার (Round)']
  );
  const [newCollar, setNewCollar] = useState('');

  const [pockets, setPockets] = useState<string[]>(
    settings.designOptions?.pockets || ['১টি বুক পকেট + ২টি সাইড পকেট', '২টি সাইড পকেট', '১টি বুক পকেট']
  );
  const [newPocket, setNewPocket] = useState('');

  const [sleeves, setSleeves] = useState<string[]>(
    settings.designOptions?.sleeves || ['কাফ হাতা', 'প্লেন হাতা', 'লুজ হাতা']
  );
  const [newSleeve, setNewSleeve] = useState('');

  // Theme selection
  const [primaryColor, setPrimaryColor] = useState<string>(
    typeof settings.theme === 'string' ? settings.theme : 'default_light'
  );
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleAddDress = () => {
    if (!newDressName.trim()) return;
    const newEntry = {
      id: `custom_${Date.now()}`,
      label: newDressName.trim(),
      type: `custom_${Date.now()}`,
      defaultRate: 500,
      defaultKarigorWage: newDressWage,
      category: 'upper' as const,
    };
    setCustomDresses([...customDresses, newEntry]);
    setNewDressName('');
  };

  const handleRemoveDress = (id: string) => {
    setCustomDresses(customDresses.filter((d) => d.id !== id));
  };

  const handleAddCollar = () => {
    if (!newCollar.trim() || collars.includes(newCollar.trim())) return;
    setCollars([...collars, newCollar.trim()]);
    setNewCollar('');
  };

  const handleRemoveCollar = (c: string) => {
    setCollars(collars.filter((item) => item !== c));
  };

  const handleAddPocket = () => {
    if (!newPocket.trim() || pockets.includes(newPocket.trim())) return;
    setPockets([...pockets, newPocket.trim()]);
    setNewPocket('');
  };

  const handleRemovePocket = (p: string) => {
    setPockets(pockets.filter((item) => item !== p));
  };

  const handleAddSleeve = () => {
    if (!newSleeve.trim() || sleeves.includes(newSleeve.trim())) return;
    setSleeves([...sleeves, newSleeve.trim()]);
    setNewSleeve('');
  };

  const handleRemoveSleeve = (s: string) => {
    setSleeves(sleeves.filter((item) => item !== s));
  };

  const handleResetDefaults = () => {
    if (confirm('আপনি কি সকল সেটিংস ফ্যাক্টরি ডিফল্টে ফিরিয়ে আনতে চান?')) {
      const def = getDefaultSettings();
      setShopName(def.shopInfo.name);
      setProprietor(def.shopInfo.proprietor);
      setAddress(def.shopInfo.address);
      setPhone(def.shopInfo.phone || def.shopInfo.phones[0] || '');
      setAltPhone(def.shopInfo.altPhone || def.shopInfo.phones[1] || '');
      setSpecialty(def.shopInfo.specialty);
      setTagline(def.shopInfo.tagline || '');
      setLogoUrl(def.shopInfo.logoUrl || '/logo.png');
      setCustomDresses(def.customDresses || []);
      setCollars(def.designOptions?.collars || []);
      setPockets(def.designOptions?.pockets || []);
      setSleeves(def.designOptions?.sleeves || []);
      setPrimaryColor(def.theme || 'default_light');
      setBaseRates({ ...DEFAULT_KARIGOR_BASE_RATES });
      setDesignSurcharges({ ...DEFAULT_KARIGOR_DESIGN_RATES });
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    const phonesArray = [phone.trim()].filter(Boolean);
    if (altPhone.trim()) phonesArray.push(altPhone.trim());

    const updatedSettings: AppSettings = {
      shopInfo: {
        name: shopName.trim() || 'আই.ভি টেইলার্স',
        proprietor: proprietor.trim() || 'মো: আজিজার রহমান',
        address: address.trim() || 'সুলতান মোড় (মোবাইল টাওয়ার সংলগ্ন) বদরগঞ্জ রোড, রংপুর',
        phones: phonesArray.length > 0 ? phonesArray : ['01716576690', '01860-691601'],
        phone: phone.trim() || '01716576690',
        altPhone: altPhone.trim() || '01860-691601',
        specialty: specialty.trim() || 'লেটেস্ট পাঞ্জাবি স্পেশালিস্ট',
        tagline: tagline.trim() || 'সুলভ মূল্যে নিখুঁত কাটিং ও আধুনিক ফিটিংস এর বিশ্বস্ত প্রতিষ্ঠান',
        logoUrl: logoUrl.trim() || '/logo.png',
      },
      theme: (primaryColor as any) || 'default_light',
      customDresses,
      designOptions: {
        collars,
        pockets,
        sleeves,
        zippers: settings.designOptions?.zippers || ['পকেটে চেন', 'সামনে চেন', 'হাই/সামনে চেন (Fly Zipper)'],
        buttons: settings.designOptions?.buttons || ['ম্যাচিং সাধারণ বোতাম', 'টিপবোতাম', 'স্পেশাল বোতাম', 'চেন ও স্পেশাল বোতাম', 'স্নাপ বোতাম'],
      },
      baseMakingRates: settings.baseMakingRates || { ...DEFAULT_BASE_MAKING_RATES },
      designSurcharges: settings.designSurcharges || { ...DEFAULT_DESIGN_SURCHARGES },
      karigorBaseRates: baseRates,
      karigorDesignRates: designSurcharges,
      hiddenKarigorDesigns: settings.hiddenKarigorDesigns || [],
      hiddenDressTypes: settings.hiddenDressTypes || [],
    };

    onSaveSettings(updatedSettings);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 800);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        className="w-full max-w-3xl rounded-2xl bg-white border border-slate-200 shadow-2xl text-slate-900 flex flex-col max-h-[92vh] overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-blue-50/60 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-600 text-white shadow-xs">
              <SettingsIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                অ্যাপ সেটিংস ও শপ কনফিগারেশন
              </h2>
              <p className="text-xs text-slate-600">
                দোকানের নাম, ঠিকানা, লোগো, পোশাকের তালিকা ও ডিজাইন অপশন পরিচালনা করুন
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-4 pt-2 gap-2 shrink-0 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('shop')}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'shop'
                ? 'border-blue-600 text-blue-700 bg-white rounded-t-lg'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Store className="w-4 h-4" />
            <span>দোকান পরিচিতি ও লোগো</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('dresses')}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'dresses'
                ? 'border-blue-600 text-blue-700 bg-white rounded-t-lg'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Scissors className="w-4 h-4" />
            <span>পোশাকের প্রকার ও মজুরি</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('design')}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'design'
                ? 'border-blue-600 text-blue-700 bg-white rounded-t-lg'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>ডিজাইন অপশন (কলার, পকেট)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('pricing')}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'pricing'
                ? 'border-emerald-600 text-emerald-700 bg-white rounded-t-lg'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <DollarSign className="w-4 h-4 text-emerald-600" />
            <span>৫. কারিগর মজুরি ও কন্ডিশন</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('theme')}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'theme'
                ? 'border-blue-600 text-blue-700 bg-white rounded-t-lg'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>কালার থিম</span>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* TAB 1: Shop Profile */}
          {activeTab === 'shop' && (
            <div className="space-y-5">
              {/* Dedicated Shop Logo Management Card */}
              <div className="bg-gradient-to-br from-amber-50/80 via-white to-teal-50/50 p-4 sm:p-5 rounded-2xl border-2 border-amber-200/90 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-200/60 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-600 text-white shadow-xs">
                      <ImagePlus className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm sm:text-base font-black text-slate-900 font-['Hind_Siliguri',sans-serif]">
                        দোকানের অফিসিয়াল লোগো পরিবর্তন ও ব্যবস্থাপনা
                      </h4>
                      <p className="text-[11px] text-slate-600">
                        ড্যাশবোর্ড, মেমো প্রিন্ট, রসিদ ও অ্যাপের হেডারে এই লোগোটি সরাসরি ব্যবহৃত হবে
                      </p>
                    </div>
                  </div>

                  {logoUrl !== '/logo.png' && (
                    <button
                      type="button"
                      onClick={() => {
                        setLogoUrl('/logo.png');
                        setLogoFeedback('লোগোটি সফলভাবে ফ্যাক্টরি ডিফল্ট লোগোতে ফিরিয়ে আনা হয়েছে।');
                      }}
                      className="inline-flex items-center gap-1.5 text-xs text-amber-900 hover:text-amber-950 font-bold bg-amber-100/90 hover:bg-amber-200 px-3 py-1.5 rounded-xl border border-amber-300 transition cursor-pointer self-start sm:self-auto"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>ডিফল্ট লোগোতে ফিরুন</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-col md:flex-row items-center gap-5">
                  {/* Visual Logo Preview Disc */}
                  <div className="flex flex-col items-center gap-2 shrink-0">
                    <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl p-1.5 bg-gradient-to-tr from-amber-400 via-amber-200 to-emerald-400 shadow-md ring-4 ring-amber-400/30 overflow-hidden bg-white flex items-center justify-center relative group">
                      <img
                        src={logoUrl}
                        alt="Shop Logo Preview"
                        className="w-full h-full object-contain rounded-xl"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/logo.png';
                        }}
                      />
                      {isProcessingLogo && (
                        <div className="absolute inset-0 bg-white/80 backdrop-blur-xs flex items-center justify-center">
                          <RefreshCw className="w-6 h-6 text-amber-600 animate-spin" />
                        </div>
                      )}
                    </div>
                    <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200">
                      {logoUrl === '/logo.png' ? 'পূর্বনির্ধারিত লোগো' : 'কাস্টম আপলোডকৃত লোগো'}
                    </span>
                  </div>

                  {/* Upload Actions & Drag-and-Drop Area */}
                  <div className="flex-1 w-full space-y-3">
                    {/* Hidden file input */}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/jpg"
                      onChange={handleLogoFileInputChange}
                      className="hidden"
                    />

                    {/* Drag & Drop Upload Zone */}
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDraggingLogo(true);
                      }}
                      onDragLeave={() => setIsDraggingLogo(false)}
                      onDrop={handleLogoDrop}
                      onClick={() => fileInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition-all ${
                        isDraggingLogo
                          ? 'border-emerald-500 bg-emerald-50 scale-[1.01]'
                          : 'border-amber-300 hover:border-amber-500 bg-white hover:bg-amber-50/40 shadow-2xs'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-100 to-amber-200 text-amber-800 flex items-center justify-center shrink-0 shadow-2xs">
                          <Upload className="w-5 h-5" />
                        </div>
                        <div className="text-center sm:text-left">
                          <p className="text-xs sm:text-sm font-bold text-slate-800">
                            <span className="text-amber-700 underline font-black">এখানে ক্লিক করে</span> নতুন লোগো ছবি নির্বাচন করুন
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            কম্পিউটার বা মোবাইল থেকে ছবি আপলোড করুন অথবা ড্র্যাগ করে আনুন (PNG, JPG, WEBP)
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Direct URL Input Option */}
                    <div className="flex items-center gap-2 bg-white p-2 rounded-xl border border-slate-200 shadow-2xs">
                      <label className="text-[11px] font-bold text-slate-600 shrink-0">
                        অথবা ছবির লিঙ্ক (URL):
                      </label>
                      <input
                        type="text"
                        value={logoUrl}
                        onChange={(e) => {
                          setLogoUrl(e.target.value);
                          setLogoFeedback(null);
                        }}
                        placeholder="/logo.png বা https://..."
                        className="flex-1 bg-transparent border-none text-xs text-slate-800 focus:outline-none placeholder:text-slate-400 font-mono"
                      />
                    </div>

                    {/* Feedback Message */}
                    {logoFeedback && (
                      <div className="flex items-center gap-2 p-2.5 bg-emerald-50 border border-emerald-300 rounded-xl text-emerald-800 text-xs font-semibold animate-fadeIn">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>{logoFeedback}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    দোকানের নাম <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 font-bold focus:bg-white focus:outline-none focus:border-blue-500 shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    প্রোপাইটার নাম <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={proprietor}
                    onChange={(e) => setProprietor(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 shadow-2xs"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    দোকানের পূর্ণ ঠিকানা (মেমোতে প্রিন্ট হবে)
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    প্রধান মোবাইল নম্বর <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 font-mono focus:bg-white focus:outline-none focus:border-blue-500 shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    বিকল্প মোবাইল নম্বর
                  </label>
                  <input
                    type="text"
                    value={altPhone}
                    onChange={(e) => setAltPhone(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 font-mono focus:bg-white focus:outline-none focus:border-blue-500 shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    বিশেষত্ব / উপাধি
                  </label>
                  <input
                    type="text"
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 shadow-2xs"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ট্যাগলাইন / স্লোগান (রসিদের নিচে প্রিন্ট হবে)
                  </label>
                  <input
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 shadow-2xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Dresses List */}
          {activeTab === 'dresses' && (
            <div className="space-y-4">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <h4 className="text-xs font-bold text-slate-800 mb-2">নতুন পোশাকের ধরন যোগ করুন:</h4>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <input
                    type="text"
                    placeholder="যেমন: শেরওয়ানি / ব্লেজার / কোটি"
                    value={newDressName}
                    onChange={(e) => setNewDressName(e.target.value)}
                    className="flex-1 bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500 shadow-2xs"
                  />
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-slate-500 font-bold">মজুরি ৳</span>
                    <input
                      type="number"
                      value={newDressWage}
                      onChange={(e) => setNewDressWage(parseInt(e.target.value) || 0)}
                      className="w-24 bg-white border border-slate-300 rounded-xl px-2 py-2 text-xs text-slate-900 font-bold focus:outline-none focus:border-blue-500 shadow-2xs text-center"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddDress}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1 cursor-pointer shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>যোগ করুন</span>
                  </button>
                </div>
              </div>

              {/* Standard List */}
              <div>
                <h4 className="text-xs font-bold text-slate-700 mb-2">
                  বর্তমানে সক্রিয় নির্ধারিত পোশাকের তালিকা ({customDresses.length + 12} টি):
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    'জুব্বা (মজুরি: ৳৪০০)',
                    'এরাবিয়ান (মজুরি: ৳৪৫০)',
                    'ফারা পাঞ্জাবি (মজুরি: ৳৩৫০)',
                    'মাদানী (মজুরি: ৳৪০০)',
                    'প্যান্ট কাটিং পায়জামা (মজুরি: ৳১৮০)',
                    'সেলোয়ার (মজুরি: ৳১৫০)',
                    'প্যান্ট (মজুরি: ৳৩০০)',
                    'শার্ট (মজুরি: ৳২৫০)',
                    'কটি (মজুরি: ৳৩৫০)',
                    'কোর্ট (মজুরি: ৳২৫০০)',
                    'কাবলি সেট (মজুরি: ৳৬০০)',
                    'ফতুয়া (মজুরি: ৳২০০)',
                  ].map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700"
                    >
                      <span className="font-semibold">{item}</span>
                      <span className="text-[10px] bg-slate-200 text-slate-600 px-2 py-0.5 rounded-md font-bold">
                        সিস্টেম ডিফল্ট
                      </span>
                    </div>
                  ))}

                  {/* Custom user dresses */}
                  {customDresses.map((dress) => (
                    <div
                      key={dress.id}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-blue-50/50 border border-blue-200 text-xs text-blue-900"
                    >
                      <span className="font-bold">
                        {dress.label} (মজুরি: ৳{dress.defaultKarigorWage || 300})
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveDress(dress.id)}
                        className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                        title="মুছে ফেলুন"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Design Options */}
          {activeTab === 'design' && (
            <div className="space-y-4">
              {/* Collars */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <h4 className="text-xs font-bold text-slate-800">কলার স্টাইল অপশন:</h4>
                <div className="flex flex-wrap gap-1.5">
                  {collars.map((c) => (
                    <span
                      key={c}
                      className="inline-flex items-center gap-1.5 px-3 py-1 bg-white rounded-lg border border-slate-200 text-xs text-slate-800 shadow-2xs"
                    >
                      <span>{c}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveCollar(c)}
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="text"
                    placeholder="নতুন কলার স্টাইল..."
                    value={newCollar}
                    onChange={(e) => setNewCollar(e.target.value)}
                    className="flex-1 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500 shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddCollar}
                    className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold cursor-pointer"
                  >
                    + যোগ করুন
                  </button>
                </div>
              </div>

              {/* Pockets */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <h4 className="text-xs font-bold text-slate-800">পকেট স্টাইল অপশন:</h4>
                <div className="flex flex-wrap gap-1.5">
                  {pockets.map((p) => (
                    <span
                      key={p}
                      className="inline-flex items-center gap-1.5 px-3 py-1 bg-white rounded-lg border border-slate-200 text-xs text-slate-800 shadow-2xs"
                    >
                      <span>{p}</span>
                      <button
                        type="button"
                        onClick={() => handleRemovePocket(p)}
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="text"
                    placeholder="নতুন পকেট স্টাইল..."
                    value={newPocket}
                    onChange={(e) => setNewPocket(e.target.value)}
                    className="flex-1 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500 shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddPocket}
                    className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold cursor-pointer"
                  >
                    + যোগ করুন
                  </button>
                </div>
              </div>

              {/* Sleeves */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <h4 className="text-xs font-bold text-slate-800">হাতা স্টাইল অপশন:</h4>
                <div className="flex flex-wrap gap-1.5">
                  {sleeves.map((s) => (
                    <span
                      key={s}
                      className="inline-flex items-center gap-1.5 px-3 py-1 bg-white rounded-lg border border-slate-200 text-xs text-slate-800 shadow-2xs"
                    >
                      <span>{s}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSleeve(s)}
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="text"
                    placeholder="নতুন হাতা স্টাইল..."
                    value={newSleeve}
                    onChange={(e) => setNewSleeve(e.target.value)}
                    className="flex-1 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500 shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddSleeve}
                    className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold cursor-pointer"
                  >
                    + যোগ করুন
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Theme */}
          {activeTab === 'theme' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-xs font-bold text-slate-800">অ্যাপের কালার ও অ্যাম্বিয়েন্ট থিম নির্বাচন:</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  আপনার পছন্দমতো লুক নির্বাচন করুন। নতুন ব্ল্যাক অ্যান্ড হোয়াইট থিমে মৃদু নরম আলোর আবহ রয়েছে।
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    id: 'default_light',
                    label: 'রয়েল ব্লু ক্লাসিক (Royal Blue)',
                    desc: 'উজ্জ্বল ও পরিচ্ছন্ন ডেলাইট থিম',
                    colorClass: 'bg-blue-600',
                    borderBadge: 'bg-blue-50 text-blue-700',
                  },
                  {
                    id: 'monochrome_soft',
                    label: 'ব্ল্যাক অ্যান্ড হোয়াইট (হালকা আলো / Soft Ambient)',
                    desc: 'ডার্ক মনোক্রোম ব্যাকগ্রাউন্ড ও মৃদু নরম আলোর আবহ',
                    colorClass: 'bg-zinc-950 border-2 border-zinc-400 shadow-[0_0_12px_rgba(255,255,255,0.2)]',
                    borderBadge: 'bg-zinc-900 text-zinc-100 border border-zinc-700',
                  },
                  {
                    id: 'emerald_nature',
                    label: 'পান্না সবুজ (Emerald Green)',
                    desc: 'নান্দনিক ও প্রশান্ত ন্যাচারাল গ্রিন লুক',
                    colorClass: 'bg-emerald-600',
                    borderBadge: 'bg-emerald-50 text-emerald-700',
                  },
                  {
                    id: 'warm_sepia',
                    label: 'ওয়ার্ম সেপিয়া (Warm Classic)',
                    desc: 'ক্লাসিক উষ্ণ ও আরামদায়ক রিচ অ্যাম্বার টোন',
                    colorClass: 'bg-amber-700',
                    borderBadge: 'bg-amber-50 text-amber-700',
                  },
                ].map((th) => (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => setPrimaryColor(th.id)}
                    className={`p-3.5 rounded-xl border flex items-start gap-3.5 transition cursor-pointer text-left ${
                      primaryColor === th.id
                        ? 'border-blue-600 bg-blue-50/50 shadow-sm ring-2 ring-blue-500/20'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <span className={`w-8 h-8 rounded-xl shrink-0 ${th.colorClass} shadow-xs flex items-center justify-center`} />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800">{th.label}</span>
                        {primaryColor === th.id && (
                          <span className="text-[10px] font-bold text-blue-600 bg-blue-100/70 px-1.5 py-0.5 rounded">
                            সক্রিয়
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">{th.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: Karigor Base Wages & Design Conditions */}
          {activeTab === 'pricing' && (
            <div className="space-y-6">
              {/* Header Note */}
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 text-xs text-emerald-950 space-y-1">
                <p className="font-bold flex items-center gap-1.5 text-emerald-900">
                  <DollarSign className="w-4 h-4 text-emerald-700" />
                  <span>কারিগর মজুরি ও ডিজাইন কন্ডিশন কাস্টমাইজেশন</span>
                </p>
                <p className="text-[11px] text-emerald-800 leading-relaxed">
                  যেকোনো সময় পোশাকের মূল কারিগর মজুরি এবং ডিজাইন কন্ডিশনের অতিরিক্ত মূল্য এখান থেকে পরিবর্তন করতে পারবেন। অর্ডারে ডিজাইন যুক্ত হলে কারিগর মজুরি স্বয়ংক্রিয়ভাবে হিসাব হবে।
                </p>
              </div>

              {/* Garment Base Rates */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-800 flex items-center justify-between border-b border-slate-200 pb-2">
                  <span>১. পোশাকের মূল কারিগর মজুরি (টাকা)</span>
                  <span className="text-[11px] font-normal text-slate-500">{PRIMARY_DRESS_TYPES.length} টি পোশাক</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {PRIMARY_DRESS_TYPES.map((dress) => {
                    const rate = baseRates[dress.type] ?? DEFAULT_KARIGOR_BASE_RATES[dress.type] ?? 185;
                    return (
                      <div
                        key={dress.type}
                        className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 flex items-center justify-between gap-2"
                      >
                        <span className="text-xs font-bold text-slate-800">{dress.label}</span>
                        <div className="flex items-center gap-1">
                          <span className="text-xs text-slate-400 font-mono">৳</span>
                          <input
                            type="number"
                            min="0"
                            value={rate}
                            onChange={(e) =>
                              setBaseRates((prev) => ({
                                ...prev,
                                [dress.type]: Math.max(0, parseInt(e.target.value, 10) || 0)
                              }))
                            }
                            className="w-20 bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs text-right font-mono font-bold text-slate-900 focus:outline-hidden focus:border-emerald-500"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Design Surcharges */}
              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-bold text-slate-800 flex items-center justify-between border-b border-slate-200 pb-2">
                  <span>২. ডিজাইন কন্ডিশন অতিরিক্ত মূল্য (টাকা)</span>
                  <span className="text-[11px] font-normal text-slate-500">{Object.keys(designSurcharges).length} টি ডিজাইন</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {Object.entries(designSurcharges).map(([name, val]) => (
                    <div
                      key={name}
                      className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 flex items-center justify-between gap-2"
                    >
                      <span className="text-xs font-medium text-slate-800 truncate" title={name}>
                        {name}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-xs text-slate-400 font-mono">+৳</span>
                        <input
                          type="number"
                          min="0"
                          value={val}
                          onChange={(e) =>
                            setDesignSurcharges((prev) => ({
                              ...prev,
                              [name]: Math.max(0, parseInt(e.target.value, 10) || 0)
                            }))
                          }
                          className="w-16 bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs text-right font-mono font-bold text-emerald-700 focus:outline-hidden focus:border-emerald-500"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-200 shrink-0">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold border border-slate-300 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>ডিফল্টে ফিরুন</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
              >
                বাতিল
              </button>

              <button
                type="submit"
                className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition cursor-pointer"
              >
                {savedSuccess ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-white" />
                    <span>সংরক্ষিত হয়েছে!</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>সেটিংস সংরক্ষণ করুন</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};
