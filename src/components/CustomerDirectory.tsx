import React, { useState } from 'react';
import { Customer, Order, OrderStatus } from '../types';
import { 
  Search, 
  UserPlus, 
  Phone, 
  MapPin, 
  Scissors, 
  PlusCircle, 
  History, 
  Edit3, 
  FileDown, 
  Ruler, 
  Wallet, 
  Tag, 
  Receipt, 
  Trash2,
  Package,
  Users,
  Clock,
  Calendar,
  AlertTriangle,
  Printer,
  MessageSquare,
  CheckCircle2,
  Eye,
  X
} from 'lucide-react';
import { exportCustomersToCSV } from '../utils/storage';
import { formatDisplayDate } from '../utils/dateFormatter';
import { SmsTemplateType } from '../utils/smsHelper';
import {
  SearchFieldType,
  SEARCH_FIELD_OPTIONS,
  getSearchFieldPlaceholder,
  getSearchFieldShortLabel,
  matchesOrderBySearchField,
  matchesCustomerBySearchField,
} from '../utils/searchHelper';
import { sortOrdersSerialLatestTop } from '../utils/orderSort';

interface CustomerDirectoryProps {
  customers: Customer[];
  orders: Order[];
  onAddNewOrderForCustomer: (customer: Customer) => void;
  onViewCustomerHistory: (customer: Customer) => void;
  onOpenNewCustomerModal: () => void;
  onEditCustomer?: (customer: Customer, order?: Order) => void;
  onEditOrder?: (order: Order) => void;
  onDeleteCustomer?: (customer: Customer) => void;
  onAddPayment?: (customer: Customer) => void;
  onOpenPrintMemo?: (order: Order) => void;
  onUpdateOrderStatus?: (orderId: string, newStatus: OrderStatus) => void;
  onDeleteOrder?: (order: Order) => void;
  onOpenSmsModal?: (order: Order, defaultTemplate?: SmsTemplateType) => void;
}

export const CustomerDirectory: React.FC<CustomerDirectoryProps> = ({
  customers,
  orders,
  onAddNewOrderForCustomer,
  onViewCustomerHistory,
  onOpenNewCustomerModal,
  onEditCustomer,
  onEditOrder,
  onDeleteCustomer,
  onAddPayment,
  onOpenPrintMemo,
  onUpdateOrderStatus,
  onDeleteOrder,
  onOpenSmsModal,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchField, setSearchField] = useState<SearchFieldType>('all');
  const [searchPulse, setSearchPulse] = useState(false);
  // User Request: "কাস্টমার অর্ডার অপশনে শুধু যে সকল পণ্য অর্ডার গ্রহণ করা হয়েছে এখন পর্যন্ত ডেলিভারি সম্পন্ন হয়নি সকল পণ্যের তালিকা থাকবে। এবং সেখান থেকে তার অবস্থান নির্ধারণ করা যাবে।"
  const [activeSubTab, setActiveSubTab] = useState<'undelivered_orders' | 'all_customers'>('undelivered_orders');

  const handleRunSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) {
      document.getElementById('search-customers-input')?.focus();
      return;
    }
    setSearchPulse(true);
    setTimeout(() => setSearchPulse(false), 700);
  };

  // Undelivered orders (received, cutting, sewing, ready)
  const undeliveredOrders = orders.filter((o) => o.orderStatus !== 'delivered' && o.orderStatus !== 'cancelled');

  const filteredUndeliveredOrders = undeliveredOrders.filter((o) => {
    const cust = customers.find((c) => c.id === o.customerId);
    return matchesOrderBySearchField(o, searchTerm, searchField, cust?.altPhone);
  });

  const filteredCustomers = customers.filter((c) => {
    const customerOrders = orders.filter((o) => o.customerId === c.id);
    return matchesCustomerBySearchField(c, customerOrders, searchTerm, searchField);
  });

  const statusConfig: Record<OrderStatus, { label: string; color: string; bg: string }> = {
    received: { label: 'অর্ডার গ্রহণ', color: 'text-sky-800', bg: 'bg-sky-100 border-sky-300' },
    cutting: { label: '✂️ কাটিং চলছে', color: 'text-amber-900', bg: 'bg-amber-100 border-amber-300' },
    sewing: { label: '🧵 সেলাই চলছে', color: 'text-indigo-900', bg: 'bg-indigo-100 border-indigo-300' },
    ready: { label: '✓ রেডি / প্রস্তুত', color: 'text-emerald-900', bg: 'bg-emerald-100 border-emerald-300' },
    delivered: { label: '📦 ডেলিভারি হয়েছে', color: 'text-slate-700', bg: 'bg-slate-200 border-slate-300' },
    cancelled: { label: '✕ বাতিল', color: 'text-rose-900', bg: 'bg-rose-100 border-rose-300' }
  };

  return (
    <div className="space-y-4">
      {/* Sub Tabs: 1. চলমান কাস্টমার অর্ডার (ডেলিভারি বাকি) | 2. কাস্টমার ডিরেক্টরি ও সেভ করা মাপ */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2.5 sm:p-3 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveSubTab('undelivered_orders')}
            id="subtab-undelivered-orders"
            className={`flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
              activeSubTab === 'undelivered_orders'
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm ring-1 ring-emerald-500/30'
                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>১. চলমান কাস্টমার অর্ডার (ডেলিভারি বাকি)</span>
            <span className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
              activeSubTab === 'undelivered_orders' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-900'
            }`}>
              {undeliveredOrders.length}
            </span>
          </button>

          <button
            onClick={() => setActiveSubTab('all_customers')}
            id="subtab-all-customers"
            className={`flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
              activeSubTab === 'all_customers'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm ring-1 ring-blue-500/30'
                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>২. কাস্টমারদের সেভ করা মাপ ({customers.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {activeSubTab === 'all_customers' && (
            <button
              onClick={() => exportCustomersToCSV(customers)}
              title="সব কাস্টমারের তালিকা ও মাপ Excel (CSV) হিসেবে এক্সপোর্ট করুন"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold border border-slate-200 transition cursor-pointer shadow-2xs"
            >
              <FileDown className="w-4 h-4 text-emerald-600" />
              <span className="hidden sm:inline">Excel Export</span>
            </button>
          )}

          <button
            onClick={onOpenNewCustomerModal}
            id="btn-add-new-customer"
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs sm:text-sm font-bold shadow-md shadow-emerald-600/20 transition-all cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>+ নতুন কাস্টমার ও পোশাক</span>
          </button>
        </div>
      </div>

      {/* Search Input Bar */}
      <div
        className={`bg-white p-4 sm:p-5 rounded-3xl border shadow-sm space-y-2 transition-colors ${
          searchPulse ? 'border-blue-400 ring-2 ring-blue-300' : 'border-slate-200/90'
        }`}
      >
        <form onSubmit={handleRunSearch} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              id="search-customers-input"
              placeholder={getSearchFieldPlaceholder(
                searchField,
                activeSubTab === 'undelivered_orders'
                  ? 'চলমান অর্ডারের মেমো (#101), কাস্টমারের নাম, ফোন বা পোশাক দিয়ে খুঁজুন...'
                  : 'কাস্টমারের নাম, অর্ডার নং (#101), মোবাইল নম্বর বা ঠিকানা দিয়ে খুঁজুন...'
              )}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50/80 border border-slate-200 rounded-xl pl-10 pr-8 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                title="মুছে ফেলুন"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              id="search-customers-field"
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
              id="btn-search-customers"
              className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-98 text-white font-bold text-xs sm:text-sm shadow-xs transition cursor-pointer shrink-0"
              title="সিলেক্ট করা বিষয় দিয়ে সার্চ করুন"
            >
              <Search className="w-4 h-4" />
              <span>সার্চ</span>
            </button>
          </div>
        </form>

        {searchTerm.trim() && (
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200 font-bold">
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
          </div>
        )}
      </div>

      {/* ================= VIEW 1: চলমান কাস্টমার অর্ডার (ডেলিভারি বাকি) ================= */}
      {/* User Request: "কাস্টমার অর্ডার অপশনে শুধু যে সকল পণ্য অর্ডার গ্রহণ করা হয়েছে এখন পর্যন্ত ডেলিভারি সম্পন্ন হয়নি সকল পণ্যের তালিকা থাকবে। এবং সেখান থেকে তার অবস্থান নির্ধারণ করা যাবে।" */}
      {activeSubTab === 'undelivered_orders' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-600 px-1">
            <span>
              চলমান সক্রিয় অর্ডার (ডেলিভারি বাকি): <strong className="text-slate-900">{filteredUndeliveredOrders.length}</strong> টি
            </span>
            <span className="text-emerald-700 font-semibold hidden sm:inline">
              ✓ এখান থেকে সরাসরি কাজের অবস্থা নির্ধারণ করতে পারবেন
            </span>
          </div>

          {filteredUndeliveredOrders.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
              <Package className="w-10 h-10 text-slate-400 mx-auto mb-2" />
              <p className="text-slate-700 font-bold text-sm">কোনো চলমান অর্ডার পাওয়া যায়নি।</p>
              <p className="text-slate-500 text-xs mt-1">যে সকল পণ্য অর্ডার গ্রহণ করা হয়েছে কিন্তু ডেলিভারি বাকি তা এখানে দেখা যাবে।</p>
              <button
                onClick={onOpenNewCustomerModal}
                className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs"
              >
                <PlusCircle className="w-4 h-4" />
                নতুন অর্ডার গ্রহণ করুন
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredUndeliveredOrders.map((order) => {
                const statusInfo = statusConfig[order.orderStatus] || statusConfig.received;
                const cust = customers.find((c) => c.id === order.customerId);

                return (
                  <div
                    key={order.id}
                    className="bg-white rounded-2xl border border-slate-200 hover:border-emerald-300 hover:shadow-md p-4 sm:p-5 transition-all shadow-xs"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      {/* Left: Token, Customer & Meta */}
                      <div className="flex items-start gap-3.5">
                        <div className="flex flex-col items-center justify-center px-2.5 py-1.5 min-w-[70px] rounded-xl bg-amber-400 text-slate-950 font-black border-2 border-slate-900 text-center shrink-0 shadow-2xs">
                          <span className="text-[10px] uppercase font-bold">অর্ডার নং</span>
                          <span className="text-base sm:text-lg font-mono tracking-tight">#{order.tokenNo}</span>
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

                          {/* Items */}
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {order.items.map((it) => (
                              <span
                                key={it.id}
                                className="inline-block px-2 py-0.5 rounded bg-slate-50 border border-slate-200 text-[11px] text-slate-700 font-medium"
                              >
                                {it.title} ({it.quantity} পিস)
                                {it.styleDetails?.collarStyle ? ` • ${it.styleDetails.collarStyle}` : ''}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Middle & Right: Status Dropdown & Actions */}
                      <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                        {/* Status Select (User Request: এবং সেখান থেকে তার অবস্থান নির্ধারণ করা যাবে) */}
                        <div className="flex flex-col items-start lg:items-end">
                          <span className="text-[11px] text-slate-500 mb-0.5 font-medium">অবস্থান নির্ধারণ:</span>
                          <select
                            value={order.orderStatus}
                            onChange={(e) => {
                              const newStatus = e.target.value as OrderStatus;
                              onUpdateOrderStatus?.(order.id, newStatus);
                              if (newStatus === 'ready') {
                                onOpenSmsModal?.(order, 'ready');
                              } else if (newStatus === 'delivered' && order.dueAmount <= 0) {
                                onOpenSmsModal?.(order, 'delivered');
                              }
                            }}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold border focus:outline-none cursor-pointer ${statusInfo.bg} ${statusInfo.color}`}
                          >
                            <option value="received">অর্ডার গ্রহণ</option>
                            <option value="cutting">✂️ কাটিং চলছে</option>
                            <option value="sewing">🧵 সেলাই চলছে</option>
                            <option value="ready">✓ রেডি / প্রস্তুত</option>
                            <option value="delivered">📦 ডেলিভারি হয়েছে</option>
                          </select>
                        </div>

                        {/* Financials Card */}
                        <div className="flex items-center gap-3 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 text-xs">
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
                            <span className={`font-extrabold ${order.dueAmount > 0 ? 'text-rose-600' : 'text-slate-500'}`}>
                              ৳{order.dueAmount}
                            </span>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          {/* Print Memo */}
                          {onOpenPrintMemo && (
                            <button
                              onClick={() => onOpenPrintMemo(order)}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold border border-slate-300 shadow-2xs transition cursor-pointer"
                              title="ক্যাশ মেমো ও কাটিং স্লিপ প্রিন্ট করুন"
                            >
                              <Printer className="w-3.5 h-3.5 text-blue-600" />
                              <span>রশিদ প্রিন্ট</span>
                            </button>
                          )}

                          {/* Edit / View (কাস্টমারের পুরো মাপ, মোবাইল, ঠিকানা, ডিজাইন দেখুন ও এডিট করুন) */}
                          {(onEditOrder || (cust && onEditCustomer)) && (
                            <button
                              onClick={() => {
                                if (onEditOrder) {
                                  onEditOrder(order);
                                } else if (cust && onEditCustomer) {
                                  onEditCustomer(cust, order);
                                }
                              }}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold border border-blue-200 shadow-2xs transition cursor-pointer"
                              title="কাস্টমারের পুরো মাপ, মোবাইল নাম্বার, ঠিকানা ও ডিজাইন দেখুন এবং এডিট করুন"
                            >
                              <Eye className="w-3.5 h-3.5 text-blue-600" />
                              <span>এডিট / ভিউ</span>
                            </button>
                          )}

                          {/* SMS */}
                          {onOpenSmsModal && (
                            <button
                              onClick={() => onOpenSmsModal(order, order.orderStatus === 'ready' ? 'ready' : 'confirmed')}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold border border-emerald-300 shadow-2xs transition cursor-pointer"
                              title="SMS পাঠান"
                            >
                              <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                              <span>SMS</span>
                            </button>
                          )}

                          {/* Delete Order (User Request: অর্ডার তালিকা থেকেও তালিকা মুছে ফেলার অপশন দাও) */}
                          {onDeleteOrder && (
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
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================= VIEW 2: কাস্টমারদের সেভ করা মাপ ও ডিরেক্টরি ================= */}
      {activeSubTab === 'all_customers' && (
        <div className="space-y-3">
          {/* Customer Count Badge */}
          <div className="flex items-center justify-between text-xs text-slate-500 px-1">
            <span>মোট নিবন্ধিত কাস্টমার: <strong className="text-slate-800">{filteredCustomers.length}</strong> জন</span>
            <span>পাঞ্জাবি স্পেশালিস্ট মাপ সেভ করা থাকে যাতে প্রতিবার মাপ নিতে না হয়</span>
          </div>

          {/* Customer Cards Grid */}
          {filteredCustomers.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
              <p className="text-slate-500 text-sm">কোনো কাস্টমার পাওয়া যায়নি।</p>
              <button
                onClick={onOpenNewCustomerModal}
                className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs"
              >
                <UserPlus className="w-4 h-4" />
                নতুন কাস্টমার যুক্ত করুন
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredCustomers.map((customer) => {
                const customerOrders = sortOrdersSerialLatestTop(
                  orders.filter((o) => o.customerId === customer.id)
                );
                const customerDue = customerOrders.reduce((sum, o) => sum + (o.dueAmount || 0), 0);
                const punjabiMeas = customer.savedMeasurements?.punjabi;
                const pajamaMeas = customer.savedMeasurements?.pajama;

                return (
                  <div
                    key={customer.id}
                    className="bg-white rounded-2xl border border-slate-200 hover:border-blue-300 transition-all flex flex-col p-4 shadow-xs hover:shadow-sm"
                  >
                    {/* Header */}
                    <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <h3 className="font-bold text-base text-slate-900 flex items-center gap-1.5">
                          {customer.name}
                        </h3>
                        <div className="flex items-center gap-2 mt-1">
                          <a
                            href={`tel:${customer.phone}`}
                            className="inline-flex items-center gap-1 text-xs text-blue-700 font-semibold font-mono hover:underline"
                          >
                            <Phone className="w-3 h-3 text-blue-600" />
                            {customer.phone}
                          </a>
                          {customer.altPhone && (
                            <span className="text-[11px] text-slate-500 font-mono">
                              / {customer.altPhone}
                            </span>
                          )}
                        </div>
                        {customer.address && (
                          <p className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">{customer.address}</span>
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col items-end gap-1">
                        <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[11px] font-bold font-mono text-blue-700 border border-blue-200">
                          {customerOrders.length} টি অর্ডার
                        </span>
                        {customerDue > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-rose-50 text-[11px] font-extrabold font-mono text-rose-600 border border-rose-200">
                            বকেয়া ৳{customerDue}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Order Numbers Badges (User Request: কাস্টমার তালিকায় অর্ডার নং প্রদর্শন) */}
                    <div className="py-2 px-2.5 my-2 rounded-xl bg-gradient-to-r from-emerald-50/60 via-teal-50/40 to-slate-50 border border-emerald-200/80 flex flex-wrap items-center justify-between gap-1.5 shadow-2xs">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                        <Tag className="w-3.5 h-3.5 text-emerald-600" />
                        <span>অর্ডার নং:</span>
                      </div>

                      {customerOrders.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {customerOrders.map((ord) => (
                            <button
                              key={ord.id}
                              type="button"
                              onClick={() => {
                                if (onOpenPrintMemo) {
                                  onOpenPrintMemo(ord);
                                } else {
                                  onViewCustomerHistory(customer);
                                }
                              }}
                              title={`অর্ডার #${ord.tokenNo} (${ord.orderStatus === 'delivered' ? 'ডেলিভারি সম্পন্ন' : ord.orderStatus === 'ready' ? 'রেডি' : 'চলমান'}) - মেমো ও বিবরণ দেখতে ক্লিক করুন`}
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-950 border border-emerald-300 font-mono font-black text-xs transition cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                            >
                              <span className="text-emerald-700 font-bold">#</span>
                              <span className="font-extrabold text-sm">{ord.tokenNo}</span>
                              {ord.dueAmount > 0 && (
                                <span className="text-[10px] font-bold text-rose-700 bg-rose-100/90 px-1 py-0.2 rounded border border-rose-300">
                                  বকেয়া ৳{ord.dueAmount}
                                </span>
                              )}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">এখনো কোনো অর্ডার নেই</span>
                      )}
                    </div>

                    {/* Measurements Snapshot */}
                    <div className="my-3 flex-1 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700 flex items-center gap-1">
                          <Ruler className="w-3.5 h-3.5 text-blue-600" /> সেভ করা মাপ (Saved Measurements)
                        </span>
                        <div className="flex items-center gap-2">
                          {onEditCustomer && (
                            <button
                              onClick={() => onEditCustomer(customer, customerOrders[0])}
                              className="text-[11px] text-blue-700 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                              title="কাস্টমারের পুরো মাপ, মোবাইল, ঠিকানা ও ডিজাইন দেখুন ও এডিট করুন"
                            >
                              <Eye className="w-3 h-3 text-blue-600" />
                              <span>এডিট / ভিউ</span>
                            </button>
                          )}
                          {onDeleteCustomer && (
                            <button
                              onClick={() => onDeleteCustomer(customer)}
                              className="text-[11px] text-rose-600 hover:text-rose-800 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                              title="কাস্টমার ডিলিট করুন"
                            >
                              <Trash2 className="w-3 h-3 text-rose-500" />
                              <span>ডিলিট</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {punjabiMeas ? (
                        <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200 text-xs">
                          <div className="flex justify-between items-center mb-1 text-[11px] text-slate-500 font-semibold">
                            <span className="font-bold text-blue-800">পাঞ্জাবির মাপ:</span>
                            <span>ইঞ্চি</span>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
                            <div className="bg-white rounded-lg p-1 border border-slate-200 shadow-2xs">
                              <span className="text-[9px] text-slate-500 block font-medium">লম্বা</span>
                              <span className="font-bold text-slate-800">{punjabiMeas.length || '-'}</span>
                            </div>
                            <div className="bg-white rounded-lg p-1 border border-slate-200 shadow-2xs">
                              <span className="text-[9px] text-slate-500 block font-medium">বুক</span>
                              <span className="font-bold text-slate-800">{punjabiMeas.chest || '-'}</span>
                            </div>
                            <div className="bg-emerald-50 rounded-lg p-1 border border-emerald-300 shadow-2xs">
                              <span className="text-[9px] text-emerald-800 block font-bold">বুকের লুজ</span>
                              <span className="font-bold text-emerald-950">{punjabiMeas.chestLoose || '-'}</span>
                            </div>
                            <div className="bg-white rounded-lg p-1 border border-slate-200 shadow-2xs">
                              <span className="text-[9px] text-slate-500 block font-medium">পুট</span>
                              <span className="font-bold text-slate-800">{punjabiMeas.shoulder || '-'}</span>
                            </div>
                            <div className="bg-white rounded-lg p-1 border border-slate-200 shadow-2xs">
                              <span className="text-[9px] text-slate-500 block font-medium">হাতা</span>
                              <span className="font-bold text-slate-800">{punjabiMeas.sleeve || '-'}</span>
                            </div>
                            <div className="bg-white rounded-lg p-1 border border-slate-200 shadow-2xs">
                              <span className="text-[9px] text-slate-500 block font-medium">মুহুরী</span>
                              <span className="font-bold text-slate-800">{punjabiMeas.cuff || '-'}</span>
                            </div>
                            <div className="bg-white rounded-lg p-1 border border-slate-200 shadow-2xs">
                              <span className="text-[9px] text-slate-500 block font-medium">কলার</span>
                              <span className="font-bold text-slate-800">{punjabiMeas.collar || '-'}</span>
                            </div>
                            <div className="bg-emerald-50 rounded-lg p-1 border border-emerald-300 shadow-2xs">
                              <span className="text-[9px] text-emerald-800 block font-bold">কলারের লুজ</span>
                              <span className="font-bold text-emerald-950">{punjabiMeas.collarLoose || '-'}</span>
                            </div>
                            <div className="bg-white rounded-lg p-1 border border-slate-200 shadow-2xs">
                              <span className="text-[9px] text-slate-500 block font-medium">ঘের</span>
                              <span className="font-bold text-slate-800">{punjabiMeas.flare || '-'}</span>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-slate-50/50 rounded-xl p-3 border border-dashed border-slate-200 text-center">
                          <span className="text-xs text-slate-400">পাঞ্জাবির মাপ এখনো সেভ করা হয়নি</span>
                        </div>
                      )}

                      {pajamaMeas && (
                        <div className="bg-slate-50 rounded-xl p-2 border border-slate-200 text-xs">
                          <div className="flex justify-between items-center mb-1 text-[11px] text-slate-500 font-semibold">
                            <span className="font-bold text-indigo-800">পায়জামার মাপ:</span>
                            <span>ইঞ্চি</span>
                          </div>
                          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 text-center text-[11px]">
                            <div className="bg-white rounded p-1 border border-slate-200">
                              <span className="text-[9px] text-slate-500 block">লম্বা</span>
                              <span className="font-bold">{pajamaMeas.length || '-'}</span>
                            </div>
                            <div className="bg-white rounded p-1 border border-slate-200">
                              <span className="text-[9px] text-slate-500 block">কোমর</span>
                              <span className="font-bold">{pajamaMeas.waist || '-'}</span>
                            </div>
                            <div className="bg-white rounded p-1 border border-slate-200">
                              <span className="text-[9px] text-slate-500 block">মুহুরী</span>
                              <span className="font-bold">{pajamaMeas.bottom || '-'}</span>
                            </div>
                            <div className="bg-white rounded p-1 border border-slate-200">
                              <span className="text-[9px] text-slate-500 block">রান</span>
                              <span className="font-bold">{pajamaMeas.thigh || '-'}</span>
                            </div>
                            <div className="bg-white rounded p-1 border border-slate-200">
                              <span className="text-[9px] text-slate-500 block">হাই</span>
                              <span className="font-bold">{pajamaMeas.crotch || '-'}</span>
                            </div>
                            <div className="bg-white rounded p-1 border border-slate-200">
                              <span className="text-[9px] text-slate-500 block">কোমরের ধরন</span>
                              <span className="font-bold">{pajamaMeas.beltOrElastic || '-'}</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="border-t border-slate-100 pt-3 flex flex-wrap items-center justify-between gap-2 mt-auto">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => onViewCustomerHistory(customer)}
                          id={`btn-history-${customer.id}`}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
                          title="এই কাস্টমারের পূর্বের সব অর্ডারের ইতিহাস দেখুন"
                        >
                          <History className="w-3.5 h-3.5 text-blue-600" />
                          <span>ইতিহাস ({customerOrders.length})</span>
                        </button>

                        {onEditCustomer && (
                          <button
                            onClick={() => onEditCustomer(customer, customerOrders[0])}
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold border border-blue-200 transition cursor-pointer"
                            title="কাস্টমারের পুরো মাপ, মোবাইল, ঠিকানা ও ডিজাইন দেখুন এবং এডিট করুন"
                          >
                            <Edit3 className="w-3.5 h-3.5 text-blue-600" />
                            <span>এডিট / ভিউ</span>
                          </button>
                        )}

                        {onDeleteCustomer && (
                          <button
                            onClick={() => onDeleteCustomer(customer)}
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold border border-rose-200 transition cursor-pointer"
                            title="কাস্টমার ডিলিট করুন"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                            <span>ডিলিট</span>
                          </button>
                        )}

                        {customerDue > 0 && onAddPayment && (
                          <button
                            onClick={() => onAddPayment(customer)}
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-300 transition cursor-pointer shadow-2xs"
                            title="বকেয়া টাকা জমা নিন"
                          >
                            <Wallet className="w-3.5 h-3.5 text-emerald-600" />
                            <span>টাকা জমা</span>
                          </button>
                        )}
                      </div>

                      <button
                        onClick={() => onAddNewOrderForCustomer(customer)}
                        id={`btn-add-order-${customer.id}`}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-xs transition cursor-pointer"
                      >
                        <Scissors className="w-3.5 h-3.5" />
                        <span>নতুন পোশাক</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
