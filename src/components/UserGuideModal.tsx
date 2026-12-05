import React, { useState } from 'react';
import { 
  BookOpen, 
  X, 
  Wifi, 
  WifiOff, 
  Zap, 
  ShieldCheck, 
  AlertTriangle, 
  Scissors, 
  Download, 
  Search, 
  CheckCircle2, 
  HelpCircle,
  Smartphone,
  HardDrive,
  Printer,
  ChevronRight,
  Trash2,
  Palette,
  CreditCard
} from 'lucide-react';

interface UserGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type GuideTab = 'all' | 'pwa_app' | 'offline_online' | 'orders_flow' | 'delete_policy' | 'print_blueprint' | 'security' | 'donts' | 'karigor';

export const UserGuideModal: React.FC<UserGuideModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<GuideTab>('all');
  const [searchQuery, setSearchQuery] = useState('');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
      <div 
        className="bg-white border border-slate-200 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
      >
        {/* Modal Header */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-blue-600/30 border border-blue-400/40 text-blue-300 shadow-inner shrink-0">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black tracking-tight font-['Hind_Siliguri',sans-serif]">
                  আই.ভি টেইলার্স - ডিজিটাল ব্যবহারবিধি ও নির্দেশিকা
                </h2>
                <span className="hidden sm:inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  সর্বশেষ আপডেট
                </span>
              </div>
              <p className="text-xs text-blue-200/80 mt-0.5">
                সহজ, নির্ভুল ও দ্রুত টেইলারিং দোকান পরিচালনার পূর্ণাঙ্গ গাইডবুক
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition cursor-pointer"
            title="বন্ধ করুন"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search and Category Filter Nav */}
        <div className="p-3 sm:p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row gap-3 items-center justify-between">
          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 scrollbar-none">
            {[
              { id: 'all', label: 'সব বিষয়', icon: HelpCircle },
              { id: 'pwa_app', label: '📱 অ্যাপ ব্যবহার', icon: Smartphone },
              { id: 'offline_online', label: '১. অনলাইন ও অফলাইন', icon: Wifi },
              { id: 'orders_flow', label: '২. অর্ডার তালিকা ও অবস্থান', icon: Zap },
              { id: 'delete_policy', label: '৩. মোছার নিয়ম ও নীতি', icon: Trash2 },
              { id: 'print_blueprint', label: '৪. ৩-অংশ A4 ও ব্লুপ্রিন্ট', icon: Printer },
              { id: 'security', label: '৫. ডেটা নিরাপত্তা ও ব্যাকআপ', icon: ShieldCheck },
              { id: 'donts', label: '৬. যা করা নিষেধ ⚠️', icon: AlertTriangle },
              { id: 'karigor', label: '৭. কারিগর হিসাব', icon: Scissors },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as GuideTab)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Search Bar */}
          <div className="relative w-full sm:w-60 shrink-0">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="নির্দেশিকা খুঁজুন..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-500 shadow-2xs"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">

          {/* SECTION 0: PWA APP USAGE (NEW FEATURE REQUEST) */}
          {(activeTab === 'all' || activeTab === 'pwa_app') && (
            <div className="bg-gradient-to-br from-emerald-50/60 to-teal-50/60 border border-emerald-300 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5 text-emerald-800 border-b border-emerald-200 pb-3">
                <div className="p-2 rounded-xl bg-emerald-600 text-white shadow-xs">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    মোবাইল ও কম্পিউটারে অ্যাপ হিসেবে ব্যবহার করার নিয়ম (PWA App Installation)
                  </h3>
                  <p className="text-xs text-emerald-800 font-medium">
                    ব্রাউজার ছাড়াই আসল সফটওয়্যারের মতো ফুল স্ক্রিনে ব্যবহার করুন
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                {/* Android Phone */}
                <div className="p-4 rounded-xl bg-white border border-emerald-200 space-y-2 shadow-2xs">
                  <div className="flex items-center gap-2 font-bold text-emerald-950 text-sm">
                    <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs flex items-center justify-center">১</span>
                    <span>অ্যান্ড্রয়েড ফোন:</span>
                  </div>
                  <ul className="space-y-1.5 list-disc list-inside text-slate-700">
                    <li>Google Chrome ব্রাউজারের উপরে ডানদিকের <strong>তিনটি ডট মেনু (⋮)</strong>-তে চাপুন।</li>
                    <li><strong>"Install app"</strong> বা <strong>"Add to Home screen" (হোম স্ক্রিনে যোগ করুন)</strong> নির্বাচন করুন।</li>
                    <li>ফোনের মূল অ্যাপস তালিকায় আই.ভি টেইলার্স আইকন চলে আসবে।</li>
                  </ul>
                </div>

                {/* iPhone / iPad */}
                <div className="p-4 rounded-xl bg-white border border-blue-200 space-y-2 shadow-2xs">
                  <div className="flex items-center gap-2 font-bold text-blue-950 text-sm">
                    <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center">২</span>
                    <span>আইফোন / আইপ্যাড:</span>
                  </div>
                  <ul className="space-y-1.5 list-disc list-inside text-slate-700">
                    <li>Safari ব্রাউজারের নিচে থাকা <strong>Share (শেয়ার / তীরচিহ্নযুক্ত বক্স)</strong> চাপুন।</li>
                    <li>স্ক্রল করে <strong>"Add to Home Screen" (হোম স্ক্রিনে যোগ করুন)</strong> সিলেক্ট করুন।</li>
                    <li>উপরে <strong>"Add"</strong> চাপলেই ফোনের হোম স্ক্রিনে অ্যাপ আইকন তৈরি হয়ে যাবে।</li>
                  </ul>
                </div>

                {/* Windows PC / Laptop */}
                <div className="p-4 rounded-xl bg-white border border-slate-300 space-y-2 shadow-2xs">
                  <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                    <span className="w-6 h-6 rounded-full bg-slate-800 text-white text-xs flex items-center justify-center">৩</span>
                    <span>উইন্ডোজ ডেস্কটপ / ল্যাপটপ:</span>
                  </div>
                  <ul className="space-y-1.5 list-disc list-inside text-slate-700">
                    <li>Chrome বা Edge ব্রাউজারের অ্যাড্রেস বারের ডানপাশে <strong>ইনস্টল (Install / ⊕)</strong> আইকনে ক্লিক করুন।</li>
                    <li>এটি সরাসরি আপনার কম্পিউটারের ডেস্কটপ ও Start Menu-তে সফটওয়্যার হিসেবে সেভ হবে।</li>
                    <li>ডাবল-ক্লিক করলেই ব্রাউজারের ফ্রেম ছাড়াই ফুল-উইন্ডোতে ওপেন হবে।</li>
                  </ul>
                </div>
              </div>

              <div className="p-3 bg-white rounded-xl border border-emerald-200 text-xs text-emerald-950 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  <strong>অ্যাপ মোডের সবচেয়ে বড় সুবিধা:</strong> ইন্টারনেট সংযোগ না থাকলেও এটি দ্রুত লোড হবে এবং দোকানের সমস্ত কাস্টমার, অর্ডার ও পরিমাপ নিরাপদভাবে সংরক্ষণ করা যাবে।
                </span>
              </div>
            </div>
          )}

          {/* SECTION 1: Online & Offline Usage */}
          {(activeTab === 'all' || activeTab === 'offline_online') && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5 text-blue-700 border-b border-slate-100 pb-3">
                <div className="p-2 rounded-xl bg-blue-50 border border-blue-200 text-blue-700">
                  <Wifi className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    ১. অনলাইন ও অফলাইন ব্যবহারবিধি (Online & Offline Capabilities)
                  </h3>
                  <p className="text-xs text-slate-500">
                    ইন্টারনেট থাকুক বা না থাকুক, সবসময় নিরবচ্ছিন্ন কাজ নিশ্চিত করার কৌশল
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs leading-relaxed text-slate-700">
                <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-emerald-900 text-sm">
                    <WifiOff className="w-4 h-4 text-emerald-700" />
                    <span>ইন্টারনেট ছাড়া সম্পূর্ণ অফলাইনে কাজ:</span>
                  </div>
                  <ul className="space-y-1.5 list-disc list-inside text-slate-700">
                    <li>দোকানে ব্রডব্যান্ড বা নেট না থাকলেও নতুন কাস্টমার যুক্ত করা যাবে।</li>
                    <li>অর্ডারের কাপড়ের মাপ (পাঞ্জাবি, পায়জামা, শার্ট, প্যান্ট, কোটি) সেভ হবে এবং ক্যাশ মেমো প্রিন্ট হবে।</li>
                    <li>সমস্ত ডেটা তাৎক্ষণিকভাবে আপনার কম্পিউটারের লোকাল স্টোরেজে সুরক্ষিত থাকবে।</li>
                  </ul>
                </div>

                <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-blue-900 text-sm">
                    <Smartphone className="w-4 h-4 text-blue-700" />
                    <span>ইন্টারনেট থাকলে বাড়তি সুবিধা:</span>
                  </div>
                  <ul className="space-y-1.5 list-disc list-inside text-slate-700">
                    <li>কাস্টমারের মোবাইলে সরাসরি WhatsApp বা SMS পাঠিয়ে তৈরি পোশাকের তাগাদা দেওয়া যাবে।</li>
                    <li>বকেয়া টাকার তাগাদা স্বয়ংক্রিয় বাংলা মেসেজে পাঠানো যাবে।</li>
                    <li>মোবাইল ও পিসিতে একই সাথে সংযুক্ত থাকা যাবে।</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 2: Customer Orders & Status Progression */}
          {(activeTab === 'all' || activeTab === 'orders_flow') && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5 text-indigo-700 border-b border-slate-100 pb-3">
                <div className="p-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700">
                  <Zap className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    ২. অর্ডার তালিকা ও অর্ডারের অবস্থান নির্ধারণ (Order Flow & Statuses)
                  </h3>
                  <p className="text-xs text-slate-500">
                    সকল অর্ডারের পূর্ণাঙ্গ তালিকা ও কাজের ধাপ অনুযায়ী অবস্থান নির্ধারণের নিয়ম
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
                <div className="p-3.5 bg-indigo-50/50 rounded-xl border border-indigo-200 space-y-1.5">
                  <h4 className="font-bold text-indigo-950 text-sm flex items-center gap-1.5">
                    <span>১. অর্ডার তালিকা শিট:</span>
                  </h4>
                  <p>
                    এই শিটে <strong>সকল চলমান, প্রস্তুত ও ডেলিভারি হওয়া অর্ডারের তালিকা</strong> ফিল্টার ও কালার কোডিং সহ দেখতে পাবেন।
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <h4 className="font-bold text-slate-900 text-xs">কাজের ধাপ বা অবস্থান পরিবর্তন:</h4>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                    <span className="px-2.5 py-1 rounded-lg bg-sky-100 text-sky-800 border border-sky-300">১. অর্ডার গ্রহণ</span>
                    <span>➔</span>
                    <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 border border-amber-300">২. কাটিং চলছে</span>
                    <span>➔</span>
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-100 text-indigo-900 border border-indigo-300">৩. সেলাই চলছে</span>
                    <span>➔</span>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-300">৪. পোশাক প্রস্তুত</span>
                    <span>➔</span>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-200 text-slate-800 border border-slate-400">৫. ডেলিভারি সম্পন্ন</span>
                  </div>
                  <p className="text-slate-600 mt-1">
                    কার্ডের ড্রপডাউন থেকে স্ট্যাটাস পরিবর্তন করলেই তাৎক্ষণিকভাবে অর্ডারের অবস্থান আপডেট হবে।
                  </p>
                </div>

                {/* Due Payment Modal on Delivery */}
                <div className="p-3.5 bg-rose-50/50 rounded-xl border border-rose-200 space-y-1 text-rose-950">
                  <h4 className="font-bold text-xs flex items-center gap-1.5 text-rose-900">
                    <CreditCard className="w-4 h-4 text-rose-600" />
                    <span>ডেলিভারির সময় বকেয়া পরিশোধ পপআপ:</span>
                  </h4>
                  <p>
                    কোনো অর্ডারে যদি বকেয়া টাকা থাকে এবং আপনি অবস্থান <strong>'ডেলিভারি সম্পন্ন'</strong> সিলেক্ট করেন, তবে স্বয়ংক্রিয়ভাবে <strong>'বকেয়া টাকা পরিশোধের পপআপ'</strong> আসবে। সেখানে বকেয়া টাকা জমা নিয়ে অর্ডার ডেলিভারি নিশ্চিত করতে পারবেন।
                  </p>
                </div>

                {/* Dhak / Upper Body Measurements */}
                <div className="p-3.5 bg-amber-50/60 rounded-xl border border-amber-300 space-y-1.5 text-amber-950">
                  <h4 className="font-bold text-xs flex items-center gap-1.5 text-amber-900">
                    <Scissors className="w-4 h-4 text-amber-700" />
                    <span>ঢাকের পরিমাপ (জুব্বা, এরাবিয়ান, ফারা পাঞ্জাবি, মাদানী, শার্ট, কটি, কোট, ফতুয়া, কাবলি):</span>
                  </h4>
                  <p className="text-[11px] leading-relaxed">
                    এই পোশাকগুলোর জন্য মাপের ঘরে ৯টি মূল মাপ রয়েছে: <strong>লম্বা, বুক, বুকের লুজ, ঘের, পুট, হাতা, কপ (কাফ), কলার, কলার লুজ</strong>। পাশাপাশি প্রয়োজন অনুযায়ী পেট/কোমর, হিপ এবং বগল ইনপুট করা যায়।
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 3: Delete Policy & Color Coding */}
          {(activeTab === 'all' || activeTab === 'delete_policy') && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5 text-rose-700 border-b border-slate-100 pb-3">
                <div className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    ৩. কাস্টমার ও অর্ডার মোছার নীতি এবং কালার কোডিং (Delete Rules & Color Coding)
                  </h3>
                  <p className="text-xs text-slate-500">
                    হিসাব সুরক্ষা নিশ্চিত করতে ডিলিট অপশনের শর্ত এবং রঙ নির্দেশিকা
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                    <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                      <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                      <span>কাস্টমার ডিলিট ও সতর্কতা পপআপ:</span>
                    </h4>
                    <p className="text-slate-600">
                      কাস্টমার ডিরেক্টরি শিটে প্রতিটি কাস্টমারের কার্ডে <strong>'এডিট'</strong> বাটনের পাশাপাশি <strong>'মুছুন' (ডিলিট)</strong> বাটন রয়েছে। ভুলবশত ক্লিক হওয়া ঠেকাতে ডিলিটে চাপলে বিস্তারিত তথ্যসহ <strong>সতর্কতামূলক পপআপ</strong> আসবে।
                    </p>
                  </div>

                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                    <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>ডেলিভারি হওয়া অর্ডার মোছার নিষেধাজ্ঞা:</span>
                    </h4>
                    <p className="text-slate-600">
                      <strong>যে কাস্টমারের পণ্য ডেলিভারি হয়ে গেছে, সেই অর্ডার মুছে ফেলার অপশন থাকবে না</strong> (আর্থিক অডিট ও কাস্টমার ইতিহাসের সুরক্ষার্থে)। তবে তাদের <strong>এডিট / ভিউ</strong> করার অপশন সবসময় থাকবে।
                    </p>
                  </div>
                </div>

                {/* Color Coding Section */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                    <Palette className="w-4 h-4 text-violet-600" />
                    <span>৩. অর্ডার তালিকায় শুরু থেকে শেষ পর্যন্ত কালার কোডিং:</span>
                  </h4>
                  <p className="text-slate-600">
                    ৩. অর্ডার তালিকায় শুরু থেকে শেষ পর্যন্ত যতগুলো অর্ডার গ্রহণ করা হয়েছে সবগুলোর পূর্ণাঙ্গ রেকর্ড থাকবে। তবে অবস্থানভেদে আলাদা আলাদা কালারে প্রদর্শিত হবে:
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 font-semibold text-[11px]">
                    <div className="p-2 rounded-lg bg-sky-50 border border-sky-300 text-sky-800">
                      • অর্ডার গ্রহণ: <span className="font-bold">আকাশি থিম</span>
                    </div>
                    <div className="p-2 rounded-lg bg-amber-50 border border-amber-300 text-amber-900">
                      • কাটিং চলছে: <span className="font-bold">হলুদ/অ্যাম্বার থিম</span>
                    </div>
                    <div className="p-2 rounded-lg bg-indigo-50 border border-indigo-300 text-indigo-900">
                      • সেলাই চলছে: <span className="font-bold">ইন্ডিগো থিম</span>
                    </div>
                    <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-300 text-emerald-900">
                      • প্রস্তুত: <span className="font-bold">পান্না সবুজ থিম</span>
                    </div>
                    <div className="p-2 rounded-lg bg-slate-100 border border-slate-400 text-slate-800">
                      • ডেলিভারি সম্পন্ন: <span className="font-bold">স্লেট ছাই থিম</span>
                    </div>
                    <div className="p-2 rounded-lg bg-rose-50 border border-rose-300 text-rose-800">
                      • অর্ডার বাতিল: <span className="font-bold">গোলাপি লাল থিম</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 4: 3-Part A4 Print & Blueprint */}
          {(activeTab === 'all' || activeTab === 'print_blueprint') && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5 text-amber-700 border-b border-slate-100 pb-3">
                <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-700">
                  <Printer className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    ৪. A4 পেজে ৩-অংশ সমান প্রিন্ট ও কারিগর ব্লুপ্রিন্ট (3-Part Memo & Blueprint)
                  </h3>
                  <p className="text-xs text-slate-500">
                    কাটিং মাস্টার ও কারিগরদের জন্য স্পষ্ট ২ডি ডায়াগ্রাম ও মাপের বিন্যাস
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
                <div className="p-3.5 bg-amber-50/50 rounded-xl border border-amber-200 space-y-2">
                  <h4 className="font-bold text-amber-950 text-sm">A4 পেজের ৩টি সমান অংশের বিন্যাস:</h4>
                  <ul className="space-y-1.5 list-disc list-inside text-slate-700">
                    <li><strong>অংশ ১ (কাস্টমার কপি):</strong> ক্যাশ মেমো, বড় অর্ডার নম্বর, পোশাকের মজুরি, মোট বিল, অগ্রিম জমা ও বকেয়ার হিসাব।</li>
                    <li><strong>অংশ ২ (কাটিং মাস্টার কপি):</strong> বড় অর্ডার নম্বর, কাস্টমার নাম, কাপড়ের মাপসমূহ ও কাটিং স্টাইল।</li>
                    <li><strong>অংশ ৩ (কারিগর ব্লুপ্রিন্ট কপি):</strong> বড় অর্ডার নম্বর, বাম পাশে স্কেল করা সম্পূর্ণ ২ডি পোশাক চিত্র (যাতে কোনো অংশ কেটে না যায়) এবং ডান পাশে ছোট ফন্টে সকল মাপ ও স্টাইল।</li>
                  </ul>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <strong className="text-slate-900 block mb-1">বড় ও স্পষ্ট অর্ডার নম্বর:</strong>
                    কাস্টমার কপি, মাস্টার কপি এবং ব্লুপ্রিন্ট কপি—সবগুলোতে অর্ডার নম্বর একই বড় ও স্পষ্ট ফন্টে মুদ্রিত হবে যাতে সহজে চোখে পড়ে।
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <strong className="text-slate-900 block mb-1">ডিজাইন অনুযায়ী নিখুঁত ব্লুপ্রিন্ট:</strong>
                    বুকপকেট থাকলে বুকপকেটের ছবি হবে, উল্লেখ না থাকলে পকেট যুক্ত হবে না। কলার, হাতার কাফ ও বোতামের ক্ষেত্রেও একই নিয়ম প্রযোজ্য।
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 5: Data Security & Backup */}
          {(activeTab === 'all' || activeTab === 'security') && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5 text-emerald-700 border-b border-slate-100 pb-3">
                <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    ৫. ডেটা নিরাপত্তা ও লোকাল ড্রাইভ ব্যাকআপ (Security & Backup Strategy)
                  </h3>
                  <p className="text-xs text-slate-500">
                    আপনার দোকানের সমস্ত হিসাব ও কাস্টমার মাপ আজীবন অক্ষত রাখার কৌশল
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
                <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <HardDrive className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-slate-900 text-xs">১-ক্লিকে লোকাল ড্রাইভে ব্যাকআপ:</h4>
                    <p className="text-slate-600 mt-0.5">
                      প্রতিদিনের কাজ শেষে বা সপ্তাহে অন্তত একবার <strong>"লোকাল ড্রাইভ"</strong> ট্যাবে যান এবং <strong>"পিসির লোকাল ড্রাইভে সেভ করুন"</strong> বাটনে ক্লিক করুন। এটি আপনার কম্পিউটারের লোকাল ড্রাইভে (D: Drive বা PenDrive) একটি সুরক্ষিত ব্যাকআপ ফাইল সংরক্ষণ করবে।
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <Download className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-slate-900 text-xs">কম্পিউটার বদল বা উইন্ডোজ সেটআপের পর রিস্টোর:</h4>
                    <p className="text-slate-600 mt-0.5">
                      নতুন কম্পিউটার কিনলে বা উইন্ডোজ রি-ইনস্টল করলে <strong>"লোকাল ড্রাইভ"</strong> ট্যাবে যান এবং <strong>'ব্যাকআপ ফাইল সিলেক্ট করুন'</strong> চেপে আগের ফাইলটি দিন। মুহূর্তের মধ্যে পূর্বের সব কাস্টমার ও অর্ডারের তথ্য ফিরে আসবে।
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 6: What NOT to do (Strict Warnings) */}
          {(activeTab === 'all' || activeTab === 'donts') && (
            <div className="bg-white border border-rose-200 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5 text-rose-700 border-b border-rose-100 pb-3">
                <div className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    ৬. যে সকল কাজ করা একেবারেই সঠিক নয় / সতর্কবার্তা (What NOT To Do)
                  </h3>
                  <p className="text-xs text-rose-600 font-semibold">
                    দোকানের তথ্য যাতে ভুলবশত নষ্ট না হয় সেজন্য এই নিয়মগুলো মেনে চলুন
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 bg-rose-50/50 rounded-xl border border-rose-200 space-y-1">
                  <h4 className="font-bold text-rose-900 flex items-center gap-1.5">
                    <span className="text-rose-600">✕</span> ব্যাকআপ ছাড়া ব্রাউজার হিস্ট্রি ক্লিয়ার করবেন না
                  </h4>
                  <p className="text-slate-600">
                    কম্পিউটার থেকে Clear Browsing Data বা Cache ডিলিট করার পূর্বে অবশ্যই <strong>'লোকাল ব্যাকআপ'</strong> ফাইলটি পেনড্রাইভ বা ড্রাইভে ডাউনলোড করে নিন।
                  </p>
                </div>

                <div className="p-3.5 bg-rose-50/50 rounded-xl border border-rose-200 space-y-1">
                  <h4 className="font-bold text-rose-900 flex items-center gap-1.5">
                    <span className="text-rose-600">✕</span> ইনকগনিটো (Incognito) মোডে ব্যবহার করবেন না
                  </h4>
                  <p className="text-slate-600">
                    প্রাইভেট ব্রাউজিং বা Incognito উইন্ডো বন্ধ করলেই ডেটা মুছে যায়। সবসময় সাধারণ ব্রাউজার ট্যাব বা ইনস্টল করা অ্যাপ থেকে ব্যবহার করুন।
                  </p>
                </div>

                <div className="p-3.5 bg-rose-50/50 rounded-xl border border-rose-200 space-y-1">
                  <h4 className="font-bold text-rose-900 flex items-center gap-1.5">
                    <span className="text-rose-600">✕</span> একই কাস্টমারের ভুল মোবাইল নম্বর এন্ট্রি করবেন না
                  </h4>
                  <p className="text-slate-600">
                    কাস্টমারের সঠিক ১১ ডিজিট মোবাইল নম্বর ব্যবহার করুন। ভুল নম্বর দিলে পুরাতন অর্ডারের রেকর্ড ও আগের মাপের সাথে মিল পাওয়া যাবে না।
                  </p>
                </div>

                <div className="p-3.5 bg-rose-50/50 rounded-xl border border-rose-200 space-y-1">
                  <h4 className="font-bold text-rose-900 flex items-center gap-1.5">
                    <span className="text-rose-600">✕</span> ডেলিভারি ও টাকা জমা ফেলে রাখবেন না
                  </h4>
                  <p className="text-slate-600">
                    কাস্টমার পোশাক নিয়ে গেলে সাথে সাথে <strong>'ডেলিভারি সম্পন্ন'</strong> করুন এবং বকেয়া টাকা জমা নিলে স্বয়ংক্রিয় পপআপ থেকে ক্যাশ হিসাব এন্ট্রি দিন।
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 7: Karigor Management Tips */}
          {(activeTab === 'all' || activeTab === 'karigor') && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5 text-indigo-700 border-b border-slate-100 pb-3">
                <div className="p-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700">
                  <Scissors className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    ৭. কারিগর মজুরি ও হিসাবরক্ষণ টিপস (Karigor Management)
                  </h3>
                  <p className="text-xs text-slate-500">
                    কারিগরের সাথে মজুরি সংক্রান্ত ভুল বোঝাবুঝি এড়ানোর উপায়
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs text-slate-700 leading-relaxed">
                <p className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  • <strong>অর্ডার নেওয়ার সময়ই কারিগর বণ্টন:</strong> প্রতিটি পোশাক অর্ডারের সময় কাটিং ও সেলাইয়ের দায়িত্বপ্রাপ্ত কারিগরের নাম সিলেক্ট করে দিন। এতে কারিগরের ড্যাশবোর্ডে রানিং কাজের সংখ্যা স্বয়ংক্রিয়ভাবে যুক্ত হবে।
                </p>
                <p className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  • <strong>সাপ্তাহিক মজুরি পরিশোধ:</strong> <strong>"৪. কারিগর ম্যানেজমেন্ট"</strong> শিট থেকে প্রতি সপ্তাহে কারিগরের মোট সম্পন্ন পোশাক ও মোট পাওনা দেখে নগদ বা বিকাশে মজুরি প্রদান এন্ট্রি করুন এবং কারিগরের রসিদ প্রিন্ট করে নিন।
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-100 border-t border-slate-200 flex items-center justify-between">
          <div className="text-xs text-slate-500 hidden sm:block">
            আই.ভি টেইলার্স • সুলতান মোড়, বদরগঞ্জ রোড, রংপুর
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition cursor-pointer flex items-center gap-1.5 ml-auto"
          >
            <span>আমি বুঝতে পেরেছি (বন্ধ করুন)</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
