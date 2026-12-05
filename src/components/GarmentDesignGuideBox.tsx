import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { DressType, DressStyleDetails, DRESS_TYPE_LABELS } from '../types';
import { 
  Scissors, 
  Check, 
  ChevronDown, 
  ChevronUp, 
  Sparkles, 
  Camera,
  Upload,
  Trash2,
  X,
  RotateCcw,
  Pencil,
  Image as ImageIcon,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';
import { idbGetMeta, idbSetMeta } from '../utils/indexedDB';
import { compressImageFile } from '../utils/imageCompression';

interface GarmentDesignGuideBoxProps {
  dressType: DressType;
  styleDetails: DressStyleDetails;
  onSelectStyle: (field: keyof DressStyleDetails, value: string) => void;
  onSelectDressType?: (dressType: DressType) => void;
}

type GuideTab = 'silhouette' | 'collar' | 'pocket' | 'sleeve' | 'zipper_button';

const STORAGE_CUSTOM_IMAGES_KEY = 'iv_tailors_custom_design_images_v1';

export const GarmentDesignGuideBox: React.FC<GarmentDesignGuideBoxProps> = ({
  dressType,
  styleDetails,
  onSelectStyle,
  onSelectDressType,
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<GuideTab>('collar');

  // Custom uploaded images dictionary: { [designKey]: base64DataUrlOrUrl }
  const [customImages, setCustomImages] = useState<Record<string, string>>({});

  // Editing state
  const [editingTarget, setEditingTarget] = useState<{
    key: string;
    label: string;
    defaultSvg?: React.ReactNode;
    currentImage?: string;
  } | null>(null);
  const [tempImageUrl, setTempImageUrl] = useState<string>('');
  const [isCompressing, setIsCompressing] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load custom images from IndexedDB / localStorage on mount
  useEffect(() => {
    let isMounted = true;

    const loadImages = async () => {
      try {
        // 1. First quick load from localStorage
        const localData = localStorage.getItem(STORAGE_CUSTOM_IMAGES_KEY);
        if (localData) {
          try {
            const parsed = JSON.parse(localData);
            if (isMounted) setCustomImages(parsed);
          } catch {
            // ignore
          }
        }

        // 2. Async check in IndexedDB
        const idbData = await idbGetMeta('custom_design_images');
        if (idbData && isMounted) {
          try {
            const parsed = JSON.parse(idbData);
            setCustomImages(parsed);
            // keep localStorage in sync
            localStorage.setItem(STORAGE_CUSTOM_IMAGES_KEY, idbData);
          } catch {
            // ignore
          }
        }
      } catch {
        // fallback
      }
    };

    loadImages();

    return () => {
      isMounted = false;
    };
  }, []);

  // Save custom images
  const saveCustomImage = async (key: string, imageUrl: string | null) => {
    const updated = { ...customImages };
    if (imageUrl) {
      updated[key] = imageUrl;
    } else {
      delete updated[key];
    }
    setCustomImages(updated);

    const jsonStr = JSON.stringify(updated);
    try {
      localStorage.setItem(STORAGE_CUSTOM_IMAGES_KEY, jsonStr);
      await idbSetMeta('custom_design_images', jsonStr);
    } catch {
      // ignore
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsCompressing(true);
      const compressedDataUrl = await compressImageFile(file, 500, 0.85);
      setTempImageUrl(compressedDataUrl);
    } catch (err) {
      console.error('Error compressing image:', err);
    } finally {
      setIsCompressing(false);
      // Reset input value so re-selecting same file triggers change
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSaveEdit = async () => {
    if (!editingTarget) return;
    await saveCustomImage(editingTarget.key, tempImageUrl.trim() ? tempImageUrl.trim() : null);
    setEditingTarget(null);
    setTempImageUrl('');
  };

  const handleResetToDefault = async () => {
    if (!editingTarget) return;
    await saveCustomImage(editingTarget.key, null);
    setTempImageUrl('');
    setEditingTarget(null);
  };

  const openEditModal = (key: string, label: string, defaultSvg?: React.ReactNode) => {
    setEditingTarget({
      key,
      label,
      defaultSvg,
      currentImage: customImages[key] || '',
    });
    setTempImageUrl(customImages[key] || '');
  };

  const isLower = ['pant_pajama', 'selwar', 'pant', 'pajama', 'delwar'].includes(dressType);

  // 1. COLLAR DESIGNS WITH VISUAL SVGS
  const collarOptions = [
    {
      id: 'শেরওয়ানি কলার',
      name: 'শেরওয়ানি ব্যান্ড কলার',
      desc: 'স্ট্যান্ডিং হাই ব্যান্ড, সামনে সামান্য গ্যাপ (ট্রেডিশনাল)',
      svg: (
        <svg viewBox="0 0 100 70" className="w-full h-14">
          <path d="M10 65 Q30 50 45 42 L55 42 Q70 50 90 65" fill="none" stroke="#64748b" strokeWidth="3" />
          <path d="M35 42 C35 25, 42 16, 50 16 C58 16, 65 25, 65 42" fill="#dbeafe" stroke="#2563eb" strokeWidth="3.5" />
          <path d="M49 16 L49 42" stroke="#2563eb" strokeWidth="2" strokeDasharray="2,2" />
          <line x1="50" y1="42" x2="50" y2="68" stroke="#2563eb" strokeWidth="2.5" />
          <circle cx="50" cy="49" r="2" fill="#1e40af" />
          <circle cx="50" cy="58" r="2" fill="#1e40af" />
          <circle cx="50" cy="66" r="2" fill="#1e40af" />
        </svg>
      ),
    },
    {
      id: '১-১/৪ ইঞ্চি কলার',
      name: '১-১/৪ ইঞ্চি এরাবিয়ান কলার',
      desc: 'মাঝারি হাইট, আধুনিক এরাবিয়ান স্টাইল ব্যান্ড',
      svg: (
        <svg viewBox="0 0 100 70" className="w-full h-14">
          <path d="M10 65 Q30 50 45 42 L55 42 Q70 50 90 65" fill="none" stroke="#64748b" strokeWidth="3" />
          <path d="M36 42 C36 28, 43 20, 50 20 C57 20, 64 28, 64 42" fill="#dcfce7" stroke="#16a34a" strokeWidth="3.5" />
          <path d="M42 20 L58 20" stroke="#15803d" strokeWidth="2" />
          <line x1="50" y1="42" x2="50" y2="68" stroke="#16a34a" strokeWidth="2.5" />
          <circle cx="50" cy="50" r="2" fill="#15803d" />
          <circle cx="50" cy="59" r="2" fill="#15803d" />
        </svg>
      ),
    },
    {
      id: '১-১/২ ইঞ্চি কলার',
      name: '১-১/২ ইঞ্চি চওড়া কলার',
      desc: 'উঁচু ও সুদৃঢ় কলার, রাজকীয় শেরওয়ানি লুক',
      svg: (
        <svg viewBox="0 0 100 70" className="w-full h-14">
          <path d="M10 65 Q30 50 45 42 L55 42 Q70 50 90 65" fill="none" stroke="#64748b" strokeWidth="3" />
          <path d="M34 42 C34 22, 42 12, 50 12 C58 12, 66 22, 66 42" fill="#fef3c7" stroke="#d97706" strokeWidth="3.5" />
          <line x1="50" y1="42" x2="50" y2="68" stroke="#d97706" strokeWidth="2.5" />
          <circle cx="50" cy="48" r="2" fill="#b45309" />
          <circle cx="50" cy="56" r="2" fill="#b45309" />
          <circle cx="50" cy="64" r="2" fill="#b45309" />
        </svg>
      ),
    },
    {
      id: 'শার্ট কলার',
      name: 'শার্ট কলার (Turn Down)',
      desc: 'দুই পাশে ভাঁজ করা পয়েন্টেড শার্ট কলার',
      svg: (
        <svg viewBox="0 0 100 70" className="w-full h-14">
          <path d="M10 65 Q30 50 45 42 L55 42 Q70 50 90 65" fill="none" stroke="#64748b" strokeWidth="3" />
          <path d="M34 36 L26 52 L46 45 L50 42 L54 45 L74 52 L66 36 C62 26 38 26 34 36 Z" fill="#f1f5f9" stroke="#475569" strokeWidth="3" />
          <line x1="50" y1="45" x2="50" y2="68" stroke="#475569" strokeWidth="2.5" />
          <circle cx="50" cy="52" r="2" fill="#334155" />
          <circle cx="50" cy="62" r="2" fill="#334155" />
        </svg>
      ),
    },
    {
      id: 'গোল গলা',
      name: 'গোল গলা (Round / No Collar)',
      desc: 'কলার বিহীন সাধারণ গোলাকার গলা (ফতুয়া/ক্যাজুয়াল)',
      svg: (
        <svg viewBox="0 0 100 70" className="w-full h-14">
          <path d="M10 65 Q30 50 40 44 L60 44 Q70 50 90 65" fill="none" stroke="#64748b" strokeWidth="3" />
          <path d="M40 44 C40 56, 60 56, 60 44" fill="#fee2e2" stroke="#dc2626" strokeWidth="3.5" />
          <line x1="50" y1="56" x2="50" y2="68" stroke="#dc2626" strokeWidth="2.5" />
          <circle cx="50" cy="62" r="2" fill="#b91c1c" />
        </svg>
      ),
    },
    {
      id: 'ডাবল প্লেট কলার',
      name: 'ডাবল প্লেট কলার',
      desc: 'ডাবল কাপড়ে তৈরি আধুনিক ডিজাইনার কলার',
      svg: (
        <svg viewBox="0 0 100 70" className="w-full h-14">
          <path d="M10 65 Q30 50 45 42 L55 42 Q70 50 90 65" fill="none" stroke="#64748b" strokeWidth="3" />
          <path d="M33 42 C33 24, 42 15, 50 15 C58 15, 67 24, 67 42" fill="#f3e8ff" stroke="#9333ea" strokeWidth="3.5" />
          <path d="M37 42 C37 28, 43 20, 50 20 C57 20, 63 28, 63 42" fill="none" stroke="#a855f7" strokeWidth="2" strokeDasharray="3,2" />
          <line x1="50" y1="42" x2="50" y2="68" stroke="#9333ea" strokeWidth="2.5" />
          <circle cx="50" cy="50" r="2" fill="#7e22ce" />
          <circle cx="50" cy="60" r="2" fill="#7e22ce" />
        </svg>
      ),
    },
  ];

  // 2. POCKET DESIGNS WITH VISUAL SVGS
  const pocketOptions = [
    {
      id: 'উভয় পকেট (বুক ও সাইড)',
      name: 'উভয় পকেট (বুক + সাইড)',
      desc: 'বুকের বাঁ পাশে পকেট এবং দুই পাশের ফাঁড়ায় ইন-সীম পকেট',
      svg: (
        <svg viewBox="0 0 100 90" className="w-full h-16">
          <path d="M30 15 L70 15 L75 85 L25 85 Z" fill="#f8fafc" stroke="#64748b" strokeWidth="2" />
          <line x1="50" y1="15" x2="50" y2="55" stroke="#3b82f6" strokeWidth="2" />
          <rect x="56" y="28" width="13" height="15" rx="1.5" fill="#dbeafe" stroke="#2563eb" strokeWidth="2" />
          <line x1="56" y1="31" x2="69" y2="31" stroke="#2563eb" strokeWidth="1.5" />
          <path d="M26 55 L26 72" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" />
          <path d="M74 55 L74 72" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" />
          <circle cx="26" cy="63" r="2" fill="#2563eb" />
          <circle cx="74" cy="63" r="2" fill="#2563eb" />
        </svg>
      ),
    },
    {
      id: 'বুকপকেট',
      name: 'শুধুমাত্র বুক পকেট',
      desc: 'শুধু বাম বুকের উপর একটি স্কয়ার/কার্ভড পকেট',
      svg: (
        <svg viewBox="0 0 100 90" className="w-full h-16">
          <path d="M30 15 L70 15 L75 85 L25 85 Z" fill="#f8fafc" stroke="#64748b" strokeWidth="2" />
          <line x1="50" y1="15" x2="50" y2="55" stroke="#64748b" strokeWidth="2" />
          <rect x="56" y="28" width="15" height="17" rx="2" fill="#fef3c7" stroke="#d97706" strokeWidth="2.5" />
          <line x1="56" y1="32" x2="71" y2="32" stroke="#d97706" strokeWidth="2" />
          <path d="M56 41 L63.5 45 L71 41" fill="none" stroke="#d97706" strokeWidth="1.5" />
        </svg>
      ),
    },
    {
      id: 'বগলে পকেট / ভিতরে পকেট',
      name: 'সাইড / বগলের পকেট',
      desc: 'দুই পাশে ভেতরের লুকানো পকেট (বুকে কোনো পকেট থাকবে না)',
      svg: (
        <svg viewBox="0 0 100 90" className="w-full h-16">
          <path d="M30 15 L70 15 L75 85 L25 85 Z" fill="#f8fafc" stroke="#64748b" strokeWidth="2" />
          <line x1="50" y1="15" x2="50" y2="55" stroke="#64748b" strokeWidth="2" />
          <path d="M26 50 L26 75" stroke="#16a34a" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M74 50 L74 75" stroke="#16a34a" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M26 53 C20 55, 20 70, 26 72" fill="#dcfce7" stroke="#16a34a" strokeWidth="1.5" strokeDasharray="2,2" />
          <path d="M74 53 C80 55, 80 70, 74 72" fill="#dcfce7" stroke="#16a34a" strokeWidth="1.5" strokeDasharray="2,2" />
        </svg>
      ),
    },
    {
      id: 'পকেট ছাড়া',
      name: 'পকেট ছাড়া (প্লেইন)',
      desc: 'বুকে বা সাইডে কোনো পকেট থাকবে না',
      svg: (
        <svg viewBox="0 0 100 90" className="w-full h-16">
          <path d="M30 15 L70 15 L75 85 L25 85 Z" fill="#f8fafc" stroke="#64748b" strokeWidth="2" />
          <line x1="50" y1="15" x2="50" y2="55" stroke="#64748b" strokeWidth="2" />
          <circle cx="50" cy="45" r="14" fill="none" stroke="#ef4444" strokeWidth="2.5" />
          <line x1="40" y1="35" x2="60" y2="55" stroke="#ef4444" strokeWidth="2.5" />
        </svg>
      ),
    },
  ];

  // 3. SLEEVE & CUFF DESIGNS WITH VISUAL SVGS
  const sleeveOptions = [
    {
      id: 'কপ্লিন হাতা',
      name: 'কপ্লিন / কাফ হাতা (Cuff)',
      desc: 'হাতার মুখে শক্ত পেস্টিং কাফ ও বোতামের ঘর',
      svg: (
        <svg viewBox="0 0 100 70" className="w-full h-14">
          <path d="M20 15 L75 15 L70 45 L25 45 Z" fill="#f1f5f9" stroke="#64748b" strokeWidth="2" />
          <rect x="68" y="12" width="18" height="36" rx="2" fill="#dbeafe" stroke="#2563eb" strokeWidth="2.5" />
          <circle cx="77" cy="24" r="2.5" fill="#1d4ed8" />
          <circle cx="77" cy="36" r="2.5" fill="#1d4ed8" />
          <line x1="52" y1="45" x2="68" y2="45" stroke="#2563eb" strokeWidth="2" />
        </svg>
      ),
    },
    {
      id: 'প্লেন হাতা',
      name: 'প্লেন হাতা (সাধারণ সোজা মুখ)',
      desc: 'কোনো কাফ বা বোতাম ছাড়া সাধারণ ভাঁজ করা খোলা মুখ',
      svg: (
        <svg viewBox="0 0 100 70" className="w-full h-14">
          <path d="M20 15 L80 15 L80 45 L25 45 Z" fill="#f1f5f9" stroke="#64748b" strokeWidth="2" />
          <line x1="80" y1="15" x2="80" y2="45" stroke="#10b981" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="75" y1="15" x2="75" y2="45" stroke="#10b981" strokeWidth="1.5" strokeDasharray="3,2" />
        </svg>
      ),
    },
    {
      id: 'শার্ট হাতা',
      name: 'শার্ট হাতা (প্লেট ও কাফ)',
      desc: 'শার্টের মতো ফাড়া প্লেট ও বোতাম কাফ',
      svg: (
        <svg viewBox="0 0 100 70" className="w-full h-14">
          <path d="M20 15 L75 15 L70 45 L25 45 Z" fill="#f1f5f9" stroke="#64748b" strokeWidth="2" />
          <line x1="55" y1="30" x2="70" y2="30" stroke="#f59e0b" strokeWidth="2" />
          <circle cx="62" cy="30" r="1.5" fill="#d97706" />
          <rect x="70" y="10" width="16" height="40" rx="2" fill="#fef3c7" stroke="#d97706" strokeWidth="2.5" />
          <circle cx="78" cy="23" r="2.5" fill="#b45309" />
          <circle cx="78" cy="37" r="2.5" fill="#b45309" />
        </svg>
      ),
    },
    {
      id: 'চেন হাতা',
      name: 'চেন হাতা (Zipper Cuff)',
      desc: 'হাতার মুখে জিপার বা চেন লাগানো (ওযু বা আধুনিক ফিট)',
      svg: (
        <svg viewBox="0 0 100 70" className="w-full h-14">
          <path d="M20 15 L75 15 L70 45 L25 45 Z" fill="#f1f5f9" stroke="#64748b" strokeWidth="2" />
          <rect x="70" y="13" width="14" height="34" rx="2" fill="#ede9fe" stroke="#8b5cf6" strokeWidth="2" />
          <line x1="77" y1="13" x2="77" y2="47" stroke="#7c3aed" strokeWidth="2.5" />
          <polygon points="74,25 80,25 78,32 76,32" fill="#6d28d9" />
        </svg>
      ),
    },
  ];

  // 4. GARMENT TYPES (SILHOUETTE GUIDE)
  const silhouetteOptions: { type: DressType; label: string; desc: string; iconSvg: React.ReactNode }[] = [
    {
      type: 'jubba',
      label: 'জুব্বা',
      desc: 'লং ফ্লোয়িং ঝুল, এরাবিয়ান স্ট্যান্ড কলার, দুই পাশে পকেট',
      iconSvg: (
        <svg viewBox="0 0 100 120" className="w-full h-20">
          <path d="M38 15 Q50 12 62 15 L82 32 L74 42 L65 35 L68 112 L32 112 L35 35 L26 42 L18 32 Z" fill="#eff6ff" stroke="#2563eb" strokeWidth="2" />
          <path d="M44 15 C44 8, 56 8, 56 15" fill="none" stroke="#2563eb" strokeWidth="2.5" />
          <line x1="50" y1="15" x2="50" y2="55" stroke="#2563eb" strokeWidth="2" />
        </svg>
      ),
    },
    {
      type: 'arabian',
      label: 'এরাবিয়ান জুব্বা',
      desc: 'লুজ ও রিল্যাক্সড অ্যারাবিক কাট, হাই কলার, রাজকীয় ঝুল',
      iconSvg: (
        <svg viewBox="0 0 100 120" className="w-full h-20">
          <path d="M37 14 Q50 11 63 14 L85 34 L76 43 L66 36 L72 114 L28 114 L34 36 L24 43 L15 34 Z" fill="#f0fdf4" stroke="#16a34a" strokeWidth="2" />
          <rect x="42" y="8" width="16" height="8" rx="2" fill="#bbf7d0" stroke="#16a34a" strokeWidth="1.5" />
          <line x1="50" y1="16" x2="50" y2="60" stroke="#16a34a" strokeWidth="2" />
        </svg>
      ),
    },
    {
      type: 'fara_punjabi',
      label: 'ফারা পাঞ্জাবি',
      desc: 'দুই পাশে কাটা ফারা (Slits), ক্লাসিক বাঙালি ঐতিহ্যবাহী কাট',
      iconSvg: (
        <svg viewBox="0 0 100 120" className="w-full h-20">
          <path d="M38 18 Q50 15 62 18 L80 34 L72 43 L64 36 L66 75 L67 108 L33 108 L34 75 L36 36 L28 43 L20 34 Z" fill="#fefce8" stroke="#ca8a04" strokeWidth="2" />
          <line x1="34" y1="75" x2="33" y2="108" stroke="#ef4444" strokeWidth="3" />
          <line x1="66" y1="75" x2="67" y2="108" stroke="#ef4444" strokeWidth="3" />
          <line x1="50" y1="18" x2="50" y2="52" stroke="#ca8a04" strokeWidth="2" />
        </svg>
      ),
    },
    {
      type: 'madani',
      label: 'মাদানী পাঞ্জাবি',
      desc: 'মাদানী কাট, লং স্ট্রেট বডি ও সুবিন্যস্ত কলার প্লেট',
      iconSvg: (
        <svg viewBox="0 0 100 120" className="w-full h-20">
          <path d="M38 16 Q50 14 62 16 L78 30 L71 38 L64 32 L64 110 L36 110 L36 32 L29 38 L22 30 Z" fill="#faf5ff" stroke="#9333ea" strokeWidth="2" />
          <line x1="50" y1="16" x2="50" y2="58" stroke="#9333ea" strokeWidth="2" />
        </svg>
      ),
    },
    {
      type: 'kabli_set',
      label: 'কাবলি সেট',
      desc: 'কার্ভড নিচের ঘের, ডাবল পকেট লুক ও ম্যাচিং পায়জামা',
      iconSvg: (
        <svg viewBox="0 0 100 120" className="w-full h-20">
          <path d="M36 18 Q50 15 64 18 L82 32 L74 41 L65 35 L67 85 Q50 98 33 85 L35 35 L26 41 L18 32 Z" fill="#fff1f2" stroke="#e11d48" strokeWidth="2" />
          <rect x="54" y="32" width="9" height="11" fill="#ffe4e6" stroke="#e11d48" strokeWidth="1" />
          <rect x="37" y="32" width="9" height="11" fill="#ffe4e6" stroke="#e11d48" strokeWidth="1" />
        </svg>
      ),
    },
    {
      type: 'koti',
      label: 'কটি / কোর্ট',
      desc: 'হাতাবিহীন ভিক্টোরিয়ান বা শেরওয়ানি কলার ভেস্ট / কটি',
      iconSvg: (
        <svg viewBox="0 0 100 120" className="w-full h-20">
          <path d="M35 15 L65 15 L68 28 L64 80 L36 80 L32 28 Z" fill="#f8fafc" stroke="#475569" strokeWidth="2" />
          <line x1="50" y1="15" x2="50" y2="80" stroke="#475569" strokeWidth="2" />
          <circle cx="50" cy="30" r="1.5" fill="#1e293b" />
          <circle cx="50" cy="45" r="1.5" fill="#1e293b" />
          <circle cx="50" cy="60" r="1.5" fill="#1e293b" />
        </svg>
      ),
    },
    {
      type: 'pant_pajama',
      label: 'প্যান্ট কাটিং পায়জামা',
      desc: 'প্যান্টের মতো বেল্ট, হাই ও ন্যারো মুহুরী কাটিং',
      iconSvg: (
        <svg viewBox="0 0 100 120" className="w-full h-20">
          <path d="M30 15 L70 15 L66 110 L54 110 L50 48 L46 110 L34 110 Z" fill="#f0f9ff" stroke="#0284c7" strokeWidth="2" />
          <line x1="30" y1="23" x2="70" y2="23" stroke="#0284c7" strokeWidth="1.5" />
        </svg>
      ),
    },
    {
      type: 'shirt',
      label: 'শার্ট',
      desc: 'টার্ন ডাউন কলার, রাউন্ডেড বটম হেম, বোতাম প্লেট',
      iconSvg: (
        <svg viewBox="0 0 100 120" className="w-full h-20">
          <path d="M35 22 L65 22 L82 38 L74 47 L65 40 L65 85 Q50 92 35 85 L35 40 L26 47 L18 38 Z" fill="#f8fafc" stroke="#334155" strokeWidth="2" />
          <path d="M35 22 L28 32 L46 27 L50 22 L54 27 L72 32 L65 22 Z" fill="#e2e8f0" stroke="#334155" strokeWidth="1.5" />
          <line x1="50" y1="22" x2="50" y2="87" stroke="#334155" strokeWidth="1.5" />
        </svg>
      ),
    },
  ];

  // 5. ZIPPER & BUTTONS GUIDE
  const zipperAndButtonOptions = [
    {
      id: 'পকেটে চেন',
      type: 'zipperStyle',
      name: 'পকেটে চেন (Zipper Pocket)',
      desc: 'পকেটে জরুরি জিনিস ও টাকা নিরাপদে রাখার জিপার',
      icon: '🔒',
    },
    {
      id: 'চেন ছাড়া',
      type: 'zipperStyle',
      name: 'চেন ছাড়া (সাধারণ খোলা পকেট)',
      desc: 'কোনো চেন থাকবে না, নরমাল পকেট খোলা মুখ',
      icon: '🔓',
    },
    {
      id: 'টিপবোতাম',
      type: 'buttonStyle',
      name: 'টিপবোতাম (Snap Buttons)',
      desc: 'ভেতরে লুকানো টিপবোতাম, সামনে মসৃণ ও স্মার্ট লুক',
      icon: '🔘',
    },
    {
      id: 'স্পেশাল বোতাম',
      type: 'buttonStyle',
      name: 'স্পেশাল মেটাল / শো বোতাম',
      desc: 'ডিজাইনার মেটালিক বা এন্টিক স্টাইলিশ শো বোতাম',
      icon: '✨',
    },
    {
      id: 'ম্যাচিং সাধারণ বোতাম',
      type: 'buttonStyle',
      name: 'ম্যাচিং সাধারণ বোতাম',
      desc: 'কাপড়ের রঙের সাথে ম্যাচিং করা ৪-ছিদ্রের সুতি বোতাম',
      icon: '⚪',
    },
  ];

  const currentDressLabel = DRESS_TYPE_LABELS[dressType] || dressType;
  const currentCollar = styleDetails.collarStyle || 'শেরওয়ানি কলার';
  const currentPocket = styleDetails.pocketStyle || 'উভয় পকেট (বুক ও সাইড)';
  const currentSleeve = styleDetails.sleeveStyle || 'প্লেন হাতা';
  const currentZipper = styleDetails.zipperStyle || 'পকেটে চেন';

  // Render media for an option (either custom photo or default SVG)
  const renderOptionMedia = (
    key: string,
    label: string,
    defaultSvg: React.ReactNode,
    heightClass = 'h-14 sm:h-16'
  ) => {
    const customImg = customImages[key];

    return (
      <div className="relative group/media w-full">
        {/* Media Content */}
        <div
          className={`w-full ${heightClass} rounded-lg flex items-center justify-center overflow-hidden bg-slate-50 border border-slate-100 relative`}
        >
          {customImg ? (
            <img
              src={customImg}
              alt={label}
              className="w-full h-full object-cover rounded-lg"
              loading="lazy"
            />
          ) : (
            defaultSvg
          )}

          {/* Custom Photo Badge */}
          {customImg && (
            <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-slate-900/80 text-amber-300 text-[9px] font-bold backdrop-blur-xs flex items-center gap-1 shadow-xs">
              <Camera className="w-2.5 h-2.5" />
              <span>বাস্তব ছবি</span>
            </span>
          )}
        </div>

        {/* Edit / Change Image Button (Hover or Always available) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openEditModal(key, label, defaultSvg);
          }}
          className="absolute top-1 right-1 p-1 rounded-md bg-white/95 hover:bg-amber-100 text-slate-700 hover:text-amber-900 border border-slate-200 shadow-xs transition-all cursor-pointer opacity-80 group-hover/media:opacity-100 hover:scale-110"
          title="এই ডিজাইনের ছবি পরিবর্তন বা নতুন ছবি আপলোড করুন"
        >
          <Camera className="w-3 h-3 text-amber-600" />
        </button>
      </div>
    );
  };

  return (
    <div className="bg-gradient-to-br from-amber-50/70 via-white to-slate-50 border-2 border-amber-300/80 rounded-2xl p-3 sm:p-4 shadow-sm my-3 transition-all relative">
      {/* Header Bar with Tailor Help Badge & Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/70 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-xl bg-amber-500 text-slate-950 shadow-xs">
            <Scissors className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-xs sm:text-sm font-black text-slate-900 font-['Hind_Siliguri',sans-serif]">
                কারিগর ভিজ্যুয়াল ডিজাইন গাইডবক্স (ছবি দেখে ডিজাইন নির্বাচন)
              </h4>
              <span className="hidden sm:inline-block px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">
                নিরক্ষর কারিগরদের সহজ সহায়ক
              </span>
            </div>
            <p className="text-[11px] text-slate-600 font-medium mt-0.5 flex items-center gap-1.5 flex-wrap">
              <span>যেকোনো ছবির ওপর ক্লিক করলে ডিজাইন নির্বাচন হবে।</span>
              <span className="text-amber-800 font-bold bg-amber-100/80 px-1.5 py-0.2 rounded border border-amber-300 inline-flex items-center gap-1">
                <Camera className="w-3 h-3 text-amber-700" />
                ক্যামেরা আইকনে ক্লিক করে নিজের ওয়ার্কশপের ছবি যুক্ত করতে পারেন
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-amber-100/70 text-slate-700 border border-amber-300 text-xs font-bold cursor-pointer transition"
          >
            <span>{isExpanded ? 'গাইড ছোট করুন' : 'গাইড বড় করুন'}</span>
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* COMPACT SUMMARY STRIP (Always visible for quick glance) */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-3 py-2 text-xs border-b border-slate-200/80 bg-white/70 px-2 rounded-xl mt-2">
        <span className="text-[11px] font-bold text-slate-500">বর্তমানে নির্বাচিত:</span>
        <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 font-bold border border-blue-300 flex items-center gap-1">
          <span>পোশাক:</span>
          <strong>{currentDressLabel}</strong>
        </span>
        {!isLower && (
          <>
            <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold border border-emerald-300">
              কলার: {currentCollar}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 font-bold border border-amber-300">
              পকেট: {currentPocket}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800 font-bold border border-indigo-300">
              হাতা: {currentSleeve}
            </span>
          </>
        )}
        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 font-bold border border-slate-300">
          চেন: {currentZipper}
        </span>
      </div>

      {/* EXPANDED VISUAL GALLERY */}
      {isExpanded && (
        <div className="mt-3 space-y-3">
          {/* Navigation Tabs */}
          <div className="flex flex-wrap gap-1.5 bg-slate-100/90 p-1.5 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setActiveTab('silhouette')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'silhouette'
                  ? 'bg-white text-blue-700 shadow-2xs border border-blue-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>পোশাকের ধরন ও কাট</span>
            </button>

            {!isLower && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab('collar')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'collar'
                      ? 'bg-white text-blue-700 shadow-2xs border border-blue-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>কলার নকশা</span>
                  <span className="text-[10px] bg-blue-100 text-blue-800 px-1.5 rounded-full font-bold">
                    {collarOptions.length}টি
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('pocket')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'pocket'
                      ? 'bg-white text-blue-700 shadow-2xs border border-blue-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>পকেট নকশা</span>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 rounded-full font-bold">
                    {pocketOptions.length}টি
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('sleeve')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'sleeve'
                      ? 'bg-white text-blue-700 shadow-2xs border border-blue-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>হাতা ও কাফ</span>
                  <span className="text-[10px] bg-indigo-100 text-indigo-800 px-1.5 rounded-full font-bold">
                    {sleeveOptions.length}টি
                  </span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setActiveTab('zipper_button')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'zipper_button'
                  ? 'bg-white text-blue-700 shadow-2xs border border-blue-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>চেন ও বোতাম</span>
            </button>
          </div>

          {/* TAB 1: SILHOUETTE (পোশাকের ধরন ও কাট) */}
          {activeTab === 'silhouette' && (
            <div>
              <p className="text-xs text-slate-600 mb-2 font-medium flex items-center justify-between">
                <span>পোশাকের সিলুয়েট ও কাটিং ধরন নির্বাচন করুন (ছবি দেখে বুঝতে সুবিধা হবে):</span>
                <span className="text-[11px] text-amber-700 font-bold">
                  📸 ছবি এডিটের জন্য কার্ডের ক্যামেরায় ক্লিক করুন
                </span>
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {silhouetteOptions.map((item) => {
                  const isSelected = dressType === item.type;
                  return (
                    <div
                      key={item.type}
                      onClick={() => onSelectDressType && onSelectDressType(item.type)}
                      className={`p-2.5 rounded-xl text-left border-2 transition-all flex flex-col justify-between cursor-pointer ${
                        isSelected
                          ? 'bg-blue-50/90 border-blue-600 shadow-md ring-2 ring-blue-200'
                          : 'bg-white hover:bg-slate-50 border-slate-200 hover:border-slate-300 shadow-2xs'
                      }`}
                    >
                      <div className="mb-2">
                        {renderOptionMedia(item.type, item.label, item.iconSvg, 'h-20')}
                      </div>
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900">{item.label}</span>
                          {isSelected && (
                            <span className="p-0.5 rounded-full bg-blue-600 text-white">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-500 mt-1 line-clamp-2 leading-tight">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: COLLARS (কলার নকশা) */}
          {activeTab === 'collar' && !isLower && (
            <div>
              <p className="text-xs text-slate-600 mb-2 font-medium flex items-center justify-between">
                <span>পছন্দের কলারের ছবির ওপর ক্লিক করে সরাসরি নির্বাচন করুন:</span>
                <span className="text-[11px] text-amber-700 font-bold">
                  📸 নিজস্ব কলারের ছবি আপলোড করতে পারেন
                </span>
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {collarOptions.map((c) => {
                  const isSelected = (styleDetails.collarStyle || 'শেরওয়ানি কলার') === c.id;
                  return (
                    <div
                      key={c.id}
                      onClick={() => onSelectStyle('collarStyle', c.id)}
                      className={`p-2 rounded-xl text-left border-2 transition-all flex flex-col justify-between cursor-pointer ${
                        isSelected
                          ? 'bg-blue-50/90 border-blue-600 shadow-md ring-2 ring-blue-200'
                          : 'bg-white hover:bg-slate-50 border-slate-200 hover:border-slate-300 shadow-2xs'
                      }`}
                    >
                      <div className="mb-1.5">
                        {renderOptionMedia(c.id, c.name, c.svg, 'h-16')}
                      </div>
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-slate-900 leading-tight">{c.name}</span>
                          {isSelected && (
                            <span className="p-0.5 rounded-full bg-blue-600 text-white shrink-0 ml-1">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                        <p className="text-[9px] text-slate-500 mt-0.5 leading-tight">
                          {c.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: POCKETS (পকেট নকশা) */}
          {activeTab === 'pocket' && !isLower && (
            <div>
              <p className="text-xs text-slate-600 mb-2 font-medium flex items-center justify-between">
                <span>পকেটের অবস্থান ও ধরন নির্বাচন করুন (বুক বা সাইড পকেট):</span>
                <span className="text-[11px] text-amber-700 font-bold">
                  📸 পকেটের ছবি এডিট অপশন সক্রিয়
                </span>
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {pocketOptions.map((p) => {
                  const isSelected = (styleDetails.pocketStyle || 'উভয় পকেট (বুক ও সাইড)') === p.id;
                  return (
                    <div
                      key={p.id}
                      onClick={() => onSelectStyle('pocketStyle', p.id)}
                      className={`p-2.5 rounded-xl text-left border-2 transition-all flex flex-col justify-between cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-50/90 border-emerald-600 shadow-md ring-2 ring-emerald-200'
                          : 'bg-white hover:bg-slate-50 border-slate-200 hover:border-slate-300 shadow-2xs'
                      }`}
                    >
                      <div className="mb-1.5">
                        {renderOptionMedia(p.id, p.name, p.svg, 'h-18')}
                      </div>
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900 leading-tight">{p.name}</span>
                          {isSelected && (
                            <span className="p-0.5 rounded-full bg-emerald-600 text-white shrink-0 ml-1">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-500 mt-0.5 leading-tight">
                          {p.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: SLEEVES (হাতা ও কাফ) */}
          {activeTab === 'sleeve' && !isLower && (
            <div>
              <p className="text-xs text-slate-600 mb-2 font-medium flex items-center justify-between">
                <span>হাতার মুখ ও কাফ ফিনিশিং নির্বাচন করুন:</span>
                <span className="text-[11px] text-amber-700 font-bold">
                  📸 কাফ ও হাতার আসল ছবি যুক্ত করুন
                </span>
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {sleeveOptions.map((s) => {
                  const isSelected = (styleDetails.sleeveStyle || 'প্লেন হাতা') === s.id;
                  return (
                    <div
                      key={s.id}
                      onClick={() => onSelectStyle('sleeveStyle', s.id)}
                      className={`p-2.5 rounded-xl text-left border-2 transition-all flex flex-col justify-between cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-50/90 border-indigo-600 shadow-md ring-2 ring-indigo-200'
                          : 'bg-white hover:bg-slate-50 border-slate-200 hover:border-slate-300 shadow-2xs'
                      }`}
                    >
                      <div className="mb-1.5">
                        {renderOptionMedia(s.id, s.name, s.svg, 'h-16')}
                      </div>
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900 leading-tight">{s.name}</span>
                          {isSelected && (
                            <span className="p-0.5 rounded-full bg-indigo-600 text-white shrink-0 ml-1">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-500 mt-0.5 leading-tight">
                          {s.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 5: ZIPPER & BUTTONS */}
          {activeTab === 'zipper_button' && (
            <div>
              <p className="text-xs text-slate-600 mb-2 font-medium">
                চেন ও বোতামের ধরন নির্বাচন করুন:
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                {zipperAndButtonOptions.map((zb) => {
                  const isSelected =
                    zb.type === 'zipperStyle'
                      ? (styleDetails.zipperStyle || 'পকেটে চেন') === zb.id
                      : (styleDetails.buttonStyle || 'ম্যাচিং সাধারণ বোতাম') === zb.id;

                  return (
                    <div
                      key={zb.id}
                      onClick={() => {
                        if (zb.type === 'zipperStyle') {
                          onSelectStyle('zipperStyle', zb.id);
                        } else {
                          onSelectStyle('buttonStyle', zb.id);
                        }
                      }}
                      className={`p-2.5 rounded-xl text-left border-2 transition-all flex flex-col justify-between cursor-pointer ${
                        isSelected
                          ? 'bg-amber-50/90 border-amber-600 shadow-md ring-2 ring-amber-200'
                          : 'bg-white hover:bg-slate-50 border-slate-200 hover:border-slate-300 shadow-2xs'
                      }`}
                    >
                      <div className="mb-1.5">
                        {renderOptionMedia(
                          zb.id,
                          zb.name,
                          <div className="text-3xl flex items-center justify-center h-full">{zb.icon}</div>,
                          'h-14'
                        )}
                      </div>
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900 leading-tight">{zb.name}</span>
                          {isSelected && (
                            <span className="p-0.5 rounded-full bg-amber-600 text-white shrink-0 ml-1">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-500 mt-0.5 leading-tight">
                          {zb.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL: EDIT / UPLOAD CUSTOM IMAGE */}
      <AnimatePresence>
        {editingTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto"
            onClick={(e) => {
              if (e.target === e.currentTarget) setEditingTarget(null);
            }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 14 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 14 }}
              className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-4 sm:p-5 text-slate-900"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
                <div className="flex items-center gap-2">
                  <span className="p-2 rounded-xl bg-amber-100 text-amber-800">
                    <Camera className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="font-bold text-sm sm:text-base text-slate-900">
                      ডিজাইন ছবি পরিবর্তন / এডিট
                    </h3>
                    <p className="text-xs text-slate-500">{editingTarget.label}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingTarget(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Current Preview Box */}
              <div className="mb-4 text-center">
                <span className="text-[11px] font-bold text-slate-500 block mb-1.5">
                  বর্তমান ছবির প্রিভিউ:
                </span>
                <div className="w-full h-44 rounded-xl bg-slate-50 border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden p-2 relative">
                  {tempImageUrl ? (
                    <img
                      src={tempImageUrl}
                      alt="Preview"
                      className="w-full h-full object-contain rounded-lg"
                    />
                  ) : editingTarget.defaultSvg ? (
                    <div className="w-full h-32 flex items-center justify-center">
                      {editingTarget.defaultSvg}
                    </div>
                  ) : (
                    <div className="text-slate-400 text-xs flex flex-col items-center gap-1">
                      <ImageIcon className="w-8 h-8 opacity-50" />
                      <span>কোনো ছবি যুক্ত করা নেই (ডিফল্ট আর্ট)</span>
                    </div>
                  )}

                  {tempImageUrl && (
                    <span className="absolute top-2 right-2 bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-md shadow-xs flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>ছবি প্রস্তুত</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Upload Controls */}
              <div className="space-y-3">
                {/* 1. Device File / Mobile Camera Upload */}
                <div>
                  <label className="text-xs font-bold text-slate-800 block mb-1">
                    ১. মোবাইল ক্যামেরা দিয়ে ছবি তুলুন বা গ্যালারি থেকে সিলেক্ট করুন:
                  </label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="design-image-file-input"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isCompressing}
                    className="w-full py-2.5 px-3 rounded-xl border-2 border-blue-500/80 bg-blue-50/60 hover:bg-blue-100 text-blue-800 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
                  >
                    <Upload className="w-4 h-4 text-blue-600" />
                    <span>
                      {isCompressing
                        ? 'ছবি প্রস্তুত হচ্ছে...'
                        : 'ডিভাইস বা ক্যামেরা থেকে ছবি আপলোড করুন'}
                    </span>
                  </button>
                  <p className="text-[10px] text-slate-500 mt-1">
                    টিপস: যেকোনো বড় ছবি স্বয়ংক্রিয়ভাবে অপ্টিমাইজ হয়ে অফলাইনে সেভ থাকবে।
                  </p>
                </div>

                {/* 2. Direct Web URL */}
                <div>
                  <label className="text-xs font-bold text-slate-800 block mb-1">
                    ২. অথবা ছবির অনলাইন লিঙ্ক (Image URL) দিন:
                  </label>
                  <input
                    type="url"
                    value={tempImageUrl.startsWith('data:') ? '' : tempImageUrl}
                    onChange={(e) => setTempImageUrl(e.target.value)}
                    placeholder="https://example.com/collar-photo.jpg"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between gap-2 mt-5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleResetToDefault}
                  className="flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 text-xs font-bold transition cursor-pointer"
                  title="কাস্টম ছবি মুছে আগের ভেক্টর চিত্রে ফিরে যান"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>ডিফল্ট চিত্রে ফিরুন</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingTarget(null)}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-bold transition cursor-pointer"
                  >
                    বাতিল
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveEdit}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition cursor-pointer flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>ছবি সংরক্ষণ করুন</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
