import React, { useState, useMemo } from 'react';
import { Order } from '../types';
import { Printer, X, Search, FileText, Phone, Calendar, Plus } from 'lucide-react';
import { formatDisplayDate } from '../utils/dateFormatter';
import {
  SearchFieldType,
  SEARCH_FIELD_OPTIONS,
  getSearchFieldPlaceholder,
  matchesOrderBySearchField,
} from '../utils/searchHelper';
import { sortOrdersSerialLatestTop } from '../utils/orderSort';

interface QuickPrintModalProps {
  orders: Order[];
  onClose: () => void;
  onOpenPrintMemo: (order: Order) => void;
  onOpenNewOrder?: () => void;
}

export const QuickPrintModal: React.FC<QuickPrintModalProps> = ({
  orders,
  onClose,
  onOpenPrintMemo,
  onOpenNewOrder,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchField, setSearchField] = useState<SearchFieldType>('all');

  const filteredOrders = useMemo(() => {
    const sorted = sortOrdersSerialLatestTop(orders);

    if (!searchQuery.trim()) return sorted;
    return sorted.filter((ord) => matchesOrderBySearchField(ord, searchQuery, searchField));
  }, [orders, searchQuery, searchField]);

  const handleRunSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      document.getElementById('quick-print-search-input')?.focus();
    }
  };

  const handleDirectA5Print = (order: Order) => {
    try {
      localStorage.setItem('tailor_direct_print_order', JSON.stringify(order));
    } catch {
      // ignore storage errors
    }
    const directUrl = `${window.location.origin}${window.location.pathname}?directPrint=true&orderId=${order.id}&tokenNo=${order.tokenNo}`;
    window.open(directUrl, '_blank');
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-4 animate-fadeIn"
    >
      <div className="w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center">
              <Printer className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black leading-tight">
                দ্রুত মেমো প্রিন্ট সেন্টার
              </h3>
              <p className="text-[11px] text-blue-100">
                যেকোনো অর্ডারের সরাসরি ১-পাতার A5 মেমো প্রিন্ট বা প্রিভিউ করুন
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
            title="বন্ধ করুন"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="p-3.5 border-b border-slate-200 bg-slate-50 shrink-0">
          <form onSubmit={handleRunSearch} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative flex-1 flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
              <input
                id="quick-print-search-input"
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={getSearchFieldPlaceholder(
                  searchField,
                  'মেমো নং (যেমন: 101), কাস্টমারের নাম বা মোবাইল নম্বর লিখুন...'
                )}
                className="w-full pl-9 pr-9 py-2 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  title="মুছে ফেলুন"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <select
                value={searchField}
                onChange={(e) => setSearchField(e.target.value as SearchFieldType)}
                title="কোন বিষয় দিয়ে খুঁজবেন তা নির্বাচন করুন"
                className="bg-white border border-slate-300 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                {SEARCH_FIELD_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    বিষয়: {opt.shortLabel}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                className="flex items-center justify-center gap-1 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition cursor-pointer shrink-0"
              >
                <Search className="w-3.5 h-3.5" />
                <span>সার্চ</span>
              </button>
            </div>
          </form>
        </div>

        {/* Orders List */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
          {filteredOrders.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <Printer className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-700">
                  {orders.length === 0 ? 'এখনো কোনো অর্ডার তৈরি করা হয়নি' : 'কোনো অর্ডার খুঁজে পাওয়া যায়নি'}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {orders.length === 0
                    ? 'প্রথমে একটি নতুন অর্ডার তৈরি করলে এখান থেকে দ্রুত প্রিন্ট করতে পারবেন'
                    : 'অন্য মেমো নম্বর, নাম বা মোবাইল নম্বর দিয়ে চেষ্টা করুন'}
                </p>
              </div>
              {orders.length === 0 && onOpenNewOrder && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenNewOrder();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>নতুন অর্ডার তৈরি করুন</span>
                </button>
              )}
            </div>
          ) : (
            filteredOrders.map((ord, index) => {
              const totalPieces = ord.items.reduce((sum, item) => sum + (item.quantity || 1), 0);
              const dressSummary = ord.items.map((i) => i.title).join(', ');

              return (
                <div
                  key={ord.id}
                  className={`p-3 rounded-xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    index === 0 && !searchQuery
                      ? 'bg-blue-50/70 border-blue-300 shadow-2xs'
                      : 'bg-white border-slate-200 hover:border-blue-300 hover:bg-slate-50/70'
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg bg-slate-900 text-white font-mono font-black text-xs">
                        #{ord.tokenNo}
                      </span>
                      <span className="font-bold text-sm text-slate-900">
                        {ord.customerName}
                      </span>
                      {index === 0 && !searchQuery && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                          সর্বশেষ অর্ডার
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                      <span className="flex items-center gap-1 font-mono">
                        <Phone className="w-3 h-3 text-slate-400" />
                        {ord.customerPhone}
                      </span>
                      <span>•</span>
                      <span className="font-medium text-slate-800">
                        {dressSummary} ({totalPieces} পিস)
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-rose-700 font-semibold">
                        <Calendar className="w-3 h-3" />
                        ডেলিভারি: {formatDisplayDate(ord.deliveryDate)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenPrintMemo(ord);
                      }}
                      className="flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-bold transition cursor-pointer"
                      title="মেমো প্রিভিউ ও পেপার সেটিংস দেখুন"
                    >
                      <FileText className="w-3.5 h-3.5 text-slate-600" />
                      <span>প্রিভিউ</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDirectA5Print(ord)}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black shadow-xs hover:shadow-md transition cursor-pointer active:scale-98"
                      title="সরাসরি ১-পাতার পরিষ্কার A5 মেমো প্রিন্ট করুন"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>A5 প্রিন্ট</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
