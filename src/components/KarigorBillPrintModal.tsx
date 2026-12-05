import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { AppSettings, Karigor, KarigorPayment, SHOP_INFO } from '../types';
import { Printer, X, Scissors, Calendar, User } from 'lucide-react';
import { formatDisplayDate } from '../utils/dateFormatter';
import { toBanglaNum } from '../utils/karigorWageCalculator';

export interface KarigorWorkItem {
  orderId: string;
  tokenNo: number;
  orderDate: string;
  workDate?: string;
  deliveryDate: string;
  customerName: string;
  customerPhone: string;
  itemId: string;
  title: string;
  dressType: string;
  dressLabel?: string;
  conditionDesigns?: { label: string; amount: number }[];
  conditionDesignsText?: string;
  quantity: number;
  karigorWage: number;
  totalWage: number;
  status: string;
  karigorId?: string;
  karigorName?: string;
}

interface KarigorBillPrintModalProps {
  karigor: Karigor;
  karigors?: Karigor[];
  allWorkItems?: KarigorWorkItem[];
  workItems?: KarigorWorkItem[];
  allPayments?: KarigorPayment[];
  payments?: KarigorPayment[];
  initialPeriodFilter?: string;
  initialStartDate?: string;
  initialEndDate?: string;
  periodLabel?: string;
  totalEarned?: number;
  totalPaid?: number;
  dueBalance?: number;
  settings?: AppSettings;
  onClose: () => void;
}

const isDateInPeriod = (
  dateStr: string,
  period: string,
  start?: string,
  end?: string
): boolean => {
  if (period === 'all') return true;
  if (!dateStr) return false;

  const itemDate = new Date(`${dateStr.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(itemDate.getTime())) return false;

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (period === 'week') {
    const weekAgo = new Date(todayStart);
    weekAgo.setDate(weekAgo.getDate() - 6);
    return itemDate >= weekAgo && itemDate <= todayStart;
  }
  if (period === 'month') {
    return (
      itemDate.getFullYear() === now.getFullYear() &&
      itemDate.getMonth() === now.getMonth()
    );
  }
  if (period === 'last_month') {
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return (
      itemDate.getFullYear() === lastMonth.getFullYear() &&
      itemDate.getMonth() === lastMonth.getMonth()
    );
  }
  if (period === 'year') {
    return itemDate.getFullYear() === now.getFullYear();
  }
  if (period === 'custom') {
    const clean = dateStr.slice(0, 10);
    if (start && clean < start) return false;
    if (end && clean > end) return false;
    return true;
  }
  return true;
};

const getPeriodLabel = (
  period: string,
  customStart?: string,
  customEnd?: string,
  fallback?: string
): string => {
  if (period === 'week') return 'সাপ্তাহিক হিসাব (গত ৭ দিন)';
  if (period === 'month') return 'মাসিক হিসাব (চলতি মাস)';
  if (period === 'last_month') return 'গত মাসের হিসাব';
  if (period === 'year') return 'বাৎসরিক হিসাব (চলতি বছর)';
  if (period === 'custom') {
    return `${customStart ? formatDisplayDate(customStart) : 'শুরু'} থেকে ${
      customEnd ? formatDisplayDate(customEnd) : 'আজ'
    }`;
  }
  if (period === 'all') return 'সর্বমোট কাজের ও জমার হিসাব';
  return fallback || 'নির্ধারিত সময়কাল';
};

export const KarigorBillPrintModal: React.FC<KarigorBillPrintModalProps> = ({
  karigor,
  karigors,
  allWorkItems,
  workItems = [],
  allPayments,
  payments = [],
  initialPeriodFilter = 'week',
  initialStartDate = '',
  initialEndDate = '',
  periodLabel,
  settings,
  onClose,
}) => {
  const printRef = useRef<HTMLDivElement>(null);

  const [selectedKarigorId, setSelectedKarigorId] = useState<string>(karigor.id);
  const [periodFilter, setPeriodFilter] = useState<string>(initialPeriodFilter || 'week');
  const [customStartDate, setCustomStartDate] = useState<string>(initialStartDate || '');
  const [customEndDate, setCustomEndDate] = useState<string>(initialEndDate || '');

  const activeKarigor = useMemo(() => {
    if (karigors && karigors.length > 0) {
      return karigors.find((k) => k.id === selectedKarigorId) || karigor;
    }
    return karigor;
  }, [karigors, selectedKarigorId, karigor]);

  const activeWorkItems = useMemo(() => {
    const source = allWorkItems
      ? allWorkItems.filter((w) => w.karigorId === activeKarigor.id)
      : workItems;

    const filtered = allWorkItems
      ? source.filter((w) =>
          isDateInPeriod(w.workDate || w.orderDate, periodFilter, customStartDate, customEndDate)
        )
      : source;

    return [...filtered].sort((a, b) =>
      (a.workDate || a.orderDate).localeCompare(b.workDate || b.orderDate)
    );
  }, [allWorkItems, workItems, activeKarigor.id, periodFilter, customStartDate, customEndDate]);

  const activePayments = useMemo(() => {
    const source = allPayments
      ? allPayments.filter((p) => p.karigorId === activeKarigor.id)
      : payments;

    const filtered = allPayments
      ? source.filter((p) =>
          isDateInPeriod(p.paymentDate, periodFilter, customStartDate, customEndDate)
        )
      : source;

    return [...filtered].sort((a, b) => a.paymentDate.localeCompare(b.paymentDate));
  }, [allPayments, payments, activeKarigor.id, periodFilter, customStartDate, customEndDate]);

  const computedTotalEarned = useMemo(
    () => activeWorkItems.reduce((sum, item) => sum + (item.totalWage || 0), 0),
    [activeWorkItems]
  );

  const computedTotalPaid = useMemo(
    () => activePayments.reduce((sum, p) => sum + (p.amount || 0), 0),
    [activePayments]
  );

  const netDiff = computedTotalEarned - computedTotalPaid;
  const balanceDirectionLabel =
    netDiff > 0 ? 'কারিগর পাবে' : netDiff < 0 ? 'মহাজন পাবে' : 'হিসাব সমান';
  const absBalance = Math.abs(netDiff);

  const effectivePeriodLabel = useMemo(
    () =>
      allWorkItems
        ? getPeriodLabel(periodFilter, customStartDate, customEndDate, periodLabel)
        : periodLabel || getPeriodLabel(periodFilter, customStartDate, customEndDate),
    [allWorkItems, periodFilter, customStartDate, customEndDate, periodLabel]
  );

  const shopInfo = settings?.shopInfo || SHOP_INFO;
  const logoSrc = shopInfo.logoUrl || '/logo.png';

  const handlePrint = () => {
    const printElem = document.getElementById('printable-karigor-bill-document');
    if (!printElem) {
      window.print();
      return;
    }

    try {
      let iframe = document.getElementById('tailor-karigor-print-frame') as HTMLIFrameElement | null;
      if (!iframe) {
        iframe = document.createElement('iframe');
        iframe.id = 'tailor-karigor-print-frame';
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
  <title>${activeKarigor.name} - কারিগর কাজের ও টাকা জমার হিসাব (A5)</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
  ${styles}
  <style>
    @page {
      size: A5 portrait;
      margin: 0.25in !important;
    }
    *, *::before, *::after {
      box-sizing: border-box !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      background: white !important;
      color: black !important;
      margin: 0 !important;
      padding: 0 !important;
      width: 100% !important;
      height: auto !important;
      overflow: visible !important;
      font-family: 'Hind Siliguri', system-ui, sans-serif !important;
    }
    #printable-karigor-bill-document {
      width: 100% !important;
      max-width: 135mm !important;
      margin: 0 auto !important;
      padding: 0 !important;
      border: none !important;
      box-shadow: none !important;
      background: white !important;
      color: black !important;
      overflow: visible !important;
    }
    table {
      page-break-inside: auto;
    }
    tr {
      page-break-inside: avoid;
      break-inside: avoid;
    }
  </style>
</head>
<body class="bg-white text-black font-['Hind_Siliguri',sans-serif]">
  <div id="printable-karigor-bill-document">
    ${printElem.innerHTML}
  </div>
</body>
</html>`);
      doc.close();

      setTimeout(() => {
        if (iframe && iframe.contentWindow) {
          iframe.contentWindow.focus();
          iframe.contentWindow.print();
        } else {
          window.print();
        }
      }, 350);
    } catch {
      window.print();
    }
  };

  const todayStr = new Date().toLocaleDateString('bn-BD', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const periodTabs = [
    { key: 'week', label: 'সাপ্তাহিক (৭ দিন)' },
    { key: 'month', label: 'মাসিক (চলতি মাস)' },
    { key: 'last_month', label: 'গত মাস' },
    { key: 'custom', label: 'তারিখ রেঞ্জ' },
    { key: 'all', label: 'সকল হিসাব' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto print:bg-white print:p-0 print:static"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-3xl rounded-2xl bg-white border border-slate-200 shadow-2xl text-slate-900 flex flex-col max-h-[95vh] print:max-h-none print:shadow-none print:border-none"
      >
        {/* Top Action & Filter Bar (Hidden when printing) */}
        <div className="p-3.5 sm:p-4 border-b border-slate-200 bg-gradient-to-r from-blue-50/80 to-emerald-50/80 print:hidden shrink-0 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-blue-100 text-blue-700">
                <Scissors className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 font-['Hind_Siliguri',sans-serif]">
                  কারিগর হিসাব ও A5 প্রিন্ট প্রিভিউ — {activeKarigor.name}
                </h2>
                <p className="text-xs text-slate-600">
                  {effectivePeriodLabel} • A5 পোর্ট্রেট পেজ সাইজ
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                id="btn-print-karigor-bill"
                type="button"
                onClick={handlePrint}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm shadow-xs transition cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>A5 পেজে প্রিন্ট করুন</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Interactive Karigor Switcher & Weekly/Monthly Period Selector */}
          {allWorkItems && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80 text-xs">
              {karigors && karigors.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-blue-700" />
                  <span className="font-bold text-slate-700">কারিগর:</span>
                  <select
                    value={selectedKarigorId}
                    onChange={(e) => setSelectedKarigorId(e.target.value)}
                    className="bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-900 focus:border-blue-500 outline-none"
                  >
                    {karigors.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.name} ({k.role})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-emerald-700" />
                {periodTabs.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setPeriodFilter(tab.key)}
                    className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                      periodFilter === tab.key
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {periodFilter === 'custom' && (
                <div className="w-full grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
                      শুরুর তারিখ:
                    </label>
                    <input
                      type="date"
                      value={customStartDate}
                      onChange={(e) => setCustomStartDate(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
                      শেষের তারিখ:
                    </label>
                    <input
                      type="date"
                      value={customEndDate}
                      onChange={(e) => setCustomEndDate(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs text-slate-900"
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Printable Area — Scaled to A5 Portrait (148mm) */}
        <div className="overflow-y-auto p-3 sm:p-5 bg-slate-100/80 flex justify-center print:bg-white print:p-0 print:overflow-visible">
          <div
            ref={printRef}
            id="printable-karigor-bill-document"
            className="w-full max-w-[148mm] bg-white text-slate-900 p-4 sm:p-5 rounded-xl shadow-lg border border-slate-300 print:border-none print:shadow-none print:p-0 print:max-w-[135mm] print:w-full print:text-black"
          >
            {/* Shop Header */}
            <div className="border-b-2 border-slate-900 pb-2 text-center">
              <div className="flex items-center justify-between gap-2.5">
                <div className="w-12 h-12 rounded-full overflow-hidden border border-slate-300 p-0.5 bg-white shrink-0">
                  <img
                    src={logoSrc}
                    alt={`${shopInfo.name} Logo`}
                    className="w-full h-full object-contain rounded-full"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/logo.png';
                    }}
                  />
                </div>
                <div className="flex-1">
                  <h1 className="text-xl font-black tracking-wide text-slate-950 font-['Hind_Siliguri',sans-serif] leading-tight">
                    {shopInfo.name}
                  </h1>
                  <p className="text-[11px] font-semibold text-slate-800">
                    প্রোপাইটার: <span className="font-bold">{shopInfo.proprietor}</span> •{' '}
                    {shopInfo.phone}
                  </p>
                  <p className="text-[10px] text-slate-600">{shopInfo.address}</p>
                </div>
                <div className="w-10 shrink-0 hidden sm:block" />
              </div>
            </div>

            {/* Slip Banner */}
            <div className="my-2 py-1 px-2 bg-slate-100 border border-slate-400 rounded text-center">
              <h2 className="text-xs font-extrabold tracking-wide text-slate-950">
                কারিগর কাজের বিবরণ ও টাকা জমার হিসাব ({effectivePeriodLabel})
              </h2>
            </div>

            {/* Karigor & Period Info */}
            <div className="grid grid-cols-2 gap-2 text-[11px] border border-slate-400 rounded p-2 bg-slate-50/70 mb-2.5">
              <div>
                <div>
                  <span className="text-slate-600">কারিগরের নাম:</span>{' '}
                  <strong className="text-slate-950 text-xs font-extrabold">
                    {activeKarigor.name}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-600">পদবি:</span>{' '}
                  <span className="font-semibold text-slate-900">{activeKarigor.role}</span>
                </div>
                <div>
                  <span className="text-slate-600">মোবাইল:</span>{' '}
                  <span className="font-mono font-semibold text-slate-900">
                    {activeKarigor.phone}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <div>
                  <span className="text-slate-600">হিসাবকাল:</span>{' '}
                  <strong className="text-blue-950 font-bold">{effectivePeriodLabel}</strong>
                </div>
                <div>
                  <span className="text-slate-600">প্রিন্ট তারিখ:</span>{' '}
                  <span className="font-semibold text-slate-900">{todayStr}</span>
                </div>
                <div>
                  <span className="text-slate-600">মোট কাজের এন্ট্রি:</span>{' '}
                  <strong className="font-bold text-slate-950">
                    {toBanglaNum(activeWorkItems.length)} টি
                  </strong>
                </div>
              </div>
            </div>

            {/* Table 1: তারিখ অনুযায়ী কাজ জমা */}
            <div className="mb-3">
              <h3 className="text-[11px] font-extrabold text-slate-950 mb-1 flex items-center justify-between">
                <span>১. তারিখ অনুযায়ী কাজ জমা:</span>
                <span className="text-[10px] font-semibold text-slate-600">
                  মোট পিস:{' '}
                  {toBanglaNum(
                    activeWorkItems.reduce((s, it) => s + (it.quantity || 1), 0)
                  )}{' '}
                  টি
                </span>
              </h3>
              <table className="w-full text-[11px] border-collapse border border-slate-400">
                <thead>
                  <tr className="bg-slate-200 text-slate-950 font-bold border-b border-slate-400">
                    <th className="border border-slate-400 px-1.5 py-1 text-center w-[70px]">
                      তারিখ
                    </th>
                    <th className="border border-slate-400 px-1.5 py-1 text-center w-[58px]">
                      অর্ডার নং
                    </th>
                    <th className="border border-slate-400 px-1.5 py-1 text-left">
                      পোশাকের নাম
                    </th>
                    <th className="border border-slate-400 px-1.5 py-1 text-left">
                      ডিজাইন (কন্ডিশন)
                    </th>
                    <th className="border border-slate-400 px-1.5 py-1 text-right w-[56px]">
                      টাকা
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {activeWorkItems.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center p-2.5 text-slate-500 text-[11px]">
                        নির্বাচিত সময়ে কোনো কাজের হিসাব নেই।
                      </td>
                    </tr>
                  ) : (
                    activeWorkItems.map((item, idx) => {
                      const dressName = item.dressLabel || item.title;
                      const designText =
                        item.conditionDesigns && item.conditionDesigns.length > 0
                          ? item.conditionDesigns
                              .map((d) => `${d.label} (+৳${toBanglaNum(d.amount)})`)
                              .join(', ')
                          : item.conditionDesignsText || 'সাধারণ (কন্ডিশন নেই)';

                      return (
                        <tr key={`${item.orderId}-${item.itemId}-${idx}`} className="border-b border-slate-300">
                          <td className="border border-slate-400 px-1.5 py-1 text-center font-mono text-[10px] whitespace-nowrap">
                            {formatDisplayDate(item.workDate || item.orderDate)}
                          </td>
                          <td className="border border-slate-400 px-1.5 py-1 text-center font-bold font-mono text-slate-950 whitespace-nowrap">
                            #{item.tokenNo}
                          </td>
                          <td className="border border-slate-400 px-1.5 py-1 text-left font-bold text-slate-950">
                            {dressName}
                            {item.quantity > 1 && (
                              <span className="text-[10px] font-semibold text-slate-700">
                                {' '}
                                (×{toBanglaNum(item.quantity)})
                              </span>
                            )}
                          </td>
                          <td className="border border-slate-400 px-1.5 py-1 text-left text-[10px] text-slate-800">
                            {designText}
                          </td>
                          <td className="border border-slate-400 px-1.5 py-1 text-right font-mono font-bold text-slate-950 whitespace-nowrap">
                            ৳{toBanglaNum(item.totalWage)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
                {activeWorkItems.length > 0 && (
                  <tfoot>
                    <tr className="bg-slate-100 font-extrabold text-slate-950">
                      <td colSpan={4} className="border border-slate-400 px-1.5 py-1 text-right">
                        মোট কাজের মূল্য:
                      </td>
                      <td className="border border-slate-400 px-1.5 py-1 text-right font-mono">
                        ৳{toBanglaNum(computedTotalEarned)}
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>

            {/* Table 2: টাকা জমার ক্ষেত্রে */}
            <div className="mb-3">
              <h3 className="text-[11px] font-extrabold text-slate-950 mb-1">
                ২. টাকা জমার বিবরণ:
              </h3>
              <table className="w-full text-[11px] border-collapse border border-slate-400">
                <thead>
                  <tr className="bg-slate-200 text-slate-950 font-bold border-b border-slate-400">
                    <th className="border border-slate-400 px-1.5 py-1 text-center w-[80px]">
                      তারিখ
                    </th>
                    <th className="border border-slate-400 px-1.5 py-1 text-left">
                      বিবরণ / মাধ্যম
                    </th>
                    <th className="border border-slate-400 px-1.5 py-1 text-right w-[72px]">
                      টাকা
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {activePayments.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="text-center p-2 text-slate-500 text-[11px]">
                        এই মেয়াদে কোনো টাকা জমার রেকর্ড নেই।
                      </td>
                    </tr>
                  ) : (
                    activePayments.map((pm, idx) => {
                      const methodLabel =
                        pm.paymentMethod === 'cash'
                          ? 'নগদ'
                          : pm.paymentMethod === 'bkash'
                          ? 'বিকাশ'
                          : pm.paymentMethod === 'nagad'
                          ? 'নগদ (Nagad)'
                          : 'ব্যাংক';
                      const desc = [pm.billPeriod || 'টাকা জমা', methodLabel, pm.notes]
                        .filter(Boolean)
                        .join(' • ');
                      return (
                        <tr key={pm.id || idx} className="border-b border-slate-300">
                          <td className="border border-slate-400 px-1.5 py-1 text-center font-mono text-[10px] whitespace-nowrap">
                            {formatDisplayDate(pm.paymentDate)}
                          </td>
                          <td className="border border-slate-400 px-1.5 py-1 text-left text-slate-800">
                            {desc}
                          </td>
                          <td className="border border-slate-400 px-1.5 py-1 text-right font-mono font-bold text-slate-950 whitespace-nowrap">
                            ৳{toBanglaNum(pm.amount)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
                {activePayments.length > 0 && (
                  <tfoot>
                    <tr className="bg-slate-100 font-extrabold text-slate-950">
                      <td colSpan={2} className="border border-slate-400 px-1.5 py-1 text-right">
                        মোট টাকা জমা:
                      </td>
                      <td className="border border-slate-400 px-1.5 py-1 text-right font-mono">
                        ৳{toBanglaNum(computedTotalPaid)}
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>

            {/* Financial Summary & Karigor/Mahajan Balance Direction */}
            <div className="border border-slate-500 rounded p-2.5 bg-slate-50 text-xs space-y-1 mb-5">
              <div className="flex justify-between text-slate-800">
                <span className="font-semibold">মোট কাজের মূল্য:</span>
                <strong className="font-mono font-extrabold text-slate-950">
                  ৳{toBanglaNum(computedTotalEarned)}
                </strong>
              </div>
              <div className="flex justify-between text-slate-800">
                <span className="font-semibold">মোট টাকা জমা:</span>
                <strong className="font-mono font-extrabold text-slate-950">
                  ৳{toBanglaNum(computedTotalPaid)}
                </strong>
              </div>
              <div
                className={`border-t border-slate-400 pt-1.5 mt-1 flex items-center justify-between rounded px-2 py-1 ${
                  netDiff > 0
                    ? 'bg-amber-50 text-amber-950 border border-amber-300'
                    : netDiff < 0
                    ? 'bg-rose-50 text-rose-950 border border-rose-300'
                    : 'bg-emerald-50 text-emerald-950 border border-emerald-300'
                }`}
              >
                <span className="font-extrabold text-xs sm:text-sm">
                  চূড়ান্ত হিসাব ({balanceDirectionLabel}):
                </span>
                <strong className="font-mono font-black text-sm sm:text-base">
                  ৳{toBanglaNum(absBalance)}
                </strong>
              </div>
            </div>

            {/* Signatures */}
            <div className="pt-4 flex justify-between items-end text-[11px] text-slate-700">
              <div className="text-center">
                <div className="w-28 border-b border-slate-500 mb-1" />
                <span className="font-bold text-slate-950 block">{activeKarigor.name}</span>
                <span className="text-[10px] text-slate-600">কারিগরের স্বাক্ষর</span>
              </div>
              <div className="text-center">
                <div className="w-32 border-b border-slate-500 mb-1" />
                <span className="font-bold text-slate-950 block">{shopInfo.proprietor}</span>
                <span className="text-[10px] text-slate-600">মহাজন / প্রোপাইটার স্বাক্ষর</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-slate-200 bg-slate-50 text-xs text-slate-600 flex items-center justify-between print:hidden shrink-0">
          <span>সাপ্তাহিক বা মাসিক হিসাব নির্বাচন করে সরাসরি A5 পেজে প্রিন্ট বা PDF সেভ করুন।</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 rounded-lg border border-slate-200 text-xs font-semibold cursor-pointer shadow-2xs"
          >
            বন্ধ করুন
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};
