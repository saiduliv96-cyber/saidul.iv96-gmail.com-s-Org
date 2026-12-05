import React, { useState, useEffect, useRef, useMemo } from 'react';
import { SHOP_INFO, AppSettings, Order, Customer } from '../types';
import { PWAInstallButton } from './PWAInstallButton';
import { 
  Scissors, 
  Phone, 
  MapPin, 
  HardDrive, 
  Wifi, 
  WifiOff, 
  Sparkles, 
  FolderDown,
  LayoutDashboard,
  ClipboardList,
  UserCheck,
  DollarSign,
  Settings as SettingsIcon,
  BookOpen,
  Maximize2,
  X,
  Search,
  ChevronRight,
  User,
  ShoppingBag,
  ArrowRight,
  Filter
} from 'lucide-react';
import {
  SearchFieldType,
  SEARCH_FIELD_OPTIONS,
  getSearchFieldPlaceholder,
  getSearchFieldShortLabel,
  matchesOrderBySearchField,
  matchesCustomerBySearchField,
} from '../utils/searchHelper';

export type MainTabType = 'dashboard' | 'orders' | 'karigor' | 'pricing' | 'backup';

interface HeaderProps {
  activeTab: MainTabType;
  setActiveTab: (tab: MainTabType) => void;
  onQuickBackup: () => void;
  orderCount: number;
  karigorCount: number;
  settings?: AppSettings;
  onOpenSettings?: () => void;
  onOpenUserGuide?: () => void;
  orders?: Order[];
  customers?: Customer[];
  onOpenPrintMemo?: (order: Order) => void;
  onViewCustomer?: (customer: Customer) => void;
  onSearchSubmit?: (query: string, field?: SearchFieldType) => void;
  onOpenNewOrder?: () => void;
  isSheetPendingOrOffline?: boolean;
  pendingSheetCount?: number;
  onSyncPendingNow?: () => void;
  onOpenSheetSetup?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  onQuickBackup,
  orderCount,
  karigorCount,
  settings,
  onOpenSettings,
  onOpenUserGuide,
  orders = [],
  customers = [],
  onOpenPrintMemo,
  onViewCustomer,
  onSearchSubmit,
  isSheetPendingOrOffline = false,
  pendingSheetCount = 0,
  onSyncPendingNow,
  onOpenSheetSetup,
}) => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isLogoModalOpen, setIsLogoModalOpen] = useState(false);

  // Quick Search Bar state (next to Local Drive)
  const [searchQuery, setSearchQuery] = useState('');
  const [searchField, setSearchField] = useState<SearchFieldType>('all');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const shop = settings?.shopInfo || SHOP_INFO;

  // Click outside to close search popover
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter matched orders and customers by selected searchField
  const trimmedQ = searchQuery.trim();

  const matchedOrders = useMemo(() => {
    if (!trimmedQ || !orders.length) return [];
    return orders
      .filter((o) => {
        const cust = customers.find((c) => c.id === o.customerId);
        return matchesOrderBySearchField(o, trimmedQ, searchField, cust?.altPhone);
      })
      .slice(0, 6);
  }, [orders, customers, trimmedQ, searchField]);

  const matchedCustomers = useMemo(() => {
    if (!trimmedQ || !customers.length) return [];
    return customers
      .filter((c) => {
        const custOrders = orders.filter((o) => o.customerId === c.id);
        return matchesCustomerBySearchField(c, custOrders, trimmedQ, searchField);
      })
      .slice(0, 5);
  }, [customers, orders, trimmedQ, searchField]);

  const handleRunHeaderSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) {
      searchInputRef.current?.focus();
      setIsSearchOpen(false);
      return;
    }
    setIsSearchOpen(true);
  };

  const handleNavigateToOrderListSearch = () => {
    if (!searchQuery.trim()) return;
    setIsSearchOpen(false);
    if (onSearchSubmit) {
      onSearchSubmit(searchQuery.trim(), searchField);
    } else {
      setActiveTab('orders');
    }
  };

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <header className="bg-white/95 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-40 shadow-xs">
      {/* Top Notice / Business Banner */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 px-4 py-2 border-b border-emerald-800/40 text-emerald-100">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-emerald-100">
            <span className="font-bold text-amber-300 flex items-center gap-1.5 bg-amber-400/15 px-2.5 py-0.5 rounded-full border border-amber-400/30 text-[11px] shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" /> {shop.specialty}
            </span>
            <span className="hidden sm:inline text-emerald-600">•</span>
            <span>প্রোপাইটার: <strong className="text-white font-bold">{shop.proprietor}</strong></span>
            <span className="hidden sm:inline text-emerald-600">•</span>
            <span className="flex items-center gap-1 font-semibold text-amber-200">
              <Phone className="w-3 h-3 text-amber-400" /> {shop.phone} {shop.altPhone ? `, ${shop.altPhone}` : ''}
            </span>
            <span className="hidden md:inline text-emerald-600">•</span>
            <span className="hidden md:flex items-center gap-1 text-emerald-200/90">
              <MapPin className="w-3 h-3 text-emerald-400" /> {shop.address}
            </span>
          </div>

          {/* Right Network & Quick Tools */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Online/Offline & Google Sheet Sync Indicator */}
            <button
              type="button"
              onClick={() => {
                if (isOnline && pendingSheetCount > 0 && onSyncPendingNow) {
                  onSyncPendingNow();
                } else {
                  onOpenSheetSetup?.();
                }
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border backdrop-blur-xs transition cursor-pointer ${
                !isOnline || isSheetPendingOrOffline
                  ? 'bg-amber-500/20 border-amber-400/40 text-amber-200 hover:bg-amber-500/30'
                  : 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/30'
              }`}
              title={
                !isOnline || isSheetPendingOrOffline
                  ? 'ডাটা Local Storage-এ সেভ হয়েছে। অনলাইনে এলে বা Sheet সেটআপ করলে পরে সেভ হবে।'
                  : 'অনলাইন ও Google Sheet সিঙ্ক সক্রিয়'
              }
            >
              {!isOnline || isSheetPendingOrOffline ? (
                <>
                  <WifiOff className="w-3 h-3 text-amber-300 shrink-0" />
                  <span>অফলাইন - পরে সেভ হবে</span>
                  {pendingSheetCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-amber-300/25 text-amber-100 text-[10px] font-bold">
                      {pendingSheetCount}
                    </span>
                  )}
                </>
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-xs shadow-emerald-400" />
                  <span>অনলাইন সিঙ্ক</span>
                </>
              )}
            </button>

            {/* Quick Local Drive Save */}
            <button
              onClick={onQuickBackup}
              title="পিসির লোকাল ড্রাইভে এক ক্লিকে ব্যাকআপ সেভ করুন"
              className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/20 shadow-2xs transition cursor-pointer"
            >
              <FolderDown className="w-3.5 h-3.5 text-sky-300" />
              <span>লোকাল ব্যাকআপ</span>
            </button>

            {/* User Guide Button */}
            {onOpenUserGuide && (
              <button
                onClick={onOpenUserGuide}
                id="btn-header-guide"
                title="অ্যাপটির নিয়ম ও ব্যবহারবিধি পড়ুন"
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 text-amber-200 text-xs font-bold border border-amber-400/40 shadow-2xs transition cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-amber-300" />
                <span>ব্যবহারবিধি</span>
              </button>
            )}

            {/* Settings Button */}
            {onOpenSettings && (
              <button
                onClick={onOpenSettings}
                id="btn-header-settings"
                title="অ্যাপ ও দোকান সেটিংস"
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 shadow-2xs transition cursor-pointer"
              >
                <SettingsIcon className="w-3.5 h-3.5 text-teal-300" />
                <span>সেটিংস</span>
              </button>
            )}

            {/* PWA Install Desktop Button */}
            <PWAInstallButton />
          </div>
        </div>
      </div>

      {/* Main Nav Bar */}
      <div className="max-w-7xl mx-auto px-4 py-3 sm:py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Logo & Brand Identity */}
        <div className="flex items-center gap-4 sm:gap-5">
          <div 
            className="relative group shrink-0 cursor-pointer" 
            onClick={() => setIsLogoModalOpen(true)}
            title="লোগো বড় করে দেখতে ক্লিক করুন"
          >
            {/* Crisp Elegant Logo Container */}
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl p-1 bg-gradient-to-tr from-amber-400 via-amber-200 to-emerald-400 shadow-md ring-2 ring-amber-400/50 overflow-hidden bg-white flex items-center justify-center transition-all duration-300 group-hover:scale-105 border border-amber-300">
              <img
                src={shop.logoUrl || '/logo.png'}
                alt={`${shop.name} লোগো`}
                className="w-full h-full object-contain rounded-xl filter drop-shadow-xs transition-transform duration-300 group-hover:scale-105"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/logo.png';
                }}
              />
            </div>
            {/* Interactive Zoom Indicator */}
            <div className="absolute -bottom-1 -right-1 px-2 py-0.5 bg-gradient-to-r from-emerald-800 to-teal-900 rounded-full text-[10px] font-black text-amber-200 border-2 border-white shadow-md flex items-center gap-1">
              <Maximize2 className="w-3 h-3" />
              <span className="hidden sm:inline">ভিউ</span>
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h1 
                onClick={() => setActiveTab('dashboard')}
                className="text-2xl font-black text-[#0b49e4] h-[36px] flex items-center tracking-tight font-['Hind_Siliguri',sans-serif] cursor-pointer hover:opacity-90 transition-colors"
                style={{ color: '#0b49e4', height: '36px' }}
              >
                {shop.name}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100/90 text-amber-950 border border-amber-300 shadow-2xs flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-600" />
                <span>{shop.specialty}</span>
              </span>
            </div>

            <p className="text-xs text-slate-600 flex flex-wrap items-center gap-1.5 font-medium">
              <span>প্রোপাইটার: <strong className="text-slate-800">{shop.proprietor}</strong></span>
              <span className="text-slate-300">•</span>
              <span className="text-slate-600">{shop.address.split(',')[0]}</span>
            </p>
            {shop.tagline && (
              <p className="text-[11px] text-emerald-800 font-medium italic mt-0.5 flex items-center gap-1">
                <span>✦ {shop.tagline}</span>
              </p>
            )}
          </div>
        </div>

        {/* 4 Sheets Requested by User + Local Backup Tab */}
        <nav className="flex flex-wrap items-center gap-1.5 bg-slate-100/90 p-1.5 rounded-2xl border border-[#2e78c2] shadow-2xs overflow-visible">
          {/* Sheet 1: ড্যাশবোর্ড */}
          <button
            id="nav-tab-dashboard"
            onClick={() => setActiveTab('dashboard')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'dashboard'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/25 ring-1 ring-blue-500/30'
                : 'text-slate-700 hover:text-blue-700 hover:bg-white/80'
            }`}
          >
            <LayoutDashboard className={`w-4 h-4 ${activeTab === 'dashboard' ? 'text-white' : 'text-blue-600'}`} />
            <span>১. ড্যাশবোর্ড</span>
          </button>

          {/* Sheet 2: অর্ডার তালিকা */}
          <button
            id="nav-tab-orders"
            onClick={() => setActiveTab('orders')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'orders'
                ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-md shadow-violet-500/25 ring-1 ring-violet-500/30'
                : 'text-slate-700 hover:text-violet-700 hover:bg-white/80'
            }`}
          >
            <ClipboardList className={`w-4 h-4 ${activeTab === 'orders' ? 'text-white' : 'text-violet-600'}`} />
            <span>২. অর্ডার তালিকা</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10.5px] font-bold ${
                activeTab === 'orders' ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {orderCount}
            </span>
          </button>

          {/* Sheet 3: কারিগর ম্যানেজমেন্ট */}
          <button
            id="nav-tab-karigor"
            onClick={() => setActiveTab('karigor')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'karigor'
                ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-md shadow-amber-500/25 ring-1 ring-amber-500/30'
                : 'text-slate-700 hover:text-amber-700 hover:bg-white/80'
            }`}
          >
            <UserCheck className={`w-4 h-4 ${activeTab === 'karigor' ? 'text-white' : 'text-amber-600'}`} />
            <span>৩. কারিগর ম্যানেজমেন্ট</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10.5px] font-bold ${
                activeTab === 'karigor' ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {karigorCount}
            </span>
          </button>

          {/* Sheet 4: কারিগর মজুরি (Condition-based Karigor Wages & Design Additions) */}
          <button
            id="nav-tab-pricing"
            onClick={() => setActiveTab('pricing')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border-[#c5d0e0] text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'pricing'
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-500/25 ring-1 ring-emerald-500/30'
                : 'text-slate-700 hover:text-emerald-700 hover:bg-white/80'
            }`}
          >
            <DollarSign className={`w-4 h-4 ${activeTab === 'pricing' ? 'text-white' : 'text-emerald-600'}`} />
            <span>৪. কারিগর মজুরি</span>
          </button>

          {/* Additional Tool: লোকাল ব্যাকআপ */}
          <button
            id="nav-tab-backup"
            onClick={() => setActiveTab('backup')}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'backup'
                ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md shadow-cyan-500/25 ring-1 ring-cyan-500/30'
                : 'text-slate-700 hover:text-cyan-700 hover:bg-white/80'
            }`}
          >
            <HardDrive className={`w-4 h-4 ${activeTab === 'backup' ? 'text-white' : 'text-cyan-600'}`} />
            <span>লোকাল ড্রাইভ</span>
          </button>

          {/* PWA App Install Button right in Main Nav Bar */}
          <div className="shrink-0">
            <PWAInstallButton />
          </div>

          {/* Global Quick Search Bar right beside Local Drive */}
          <div ref={searchContainerRef} className="relative flex items-center ml-0.5 sm:ml-1">
            <form
              onSubmit={handleRunHeaderSearch}
              className={`flex flex-wrap sm:flex-nowrap items-center gap-1 bg-white p-1 rounded-xl shadow-2xs transition-all duration-200 border ${
                isSearchOpen || searchQuery
                  ? 'border-blue-500 ring-2 ring-blue-500/20'
                  : 'border-slate-300 hover:border-slate-400'
              }`}
            >
              {/* Search Input */}
              <div className="relative flex items-center w-36 sm:w-44">
                <Search className="w-3.5 h-3.5 text-slate-400 ml-2 shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  id="header-global-search-input"
                  placeholder={getSearchFieldPlaceholder(searchField, 'খুঁজুন...')}
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setIsSearchOpen(true);
                  }}
                  onFocus={() => {
                    if (searchQuery.trim()) setIsSearchOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setIsSearchOpen(false);
                    }
                  }}
                  className="w-full bg-transparent px-1.5 py-1 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setIsSearchOpen(false);
                    }}
                    className="p-0.5 mr-0.5 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
                    title="মুছে ফেলুন"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Search Topic / Category Selector */}
              <div className="flex items-center border-l border-slate-200 pl-1">
                <select
                  id="header-global-search-field"
                  value={searchField}
                  onChange={(e) => {
                    setSearchField(e.target.value as SearchFieldType);
                    if (searchQuery.trim()) setIsSearchOpen(true);
                  }}
                  title="কি বিষয় নিয়ে সার্চ করবেন তা সিলেক্ট করুন"
                  className="bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg px-1.5 py-1 text-[11px] font-bold text-slate-700 focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  {SEARCH_FIELD_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.shortLabel}
                    </option>
                  ))}
                </select>
              </div>

              {/* Explicit সার্চ Button */}
              <button
                type="submit"
                id="btn-header-global-search"
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 active:scale-98 text-white text-xs font-bold shadow-2xs transition cursor-pointer shrink-0"
                title="সিলেক্ট করা বিষয় অনুযায়ী সার্চ করুন"
              >
                <Search className="w-3 h-3" />
                <span>সার্চ</span>
              </button>
            </form>

            {/* Instant Floating Search Results Dropdown */}
            {isSearchOpen && searchQuery.trim().length > 0 && (
              <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white rounded-2xl border border-slate-200 shadow-2xl p-2.5 z-50 animate-fadeIn max-h-[75vh] overflow-y-auto">
                <div className="flex items-center justify-between gap-2 px-2 pb-2 border-b border-slate-100 text-xs text-slate-500 font-medium">
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded mr-1.5">
                      <Filter className="w-2.5 h-2.5" />
                      {getSearchFieldShortLabel(searchField)}
                    </span>
                    <span className="truncate">"{searchQuery}"</span>
                  </div>
                  <span className="text-[11px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-bold shrink-0">
                    {matchedOrders.length + matchedCustomers.length} টি পাওয়া গেছে
                  </span>
                </div>

                {matchedOrders.length === 0 && matchedCustomers.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-500">
                    <p className="font-semibold text-slate-700">"{getSearchFieldShortLabel(searchField)}" অনুযায়ী কোনো তথ্য পাওয়া যায়নি</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">সঠিক {getSearchFieldShortLabel(searchField)} লিখুন অথবা "সব বিষয়" সিলেক্ট করে চেষ্টা করুন</p>
                  </div>
                ) : (
                  <div className="space-y-3 pt-2">
                    {/* Matching Orders */}
                    {matchedOrders.length > 0 && (
                      <div>
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2 mb-1 flex items-center gap-1.5">
                          <ShoppingBag className="w-3.5 h-3.5 text-blue-600" />
                          <span>অর্ডারসমূহ</span>
                        </p>
                        <div className="space-y-1">
                          {matchedOrders.map((ord) => (
                            <div
                              key={ord.id}
                              onClick={() => {
                                setIsSearchOpen(false);
                                onOpenPrintMemo?.(ord);
                              }}
                              className="p-2 rounded-xl hover:bg-blue-50/70 border border-transparent hover:border-blue-200 transition cursor-pointer flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="px-2 py-0.5 rounded-lg bg-blue-100 text-blue-900 font-mono font-black text-xs shrink-0">
                                  #{ord.tokenNo}
                                </span>
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-slate-800 truncate">{ord.customerName}</p>
                                  <p className="text-[10px] text-slate-500 font-mono">{ord.customerPhone} • {ord.items?.length || 1}টি পোশাক</p>
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                                  ord.orderStatus === 'delivered' ? 'bg-slate-100 text-slate-700' :
                                  ord.orderStatus === 'ready' ? 'bg-emerald-100 text-emerald-800' :
                                  'bg-amber-100 text-amber-800'
                                }`}>
                                  {ord.orderStatus === 'delivered' ? 'ডেলিভারি সম্পন্ন' : ord.orderStatus === 'ready' ? 'রেডি' : 'চলমান'}
                                </span>
                                {ord.dueAmount > 0 ? (
                                  <span className="block text-[10px] font-bold text-rose-600 mt-0.5">বকেয়া: ৳{ord.dueAmount}</span>
                                ) : (
                                  <span className="block text-[10px] font-bold text-emerald-600 mt-0.5">পরিশোধিত</span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Matching Customers */}
                    {matchedCustomers.length > 0 && (
                      <div>
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2 mb-1 flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-emerald-600" />
                          <span>কাস্টমারগণ</span>
                        </p>
                        <div className="space-y-1">
                          {matchedCustomers.map((cust) => (
                            <div
                              key={cust.id}
                              onClick={() => {
                                setIsSearchOpen(false);
                                onViewCustomer?.(cust);
                              }}
                              className="p-2 rounded-xl hover:bg-emerald-50/70 border border-transparent hover:border-emerald-200 transition cursor-pointer flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                                  <User className="w-3.5 h-3.5" />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-slate-800 truncate">{cust.name}</p>
                                  <p className="text-[10px] text-slate-500 font-mono">{cust.phone}</p>
                                </div>
                              </div>
                              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Quick navigation to full Order List */}
                    <div className="pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={handleNavigateToOrderListSearch}
                        className="w-full py-1.5 px-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition shadow-xs cursor-pointer"
                      >
                        <Search className="w-3.5 h-3.5" />
                        <span>অর্ডার তালিকায় "{searchQuery}" ({getSearchFieldShortLabel(searchField)}) দিয়ে সব দেখুন</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </nav>
      </div>

      {/* Enlarged Logo Inspection Modal */}
      {isLogoModalOpen && (
        <div
          onClick={() => setIsLogoModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 animate-fadeIn"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border-2 border-amber-300 flex flex-col items-center text-center space-y-4"
          >
            <button
              onClick={() => setIsLogoModalOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-48 h-48 sm:w-60 sm:h-60 rounded-2xl p-2 bg-gradient-to-tr from-amber-400 via-amber-200 to-emerald-400 shadow-xl ring-4 ring-amber-400/30 overflow-hidden bg-white flex items-center justify-center">
              <img
                src={shop.logoUrl || '/logo.png'}
                alt={`${shop.name} Logo Full`}
                className="w-full h-full object-contain filter drop-shadow-md"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/logo.png';
                }}
              />
            </div>

            <div>
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 font-['Hind_Siliguri',sans-serif]">
                {shop.name}
              </h3>
              <p className="text-xs font-bold text-amber-800 mt-0.5">
                ★ {shop.specialty} ★
              </p>
              <p className="text-xs text-slate-600 mt-1">
                {shop.address}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                প্রোপাইটার: {shop.proprietor}
              </p>
            </div>

            <button
              onClick={() => setIsLogoModalOpen(false)}
              className="px-6 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition shadow-xs cursor-pointer"
            >
              বন্ধ করুন
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
