import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'motion/react';
import { Order, AppSettings, SHOP_INFO, DRESS_TYPE_LABELS } from '../types';
import { formatDisplayDate } from '../utils/dateFormatter';
import {
  X,
  Printer,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Phone,
  PackageCheck,
} from 'lucide-react';

interface DateDeliveryListModalProps {
  orders: Order[];
  initialDate?: string;
  settings?: AppSettings;
  onOpenPrintMemo?: (order: Order) => void;
  onClose: () => void;
}

const BENGALI_DAYS_FULL = [
  'রবিবার',
  'সোমবার',
  'মঙ্গলবার',
  'বুধবার',
  'বৃহস্পতিবার',
  'শুক্রবার',
  'শনিবার',
];

function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftDateStr(dateStr: string, daysDelta: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return getTodayDateStr();
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + daysDelta);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export const DateDeliveryListModal: React.FC<DateDeliveryListModalProps> = ({
  orders,
  initialDate,
  settings,
  onOpenPrintMemo,
  onClose,
}) => {
  const [selectedDate, setSelectedDate] = useState<string>(initialDate || getTodayDateStr());
  const [statusFilter, setStatusFilter] = useState<'pending' | 'all' | 'ready'>('pending');

  const shop = settings?.shopInfo || SHOP_INFO;
  const shopPhones = shop.altPhone
    ? [shop.phone, shop.altPhone].filter(Boolean).join(', ')
    : shop.phone || '';

  // Orders matching selected delivery date & filter, sorted by tokenNo ascending for tidy list
  const dateOrders = useMemo(() => {
    return orders
      .filter((ord) => {
        if (!ord.deliveryDate || ord.orderStatus === 'cancelled') return false;
        if (ord.deliveryDate !== selectedDate) return false;
        if (statusFilter === 'pending') return ord.orderStatus !== 'delivered';
        if (statusFilter === 'ready') return ord.orderStatus === 'ready';
        return true;
      })
      .sort((a, b) => (Number(a.tokenNo) || 0) - (Number(b.tokenNo) || 0));
  }, [orders, selectedDate, statusFilter]);

  const totalPiecesCount = useMemo(() => {
    return dateOrders.reduce((sum, ord) => {
      const orderQty = (ord.items || []).reduce((s, it) => s + (Number(it.quantity) || 1), 0);
      return sum + orderQty;
    }, 0);
  }, [dateOrders]);

  const selectedDayName = useMemo(() => {
    if (!selectedDate) return '';
    const [y, m, d] = selectedDate.split('-').map(Number);
    if (!y || !m || !d) return '';
    return BENGALI_DAYS_FULL[new Date(y, m - 1, d).getDay()] || '';
  }, [selectedDate]);

  const handlePrintA5 = () => {
    const printElem = document.getElementById('printable-date-delivery-list');
    if (!printElem) {
      window.print();
      return;
    }

    try {
      let iframe = document.getElementById('tailor-a5-delivery-list-frame') as HTMLIFrameElement | null;
      if (!iframe) {
        iframe = document.createElement('iframe');
        iframe.id = 'tailor-a5-delivery-list-frame';
        iframe.style.position = 'fixed';
        iframe.style.bottom = '0';
        iframe.style.right = '0';
        iframe.style.width = '148mm';
        iframe.style.height = '210mm';
        iframe.style.border = 'none';
        iframe.style.opacity = '0.01';
        iframe.style.pointerEvents = 'none';
        iframe.style.zIndex = '-9999';
        document.body.appendChild(iframe);
      }

      const doc = iframe.contentWindow?.document;
      if (!doc) {
        window.print();
        return;
      }

      const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
        .map((el) => el.outerHTML)
        .join('\n');

      doc.open();
      doc.write(`<!doctype html>
<html lang="bn">
<head>
  <meta charset="UTF-8">
  <base href="${window.location.origin}/">
  <title>ডেলিভারি তালিকা (${formatDisplayDate(selectedDate)}) - A5</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
  ${styles}
  <style>
    @page {
      size: A5 portrait;
      margin: 7mm !important;
    }
    *, *::before, *::after {
      box-sizing: border-box !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      background: #ffffff !important;
      color: #0f172a !important;
      margin: 0 !important;
      padding: 0 !important;
      width: 100% !important;
      height: auto !important;
      overflow: visible !important;
      font-family: 'Hind Siliguri', system-ui, sans-serif !important;
    }
    #printable-date-delivery-list {
      width: 100% !important;
      max-width: 134mm !important;
      margin: 0 auto !important;
      padding: 0 !important;
      border: none !important;
      box-shadow: none !important;
      background: #ffffff !important;
    }
    table {
      width: 100% !important;
      border-collapse: collapse !important;
    }
    thead {
      display: table-header-group !important;
    }
    tfoot {
      display: table-row-group !important;
    }
    tr {
      page-break-inside: avoid !important;
      break-inside: avoid !important;
    }
    .print-order-no {
      display: inline-block !important;
      visibility: visible !important;
      font-size: 15pt !important;
      line-height: 1.1 !important;
      font-weight: 900 !important;
      color: #000000 !important;
      white-space: nowrap !important;
    }
    .no-print {
      display: none !important;
    }
  </style>
</head>
<body>
  <div id="printable-date-delivery-list">
    ${printElem.innerHTML}
  </div>
</body>
</html>`);
      doc.close();

      setTimeout(() => {
        if (iframe?.contentWindow) {
          iframe.contentWindow.focus();
          iframe.contentWindow.print();
        }
      }, 350);
    } catch {
      window.print();
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        e.stopPropagation();
        handlePrintA5();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [selectedDate, statusFilter, dateOrders]);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto print:hidden"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 12 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-slate-100 w-full max-w-4xl rounded-3xl border border-slate-300 shadow-2xl overflow-hidden flex flex-col max-h-[94vh] my-auto"
      >
        {/* Top Modal Header */}
        <div className="bg-gradient-to-r from-slate-900 via-teal-900 to-emerald-900 px-4 sm:px-6 py-4 text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-400 text-slate-950 shadow-sm">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold leading-tight">
                তারিখ অনুযায়ী পণ্য ডেলিভারি তালিকা (A5 সাইজ)
              </h2>
              <p className="text-[11px] text-emerald-200/90">
                তারিখ নির্বাচন করে অর্ডার নং, গ্রাহকের নাম, মোবাইল নম্বর, পোশাকের নাম ও পরিমাণ দেখুন ও A5 প্রিন্ট করুন
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              id="btn-print-a5-delivery-list"
              onClick={handlePrintA5}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-black shadow-md transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>A5 সাইজে প্রিন্ট করুন</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              title="বন্ধ করুন"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Date Picker & Filter Toolbar */}
        <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
          {/* Date Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftDateStr(d, -1))}
              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 transition cursor-pointer"
              title="আগের দিন"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5">
              <Calendar className="w-4 h-4 text-blue-600 shrink-0" />
              <input
                type="date"
                id="delivery-list-date-picker"
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value) setSelectedDate(e.target.value);
                }}
                className="bg-transparent text-xs sm:text-sm font-mono font-bold text-slate-900 focus:outline-none cursor-pointer"
              />
            </div>

            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftDateStr(d, 1))}
              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 transition cursor-pointer"
              title="পরের দিন"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setSelectedDate(getTodayDateStr())}
              className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold transition cursor-pointer"
            >
              আজকে
            </button>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
            <button
              type="button"
              onClick={() => setStatusFilter('pending')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                statusFilter === 'pending'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              বাকি ডেলিভারি
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('ready')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                statusFilter === 'ready'
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              শুধু রেডি
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                statusFilter === 'all'
                  ? 'bg-slate-800 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              সব অর্ডার
            </button>
          </div>
        </div>

        {/* Scrollable A5 Sheet Preview Canvas */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6 bg-slate-200/80">
          <div className="flex justify-center mb-2">
            <span className="text-[11px] font-bold text-slate-600 bg-white/80 px-3 py-0.5 rounded-full border border-slate-300">
              A5 কাগজ প্রিভিউ (148mm × 210mm Portrait) • মোট {dateOrders.length} টি অর্ডার ({totalPiecesCount} পিস)
            </span>
          </div>

          {/* Exact A5 Printable Container */}
          <div
            id="printable-date-delivery-list"
            className="w-full max-w-[148mm] min-h-[200mm] mx-auto bg-white border border-slate-300 shadow-lg rounded-sm p-[6mm] text-slate-900 flex flex-col justify-between"
          >
            <div>
              {/* A5 Sheet Header */}
              <div className="border-b-2 border-slate-800 pb-2 mb-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-black text-slate-900 leading-tight">
                      {shop.name || 'আই.ভি টেইলার্স'}
                    </h3>
                    <p className="text-[10px] text-slate-600 leading-snug mt-0.5">
                      {shop.address}
                    </p>
                    {shopPhones && (
                      <p className="text-[10px] text-slate-700 font-semibold flex items-center gap-1 mt-0.5">
                        <Phone className="w-2.5 h-2.5" />
                        <span>{shopPhones}</span>
                      </p>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <span className="inline-block px-2 py-0.5 bg-slate-900 text-white text-[10px] font-bold rounded">
                      ডেলিভারি তালিকা (A5)
                    </span>
                    <div className="text-xs font-black text-slate-900 mt-1">
                      তারিখ: {formatDisplayDate(selectedDate)}
                    </div>
                    {selectedDayName && (
                      <div className="text-[10px] font-semibold text-slate-600">
                        বার: {selectedDayName}
                      </div>
                    )}
                  </div>
                </div>

                {/* Filter & Count Bar */}
                <div className="mt-2 pt-1.5 border-t border-slate-200 flex items-center justify-between text-[10.5px] font-bold text-slate-800">
                  <span>
                    তালিকার ধরন:{' '}
                    {statusFilter === 'pending'
                      ? 'ডেলিভারি বাকি'
                      : statusFilter === 'ready'
                      ? 'ডেলিভারির জন্য রেডি'
                      : 'সকল অর্ডার'}
                  </span>
                  <span>
                    মোট অর্ডার: {dateOrders.length} টি • মোট পোশাক: {totalPiecesCount} পিস
                  </span>
                </div>
              </div>

              {/* A5 Delivery Table */}
              {dateOrders.length === 0 ? (
                <div className="py-14 text-center border border-dashed border-slate-300 rounded-xl bg-slate-50/70">
                  <PackageCheck className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <p className="text-xs font-bold text-slate-700">
                    {formatDisplayDate(selectedDate)} তারিখে কোনো ডেলিভারি অর্ডার পাওয়া যায়নি
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    অন্য তারিখ অথবা "সব অর্ডার" ফিল্টার নির্বাচন করে দেখুন
                  </p>
                </div>
              ) : (
                <table className="w-full border-collapse border border-slate-700 text-[10.5px] leading-snug">
                  <thead>
                    <tr className="bg-slate-100 text-slate-900 font-extrabold">
                      <th className="border border-slate-700 px-1.5 py-1.5 text-center w-[17%] whitespace-nowrap">
                        অর্ডার নং
                      </th>
                      <th className="border border-slate-700 px-1.5 py-1.5 text-left w-[25%]">
                        গ্রাহকের নাম
                      </th>
                      <th className="border border-slate-700 px-1.5 py-1.5 text-left w-[22%]">
                        মোবাইল নম্বর
                      </th>
                      <th className="border border-slate-700 px-1.5 py-1.5 text-left w-[24%]">
                        পোশাকের নাম
                      </th>
                      <th className="border border-slate-700 px-1.5 py-1.5 text-center w-[12%]">
                        পরিমাণ
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {dateOrders.map((order, idx) => {
                      const items = order.items || [];
                      const orderTotalPieces = items.reduce(
                        (s, it) => s + (Number(it.quantity) || 1),
                        0
                      );

                      return (
                        <tr
                          key={order.id}
                          className={idx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'}
                        >
                          <td className="border border-slate-500 px-1.5 py-1.5 text-center font-mono font-black text-slate-900 align-top whitespace-nowrap">
                            {onOpenPrintMemo ? (
                              <span
                                role="button"
                                tabIndex={0}
                                onClick={() => onOpenPrintMemo(order)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    onOpenPrintMemo(order);
                                  }
                                }}
                                className="print-order-no inline-block hover:underline text-blue-800 print:text-black print:no-underline cursor-pointer text-base sm:text-lg font-black leading-none"
                                title="এই অর্ডারের মেমো দেখতে ক্লিক করুন"
                              >
                                #{order.tokenNo}
                              </span>
                            ) : (
                              <span className="print-order-no inline-block text-base sm:text-lg font-black leading-none">
                                #{order.tokenNo}
                              </span>
                            )}
                          </td>
                          <td className="border border-slate-500 px-1.5 py-1.5 font-bold text-slate-900 align-top">
                            {order.customerName}
                          </td>
                          <td className="border border-slate-500 px-1.5 py-1.5 font-mono font-semibold text-slate-800 align-top">
                            {order.customerPhone}
                          </td>
                          <td className="border border-slate-500 px-1.5 py-1.5 text-slate-800 align-top">
                            {items.length > 0 ? (
                              <div className="space-y-0.5">
                                {items.map((it, i) => (
                                  <div key={it.id || i}>
                                    {DRESS_TYPE_LABELS[it.dressType] || it.title}
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <span>-</span>
                            )}
                          </td>
                          <td className="border border-slate-500 px-1.5 py-1.5 text-center font-bold text-slate-900 align-top">
                            {items.length > 1 ? (
                              <div className="space-y-0.5">
                                {items.map((it, i) => (
                                  <div key={it.id || i} className="font-mono">
                                    {Number(it.quantity) || 1} পিস
                                  </div>
                                ))}
                                <div className="border-t border-slate-300 pt-0.5 font-mono text-[9.5px] text-slate-700">
                                  মোট {orderTotalPieces}
                                </div>
                              </div>
                            ) : (
                              <span className="font-mono">{orderTotalPieces} পিস</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-100 font-extrabold text-slate-900">
                      <td
                        colSpan={4}
                        className="border border-slate-700 px-2 py-1.5 text-right"
                      >
                        সর্বমোট ({dateOrders.length} টি অর্ডার):
                      </td>
                      <td className="border border-slate-700 px-1.5 py-1.5 text-center font-mono">
                        {totalPiecesCount} পিস
                      </td>
                    </tr>
                  </tfoot>
                </table>
              )}
            </div>

            {/* A5 Sheet Footer */}
            <div className="mt-4 pt-2 border-t border-slate-300 flex items-center justify-between text-[9.5px] text-slate-600">
              <span>প্রিন্ট তারিখ: {formatDisplayDate(getTodayDateStr())}</span>
              <span className="font-bold text-slate-800">
                {shop.name || 'আই.ভি টেইলার্স'} • ডেলিভারি ডেস্ক
              </span>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
