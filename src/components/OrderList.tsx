import React, { useState, useEffect, useMemo } from 'react';
import { Order, OrderStatus, PaymentStatus, Karigor } from '../types';
import { 
  Search, 
  Printer, 
  Phone, 
  Calendar, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  ChevronRight, 
  Scissors, 
  DollarSign, 
  Filter, 
  MessageSquare, 
  UserCheck, 
  Sparkles, 
  Trash2, 
  Edit3,
  Package,
  Layers,
  RotateCcw,
  Eye,
  X
} from 'lucide-react';
import { SmsTemplateType } from '../utils/smsHelper';
import { formatDisplayDate } from '../utils/dateFormatter';
import {
  SearchFieldType,
  SEARCH_FIELD_OPTIONS,
  getSearchFieldPlaceholder,
  getSearchFieldShortLabel,
  matchesOrderBySearchField,
} from '../utils/searchHelper';
import { sortOrdersSerialLatestTop } from '../utils/orderSort';

interface OrderListProps {
  orders: Order[];
  karigors?: Karigor[];
  initialSearchTerm?: string;
  initialSearchField?: SearchFieldType;
  onAssignKarigorToItem?: (orderId: string, itemId: string, karigorId: string) => void;
  onAssignKarigorToOrder?: (orderId: string, karigorId: string) => void;
  onOpenPrintModal: (order: Order) => void;
  onUpdateOrderStatus: (orderId: string, newStatus: OrderStatus) => void;
  onUpdatePayment: (orderId: string, additionalAmount: number) => void;
  onOpenNewOrderModal: () => void;
  onOpenSmsModal: (order: Order, defaultTemplate?: SmsTemplateType) => void;
  onDeleteOrder?: (order: Order) => void;
  onEditMeasurement?: (order: Order) => void;
  onRepeatOrder?: (order: Order) => void;
}

export const OrderList: React.FC<OrderListProps> = ({
  orders,
  karigors = [],
  initialSearchTerm = '',
  initialSearchField = 'all',
  onAssignKarigorToItem,
  onAssignKarigorToOrder,
  onOpenPrintModal,
  onUpdateOrderStatus,
  onUpdatePayment,
  onOpenNewOrderModal,
  onOpenSmsModal,
  onDeleteOrder,
  onEditMeasurement,
  onRepeatOrder,
}) => {
  const [searchTerm, setSearchTerm] = useState(initialSearchTerm);
  const [searchField, setSearchField] = useState<SearchFieldType>(initialSearchField);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState<number>(0);
  const [searchPulse, setSearchPulse] = useState(false);

  useEffect(() => {
    if (initialSearchTerm !== undefined) {
      setSearchTerm(initialSearchTerm);
      if (initialSearchTerm.trim()) {
        setStatusFilter('all');
      }
    }
  }, [initialSearchTerm]);

  useEffect(() => {
    if (initialSearchField !== undefined) {
      setSearchField(initialSearchField);
    }
  }, [initialSearchField]);

  const handleRunSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) {
      document.getElementById('search-orders-input')?.focus();
      return;
    }
    setSearchPulse(true);
    setTimeout(() => setSearchPulse(false), 700);
  };

  // Status Labels and Color Schemes in Bengali
  // User Request: "অর্ডার তালিকায় শুরু থেকে শেষ পর্যন্ত যতগুলো অর্ডার গ্রহণ করা হয়েছে সবগুলোর তালিকা থাকবে। তবে অবস্থান ভেদে কালার আলাদা হবে। যেমন অর্ডার গ্রহণ করা হয়েছে তার একটি কালার। সেলাই সম্পন্ন হয়েছে তার একটি কালার। ডেলিভারি হয়েছে তা র জন্য একটি কালার।"
  const statusConfig: Record<OrderStatus, { 
    label: string; 
    color: string; 
    bg: string;
    cardBorder: string;
    cardBg: string;
    tokenBadgeBg: string;
    tokenBadgeBorder: string;
    tokenText: string;
  }> = {
    received: { 
      label: 'অর্ডার গ্রহণ', 
      color: 'text-sky-800', 
      bg: 'bg-sky-100 border-sky-300',
      cardBorder: 'border-sky-300 hover:border-sky-400',
      cardBg: 'bg-gradient-to-r from-sky-50/70 via-white to-white',
      tokenBadgeBg: 'bg-sky-500',
      tokenBadgeBorder: 'border-sky-600',
      tokenText: 'text-white'
    },
    cutting: { 
      label: 'কাটিং চলছে', 
      color: 'text-amber-900', 
      bg: 'bg-amber-100 border-amber-300',
      cardBorder: 'border-amber-300 hover:border-amber-400',
      cardBg: 'bg-gradient-to-r from-amber-50/70 via-white to-white',
      tokenBadgeBg: 'bg-amber-400',
      tokenBadgeBorder: 'border-amber-500',
      tokenText: 'text-slate-950'
    },
    sewing: { 
      label: 'সেলাই চলছে', 
      color: 'text-indigo-900', 
      bg: 'bg-indigo-100 border-indigo-300',
      cardBorder: 'border-indigo-300 hover:border-indigo-400',
      cardBg: 'bg-gradient-to-r from-indigo-50/70 via-white to-white',
      tokenBadgeBg: 'bg-indigo-600',
      tokenBadgeBorder: 'border-indigo-700',
      tokenText: 'text-white'
    },
    ready: { 
      label: 'রেডি / সম্পন্ন', 
      color: 'text-emerald-900', 
      bg: 'bg-emerald-100 border-emerald-300',
      cardBorder: 'border-emerald-300 hover:border-emerald-400',
      cardBg: 'bg-gradient-to-r from-emerald-50/70 via-white to-white',
      tokenBadgeBg: 'bg-emerald-600',
      tokenBadgeBorder: 'border-emerald-700',
      tokenText: 'text-white'
    },
    delivered: { 
      label: 'ডেলিভারি সম্পন্ন', 
      color: 'text-slate-700', 
      bg: 'bg-slate-200 border-slate-300',
      cardBorder: 'border-slate-300 hover:border-teal-400',
      cardBg: 'bg-gradient-to-r from-teal-50/40 via-slate-50/50 to-white',
      tokenBadgeBg: 'bg-slate-700',
      tokenBadgeBorder: 'border-slate-800',
      tokenText: 'text-white'
    },
    cancelled: { 
      label: 'বাতিল', 
      color: 'text-rose-900', 
      bg: 'bg-rose-100 border-rose-300',
      cardBorder: 'border-rose-300 hover:border-rose-400',
      cardBg: 'bg-gradient-to-r from-rose-50/70 via-white to-white',
      tokenBadgeBg: 'bg-rose-600',
      tokenBadgeBorder: 'border-rose-700',
      tokenText: 'text-white'
    }
  };

  // Calculate status counts for filtering
  const currentOrders = useMemo(
    () => orders.filter((o) => o.orderStatus !== 'delivered' && o.orderStatus !== 'cancelled'),
    [orders]
  );
  const readyOrders = useMemo(
    () => orders.filter((o) => o.orderStatus === 'ready'),
    [orders]
  );
  const deliveredOrders = useMemo(
    () => orders.filter((o) => o.orderStatus === 'delivered'),
    [orders]
  );
  const urgentOrders = useMemo(
    () => orders.filter((o) => o.isUrgent),
    [orders]
  );
  const cuttingOrders = useMemo(
    () => orders.filter((o) => o.orderStatus === 'cutting'),
    [orders]
  );
  const sewingOrders = useMemo(
    () => orders.filter((o) => o.orderStatus === 'sewing'),
    [orders]
  );
  const receivedOrders = useMemo(
    () => orders.filter((o) => o.orderStatus === 'received'),
    [orders]
  );
  const dueOrders = useMemo(
    () => orders.filter((o) => o.dueAmount > 0),
    [orders]
  );
  const cancelledOrders = useMemo(
    () => orders.filter((o) => o.orderStatus === 'cancelled'),
    [orders]
  );

  const filteredOrders = useMemo(() => {
    const matched = orders.filter((o) => {
      const matchesSearch = matchesOrderBySearchField(o, searchTerm, searchField);

      if (!matchesSearch) return false;

      if (statusFilter === 'all') return true;
      if (statusFilter === 'current') return o.orderStatus !== 'delivered' && o.orderStatus !== 'cancelled';
      if (statusFilter === 'ready') return o.orderStatus === 'ready';
      if (statusFilter === 'delivered') return o.orderStatus === 'delivered';
      if (statusFilter === 'urgent') return o.isUrgent;
      if (statusFilter === 'due') return o.dueAmount > 0;
      return o.orderStatus === statusFilter;
    });
    return sortOrdersSerialLatestTop(matched);
  }, [orders, searchTerm, searchField, statusFilter]);

  const handleStartPayment = (order: Order) => {
    setPayingOrderId(order.id);
    setPayAmount(order.dueAmount);
  };

  const handleConfirmPayment = (orderId: string) => {
    if (payAmount > 0) {
      onUpdatePayment(orderId, payAmount);
    }
    setPayingOrderId(null);
  };

  return (
    <div className="space-y-4">
      {/* Search & Filter Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200/90 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          <form onSubmit={handleRunSearch} className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            {/* Search Text Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                id="search-orders-input"
                placeholder={getSearchFieldPlaceholder(
                  searchField,
                  'অর্ডার নং (#101), কাস্টমারের নাম বা মোবাইল নম্বর দিয়ে খুঁজুন...'
                )}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-50/80 border border-slate-200 rounded-xl pl-10 pr-8 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  title="সার্চ মুছে ফেলুন"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Search Subject / Topic Selector + Explicit সার্চ Button */}
            <div className="flex items-center gap-2 shrink-0">
              <select
                id="search-orders-field"
                value={searchField}
                onChange={(e) => setSearchField(e.target.value as SearchFieldType)}
                title="কোন বিষয় নিয়ে সার্চ করবেন তা নির্বাচন করুন"
                className="bg-slate-100 hover:bg-slate-200/70 border border-slate-300 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-bold text-slate-800 focus:outline-none focus:border-emerald-600 cursor-pointer"
              >
                {SEARCH_FIELD_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    বিষয়: {opt.shortLabel}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                id="btn-search-orders"
                className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-98 text-white font-bold text-xs sm:text-sm shadow-xs transition cursor-pointer shrink-0"
                title="সিলেক্ট করা বিষয় দিয়ে সার্চ করুন"
              >
                <Search className="w-4 h-4" />
                <span>সার্চ</span>
              </button>
            </div>
          </form>

          <button
            onClick={onOpenNewOrderModal}
            id="btn-create-order-top"
            className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs sm:text-sm shadow-md shadow-emerald-600/20 transition-all cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0 shrink-0"
          >
            <Scissors className="w-4 h-4 stroke-[2.5]" />
            <span>+ নতুন অর্ডার ও মেমো</span>
          </button>
        </div>

        {/* Primary View Switcher: Current Work vs Ready vs Delivered History vs All */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
          {/* 1. Current Work / Pending */}
          <button
            type="button"
            onClick={() => setStatusFilter('current')}
            id="filter-current-work"
            className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between relative group ${
              statusFilter === 'current'
                ? 'bg-gradient-to-r from-amber-500 via-amber-600 to-orange-600 text-white border-amber-600 shadow-md shadow-amber-500/25 ring-2 ring-amber-400'
                : 'bg-amber-50/70 hover:bg-amber-100/80 border-amber-200/90 text-amber-950'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-xs font-black flex items-center gap-1.5 ${statusFilter === 'current' ? 'text-white' : 'text-amber-950'}`}>
                <Clock className="w-3.5 h-3.5 animate-pulse text-amber-300" />
                <span>⚡ বর্তমান চলমান কাজ</span>
              </span>
              <span className={`text-xs font-black px-2 py-0.5 rounded-full ${
                statusFilter === 'current' ? 'bg-white/25 text-white' : 'bg-amber-200 text-amber-950'
              }`}>
                {currentOrders.length}
              </span>
            </div>
            <p className={`text-[11px] mt-1 font-medium ${statusFilter === 'current' ? 'text-amber-100' : 'text-amber-800'}`}>
              কাটিং, সেলাই ও নতুন গ্রহণ
            </p>
          </button>

          {/* 2. Ready for Delivery */}
          <button
            type="button"
            onClick={() => setStatusFilter('ready')}
            id="filter-ready-work"
            className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between relative group ${
              statusFilter === 'ready'
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white border-emerald-600 shadow-md shadow-emerald-500/25 ring-2 ring-emerald-400'
                : 'bg-emerald-50/70 hover:bg-emerald-100/80 border-emerald-200/90 text-emerald-950'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-xs font-black flex items-center gap-1.5 ${statusFilter === 'ready' ? 'text-white' : 'text-emerald-950'}`}>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                <span>✅ রেডি / প্রস্তুত</span>
              </span>
              <span className={`text-xs font-black px-2 py-0.5 rounded-full ${
                statusFilter === 'ready' ? 'bg-white/25 text-white' : 'bg-emerald-200 text-emerald-950'
              }`}>
                {readyOrders.length}
              </span>
            </div>
            <p className={`text-[11px] mt-1 font-medium ${statusFilter === 'ready' ? 'text-emerald-100' : 'text-emerald-800'}`}>
              গ্রাহককে বুঝিয়ে দেওয়ার জন্য তৈরি
            </p>
          </button>

          {/* 3. Delivered History */}
          <button
            type="button"
            onClick={() => setStatusFilter('delivered')}
            id="filter-delivered-history"
            className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between relative group ${
              statusFilter === 'delivered'
                ? 'bg-gradient-to-r from-slate-700 via-slate-800 to-slate-900 text-white border-slate-800 shadow-md shadow-slate-700/25 ring-2 ring-slate-600'
                : 'bg-slate-100/90 hover:bg-slate-200/90 border-slate-300 text-slate-800'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-xs font-black flex items-center gap-1.5 ${statusFilter === 'delivered' ? 'text-white' : 'text-slate-800'}`}>
                <Package className="w-3.5 h-3.5 text-teal-300" />
                <span>📦 ডেলিভারি হিস্ট্রি</span>
              </span>
              <span className={`text-xs font-black px-2 py-0.5 rounded-full ${
                statusFilter === 'delivered' ? 'bg-white/25 text-white' : 'bg-slate-300 text-slate-800'
              }`}>
                {deliveredOrders.length}
              </span>
            </div>
            <p className={`text-[11px] mt-1 font-medium ${statusFilter === 'delivered' ? 'text-slate-300' : 'text-slate-600'}`}>
              পূর্বে সম্পন্ন ডেলিভারি রেকর্ড
            </p>
          </button>

          {/* 4. All Orders */}
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            id="filter-all-orders"
            className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between relative group ${
              statusFilter === 'all'
                ? 'bg-gradient-to-r from-indigo-600 via-blue-600 to-sky-600 text-white border-blue-600 shadow-md shadow-blue-500/25 ring-2 ring-blue-400'
                : 'bg-blue-50/60 hover:bg-blue-100/70 border-blue-200/90 text-blue-950'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-xs font-black flex items-center gap-1.5 ${statusFilter === 'all' ? 'text-white' : 'text-blue-950'}`}>
                <Filter className="w-3.5 h-3.5 text-blue-200" />
                <span>📋 সকল অর্ডার</span>
              </span>
              <span className={`text-xs font-black px-2 py-0.5 rounded-full ${
                statusFilter === 'all' ? 'bg-white/25 text-white' : 'bg-blue-200 text-blue-950'
              }`}>
                {orders.length}
              </span>
            </div>
            <p className={`text-[11px] mt-1 font-medium ${statusFilter === 'all' ? 'text-blue-100' : 'text-blue-800'}`}>
              দোকানের সর্বমোট অর্ডার ডাটা
            </p>
          </button>
        </div>

        {/* Secondary Sub-Filter Pills */}
        <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto pb-1 text-xs scrollbar-thin">
          <span className="text-[11px] font-bold text-slate-400 shrink-0 mr-1 flex items-center gap-1">
            <Layers className="w-3 h-3 text-slate-400" />
            <span>উপ-ফিল্টার:</span>
          </span>

          <button
            type="button"
            onClick={() => setStatusFilter('cutting')}
            className={`px-3 py-1 rounded-xl whitespace-nowrap font-bold transition-all cursor-pointer ${
              statusFilter === 'cutting'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-amber-50 text-amber-800 hover:bg-amber-100/80 border border-amber-200'
            }`}
          >
            ✂️ কাটিং চলছে ({cuttingOrders.length})
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('sewing')}
            className={`px-3 py-1 rounded-xl whitespace-nowrap font-bold transition-all cursor-pointer ${
              statusFilter === 'sewing'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100/80 border border-indigo-200'
            }`}
          >
            🧵 সেলাই চলছে ({sewingOrders.length})
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('received')}
            className={`px-3 py-1 rounded-xl whitespace-nowrap font-bold transition-all cursor-pointer ${
              statusFilter === 'received'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'bg-sky-50 text-sky-800 hover:bg-sky-100/80 border border-sky-200'
            }`}
          >
            📥 অর্ডার গ্রহণ ({receivedOrders.length})
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('urgent')}
            className={`px-3 py-1 rounded-xl whitespace-nowrap font-bold transition-all flex items-center gap-1 cursor-pointer ${
              statusFilter === 'urgent'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-rose-50 text-rose-700 hover:bg-rose-100/80 border border-rose-200'
            }`}
          >
            <AlertTriangle className="w-3 h-3 text-rose-500" />
            <span>জরুরি ({urgentOrders.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('due')}
            className={`px-3 py-1 rounded-xl whitespace-nowrap font-bold transition-all cursor-pointer ${
              statusFilter === 'due'
                ? 'bg-rose-700 text-white shadow-xs'
                : 'bg-rose-50 text-rose-800 hover:bg-rose-100/80 border border-rose-200'
            }`}
          >
            💰 বকেয়া বিল ({dueOrders.length})
          </button>

          {cancelledOrders.length > 0 && (
            <button
              type="button"
              onClick={() => setStatusFilter('cancelled')}
              className={`px-3 py-1 rounded-xl whitespace-nowrap font-bold transition-all cursor-pointer ${
                statusFilter === 'cancelled'
                  ? 'bg-red-700 text-white shadow-xs'
                  : 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
              }`}
            >
              ✕ বাতিল ({cancelledOrders.length})
            </button>
          )}

          {statusFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className="ml-auto px-2.5 py-1 rounded-xl text-[11px] font-bold text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 transition flex items-center gap-1 cursor-pointer shrink-0"
              title="ফিল্টার মুছে সব অর্ডার দেখুন"
            >
              <RotateCcw className="w-3 h-3" />
              <span>রিসেট</span>
            </button>
          )}
        </div>

        {/* Current View Announcement / Summary Bar */}
        <div
          className={`flex items-center justify-between px-3 py-2 border rounded-xl text-xs text-slate-700 transition-colors ${
            searchPulse
              ? 'bg-blue-50 border-blue-400 ring-2 ring-blue-300'
              : 'bg-slate-50 border-slate-200/80'
          }`}
        >
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-slate-900">
              {statusFilter === 'current' && '⚡ বর্তমানে দোকানে চলমান কাজসমূহ (Pending & Active):'}
              {statusFilter === 'ready' && '✅ কাস্টমারকে বুঝিয়ে দেওয়ার জন্য প্রস্তুত পোশাক (Ready to Deliver):'}
              {statusFilter === 'delivered' && '📦 পূর্বে সম্পন্নকৃত ডেলিভারি হিস্ট্রি (Delivered Archive):'}
              {statusFilter === 'all' && '📋 দোকানের সর্বমোট অর্ডারের তালিকা (All Orders):'}
              {statusFilter === 'cutting' && '✂️ বর্তমানে কাটিং চলছে এমন অর্ডার:'}
              {statusFilter === 'sewing' && '🧵 বর্তমানে সেলাই চলছে এমন অর্ডার:'}
              {statusFilter === 'received' && '📥 নতুন গ্রহণ করা অর্ডারসমূহ:'}
              {statusFilter === 'urgent' && '🚨 অতীব জরুরি ডেলিভারির অর্ডার:'}
              {statusFilter === 'due' && '💰 বকেয়া টাকা জমা বাকি থাকা অর্ডার:'}
              {statusFilter === 'cancelled' && '✕ বাতিলকৃত অর্ডার:'}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-800 font-bold font-mono text-[11px]">
              {filteredOrders.length} টি অর্ডার দেখানো হচ্ছে
            </span>
            {searchTerm.trim() && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200 font-bold text-[11px]">
                <span>সার্চ ({getSearchFieldShortLabel(searchField)}): "{searchTerm.trim()}"</span>
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="hover:text-rose-700 cursor-pointer"
                  title="সার্চ বাতিল করুন"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
          </div>

          {statusFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className="text-[11px] font-bold text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-0.5 cursor-pointer shrink-0 ml-2"
            >
              <span>সকল {orders.length}টি অর্ডার দেখুন</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <Scissors className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="text-slate-600 text-sm font-medium">এই ফিল্টারে কোনো অর্ডার পাওয়া যায়নি।</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const isDue = order.dueAmount > 0;
            const statusInfo = statusConfig[order.orderStatus] || statusConfig.received;

            return (
              <div
                key={order.id}
                className={`${statusInfo.cardBg} rounded-2xl border ${statusInfo.cardBorder} hover:shadow-md p-4 sm:p-5 transition-all shadow-xs`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  {/* Left Column: Order No, Customer & Meta */}
                  <div className="flex items-start gap-3.5">
                    {/* User Request: অবস্থান ভেদে কালার আলাদা হবে (অর্ডার গ্রহণ, সেলাই, ডেলিভারি ইত্যাদির জন্য আলাদা কালার) */}
                    <div className={`flex flex-col items-center justify-center px-2.5 py-1.5 min-w-[70px] rounded-xl ${statusInfo.tokenBadgeBg} ${statusInfo.tokenText} border ${statusInfo.tokenBadgeBorder} text-center shrink-0 shadow-2xs`}>
                      <span className="text-[10px] font-bold opacity-90">অর্ডার নং</span>
                      <span className="text-base font-black font-mono tracking-tight">#{order.tokenNo}</span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900">{order.customerName}</h3>
                        <a
                          href={`tel:${order.customerPhone}`}
                          className="inline-flex items-center gap-1 text-xs text-blue-700 font-mono font-semibold hover:underline"
                        >
                          <Phone className="w-3 h-3 text-blue-600" />
                          {order.customerPhone}
                        </a>
                        {order.isUrgent && (
                          <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3 text-rose-600" /> অতীব জরুরি
                          </span>
                        )}
                        <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${statusInfo.bg} ${statusInfo.color}`}>
                          {statusInfo.label}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          অর্ডার: {formatDisplayDate(order.orderDate)}
                        </span>
                        <span className="flex items-center gap-1 font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                          <Clock className="w-3.5 h-3.5 text-amber-600" />
                          ডেলিভারি: <strong>{formatDisplayDate(order.deliveryDate)}</strong>
                        </span>
                        {order.customerAddress && (
                          <span className="text-slate-500">({order.customerAddress})</span>
                        )}
                      </div>

                      {/* Items Brief */}
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {order.items.map((it) => (
                          <span
                            key={it.id}
                            className="inline-block px-2 py-0.5 rounded bg-white/80 border border-slate-200 text-[11px] text-slate-700 font-medium"
                          >
                            {it.title} ({it.quantity} পিস)
                            {it.styleDetails?.collarStyle ? ` • ${it.styleDetails.collarStyle}` : ''}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Middle Column: Status Control & Financials */}
                  <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-200/60">
                    {/* Status Dropdown */}
                    <div className="flex flex-col items-start lg:items-end">
                      <span className="text-[11px] text-slate-500 mb-0.5 font-medium">কাজের অবস্থা:</span>
                      <select
                        value={order.orderStatus}
                        onChange={(e) => {
                          const newStatus = e.target.value as OrderStatus;
                          onUpdateOrderStatus(order.id, newStatus);
                          if (newStatus === 'ready') {
                            onOpenSmsModal(order, 'ready');
                          } else if (newStatus === 'delivered' && order.dueAmount <= 0) {
                            onOpenSmsModal(order, 'delivered');
                          }
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border focus:outline-none cursor-pointer ${statusInfo.bg} ${statusInfo.color}`}
                      >
                        <option value="received">অর্ডার গ্রহণ</option>
                        <option value="cutting">✂️ কাটিং চলছে</option>
                        <option value="sewing">🧵 সেলাই চলছে</option>
                        <option value="ready">✓ রেডি / সম্পন্ন</option>
                        <option value="delivered">📦 ডেলিভারি হয়েছে</option>
                        <option value="cancelled">✕ বাতিল</option>
                      </select>
                    </div>

                    {/* Financials Card */}
                    <div className="flex items-center gap-3 bg-white/90 px-3 py-1.5 rounded-xl border border-slate-200 text-xs shadow-2xs">
                      <div>
                        <span className="text-[10px] text-slate-500 block">মোট বিল</span>
                        <span className="font-bold text-slate-800">৳{order.totalAmount}</span>
                      </div>
                      <div className="border-l border-slate-200 pl-3">
                        <span className="text-[10px] text-emerald-700 block font-bold">জমা</span>
                        <span className="font-bold text-emerald-700">৳{order.advancePaid}</span>
                      </div>
                      <div className="border-l border-slate-200 pl-3">
                        <span className="text-[10px] text-rose-700 block font-bold">বকেয়া</span>
                        <span className={`font-extrabold ${isDue ? 'text-rose-600' : 'text-slate-500'}`}>
                          ৳{order.dueAmount}
                        </span>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {order.orderStatus === 'ready' && (
                        <button
                          onClick={() => onUpdateOrderStatus(order.id, 'delivered')}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-xs transition cursor-pointer"
                          title="পোশাক ডেলিভারি দিন ও বাকি টাকা জমা নিন"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>ডেলিভারি দিন</span>
                        </button>
                      )}

                      {isDue && (
                        <button
                          onClick={() => handleStartPayment(order)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 text-xs font-bold transition cursor-pointer"
                          title="বকেয়া টাকা জমা করুন"
                        >
                          টাকা জমা
                        </button>
                      )}

                      {/* Repeat / Old Customer New Order keeping token & saved measurements */}
                      {onRepeatOrder && (
                        <button
                          onClick={() => onRepeatOrder(order)}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-bold border border-indigo-200 shadow-2xs transition cursor-pointer"
                          title="পুরাতন অর্ডার নং ও পূর্বের মাপ ঠিক রেখে নতুন অর্ডার নিন"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-indigo-600" />
                          <span>পুনরায় অর্ডার</span>
                        </button>
                      )}

                      {/* Edit / View (কাস্টমারের পুরো মাপ, মোবাইল, ঠিকানা, ডিজাইন দেখুন ও এডিট করুন) */}
                      {onEditMeasurement && (
                        <button
                          onClick={() => onEditMeasurement(order)}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold border border-blue-200 shadow-2xs transition cursor-pointer"
                          title="কাস্টমারের পুরো মাপ, মোবাইল নাম্বার, ঠিকানা ও ডিজাইন দেখুন এবং এডিট করুন"
                        >
                          <Eye className="w-3.5 h-3.5 text-blue-600" />
                          <span>এডিট / ভিউ</span>
                        </button>
                      )}

                      <button
                        onClick={() =>
                          onOpenSmsModal(
                            order,
                            order.orderStatus === 'ready'
                              ? 'ready'
                              : order.orderStatus === 'delivered'
                              ? 'delivered'
                              : 'confirmed'
                          )
                        }
                        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold border border-emerald-300 shadow-2xs transition cursor-pointer"
                        title="কাস্টমারকে SMS / হোয়াটসঅ্যাপ বার্তা পাঠান"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                        <span>SMS</span>
                      </button>

                      <button
                        onClick={() => onOpenPrintModal(order)}
                        id={`btn-print-order-${order.tokenNo}`}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold border border-slate-300 shadow-2xs transition cursor-pointer"
                        title="ক্যাশ মেমো ও কাটিং স্লিপ প্রিন্ট করুন"
                      >
                        <Printer className="w-3.5 h-3.5 text-blue-600" />
                        <span>রশিদ প্রিন্ট</span>
                      </button>

                      {/* Delete Order (User Request: অর্ডার তালিকা থেকেও তালিকা মুছে ফেলার অপশন দাও। যে কাস্টমারের পণ্য delivery হয়ে গেছে এরকম অর্ডার মুছে ফেলার অপশন থাকবে না তবে।) */}
                      {order.orderStatus !== 'delivered' && onDeleteOrder && (
                        <button
                          onClick={() => onDeleteOrder(order)}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold border border-rose-200 shadow-2xs transition cursor-pointer"
                          title="অর্ডার মুছে ফেলুন (সতর্কতা বার্তা আসবে)"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                          <span>মুছুন</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Karigor Management on Order Card (User Request: Assign Karigor directly here) */}
                <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5 bg-slate-50/80 p-2.5 rounded-xl text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5 text-slate-800 font-bold">
                      <Scissors className="w-3.5 h-3.5 text-blue-600" />
                      <span>কারিগর ম্যানেজমেন্ট:</span>
                    </div>

                    {order.items.length === 1 ? (
                      <div className="flex items-center gap-2">
                        <select
                          value={order.items[0].assignedKarigorId || ''}
                          onChange={(e) => onAssignKarigorToItem?.(order.id, order.items[0].id, e.target.value)}
                          className="bg-white border border-blue-300 text-blue-950 font-bold rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 shadow-2xs cursor-pointer"
                          title="এই অর্ডারের জন্য কারিগর নির্বাচন করুন"
                        >
                          <option value="">-- কারিগর নির্বাচন করুন --</option>
                          {karigors.map((kg) => (
                            <option key={kg.id} value={kg.id}>
                              {kg.name} ({kg.role} - মজুরি ৳{kg.ratePerPiece})
                            </option>
                          ))}
                        </select>
                        {order.items[0].assignedKarigorName && (
                          <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                            মজুরি: ৳{order.items[0].karigorWage || 0}
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        {order.items.map((it) => (
                          <div key={it.id} className="flex items-center gap-1.5 bg-white border border-slate-200 px-2.5 py-1 rounded-lg shadow-2xs">
                            <span className="font-semibold text-slate-700">{it.title}:</span>
                            <select
                              value={it.assignedKarigorId || ''}
                              onChange={(e) => onAssignKarigorToItem?.(order.id, it.id, e.target.value)}
                              className="font-bold text-blue-900 bg-transparent border-0 text-xs focus:outline-none cursor-pointer"
                              title={`${it.title}-এর জন্য কারিগর নির্বাচন`}
                            >
                              <option value="">-- কারিগর নির্বাচন --</option>
                              {karigors.map((kg) => (
                                <option key={kg.id} value={kg.id}>
                                  {kg.name} ({kg.role})
                                </option>
                              ))}
                            </select>
                            {it.assignedKarigorName && (
                              <span className="font-bold text-emerald-700 text-[10px] bg-emerald-50 px-1 rounded">৳{it.karigorWage || 0}</span>
                            )}
                          </div>
                        ))}

                        {/* Assign all items at once */}
                        <select
                          value=""
                          onChange={(e) => {
                            if (e.target.value) {
                              onAssignKarigorToOrder?.(order.id, e.target.value);
                            }
                          }}
                          className="bg-white border border-blue-200 text-blue-800 font-semibold rounded-lg px-2 py-1 text-[11px] focus:outline-none cursor-pointer shadow-2xs"
                          title="এক ক্লিকে এই অর্ডারের সব পোশাকে একই কারিগর দিন"
                        >
                          <option value="">+ সবগুলোতে এক কারিগর...</option>
                          {karigors.map((kg) => (
                            <option key={kg.id} value={kg.id}>
                              {kg.name} (সব আইটেমে)
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {order.items.some((it) => it.assignedKarigorName) ? (
                      <span className="text-[11px] font-semibold text-blue-800 bg-blue-100/70 border border-blue-200 px-2 py-0.5 rounded-md flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-blue-600" />
                        নির্ধারিত: {Array.from(new Set(order.items.map((it) => it.assignedKarigorName).filter(Boolean))).join(', ')}
                      </span>
                    ) : (
                      <span className="text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                        কারিগর নির্ধারণ বাকি
                      </span>
                    )}
                  </div>
                </div>

                {/* Inline Payment Collection Popup */}
                {payingOrderId === order.id && (
                  <div className="mt-3 p-3 bg-emerald-50/60 rounded-xl border border-emerald-300 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-emerald-700" />
                      <span className="text-xs font-bold text-emerald-950">
                        বকেয়া বিল আদায় (সর্বোচ্চ ৳{order.dueAmount}):
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="1"
                        max={order.dueAmount}
                        value={payAmount}
                        onChange={(e) => setPayAmount(parseInt(e.target.value) || 0)}
                        className="w-24 bg-white border border-emerald-300 rounded-lg px-2 py-1 text-xs text-emerald-800 font-bold focus:border-emerald-600 text-right"
                      />
                      <button
                        onClick={() => handleConfirmPayment(order.id)}
                        className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition cursor-pointer"
                      >
                        জমা নিশ্চিত করুন
                      </button>
                      <button
                        onClick={() => setPayingOrderId(null)}
                        className="px-2 py-1 rounded-lg bg-white text-slate-600 text-xs font-semibold hover:bg-slate-100 border border-slate-300 cursor-pointer"
                      >
                        বাতিল
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
