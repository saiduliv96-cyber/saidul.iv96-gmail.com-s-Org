import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Order, 
  Customer, 
  DressItem,
  SHOP_INFO, 
  AppSettings,
  PrintSettingsConfig,
  DEFAULT_PRINT_CONFIG
} from '../types';
import { 
  Printer, 
  X, 
  Phone, 
  MessageSquare, 
  Sparkles, 
  Scissors, 
  FileText, 
  Check,
  Copy,
  Download,
  Share2
} from 'lucide-react';
import { CustomerSmsModal } from './CustomerSmsModal';
import { Garment2DDiagram } from './Garment2DDiagram';
import { PrintPaperCustomizer } from './PrintPaperCustomizer';
import { CustomerCopyCard } from './CustomerCopyCard';
import { formatDisplayDate } from '../utils/dateFormatter';

interface PrintMemoModalProps {
  order: Order;
  customer?: Customer;
  settings?: AppSettings;
  onClose: () => void;
}

const STORAGE_KEY = 'iv_tailor_saved_print_config_v3';

export const PrintMemoModal: React.FC<PrintMemoModalProps> = ({ 
  order, 
  customer, 
  settings, 
  onClose 
}) => {
  // Locked strictly to A5 Portrait with 0.25in border/margin
  const [config, setConfig] = useState<PrintSettingsConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return { 
          ...DEFAULT_PRINT_CONFIG, 
          showSamplePinBox: parsed.showSamplePinBox ?? true,
          paperSize: 'A5',
          orientation: 'portrait',
          slipType: 'half_page_combo',
          scalePercent: 100
        };
      }
    } catch {
      // ignore JSON parse error
    }
    return {
      ...DEFAULT_PRINT_CONFIG,
      paperSize: 'A5',
      orientation: 'portrait',
      slipType: 'half_page_combo',
      scalePercent: 100
    };
  });

  const [showSmsModal, setShowSmsModal] = useState<boolean>(false);
  const [copiedMemo, setCopiedMemo] = useState<boolean>(false);
  const printContentRef = useRef<HTMLDivElement>(null);

  const shop = settings?.shopInfo || SHOP_INFO;
  const phonesList = shop.altPhone ? [shop.phone, shop.altPhone] : [shop.phone];

  // Clean Bengali text summary for copying
  const getMemoTextSummary = () => {
    const dressNames = order.items.map(i => `${i.title} (${i.quantity} পিস)`).join(', ');
    return `*${shop.name || 'আই.ভি টেইলার্স'} - ক্যাশ মেমো*\n` +
      `--------------------------------\n` +
      `📋 অর্ডার নং: #${order.tokenNo}\n` +
      `👤 গ্রাহকের নাম: ${order.customerName}\n` +
      `📞 মোবাইল: ${order.customerPhone}\n` +
      `👕 পোশাক: ${dressNames}\n` +
      `📅 অর্ডার তারিখ: ${formatDisplayDate(order.orderDate)}\n` +
      `🚀 ডেলিভারী তারিখ: ${formatDisplayDate(order.deliveryDate)}\n` +
      `--------------------------------\n` +
      `💰 মোট বিল: ৳${order.totalAmount}\n` +
      `✅ জমা গ্রহণ: ৳${order.advancePaid}\n` +
      `⚠️ অবশিষ্ট বাকি: ৳${order.dueAmount}\n` +
      `--------------------------------\n` +
      `📍 ঠিকানা: ${shop.address || 'সুলতান মোড় সংলগ্ন বদরগঞ্জ রোড, রংপুর'}\n` +
      `☎️ যোগাযোগ: ${phonesList.join(', ')}\n` +
      `ধন্যবাদ, আপনার সন্তুষ্টিই আমাদের কাম্য।`;
  };

  const handleCopyMemoText = () => {
    navigator.clipboard.writeText(getMemoTextSummary());
    setCopiedMemo(true);
    setTimeout(() => setCopiedMemo(false), 2500);
  };

  const handleSaveAsPdf = () => {
    try {
      localStorage.setItem('tailor_direct_print_order', JSON.stringify(order));
    } catch {
      // ignore
    }
    const printUrl = `${window.location.origin}${window.location.pathname}?directPrint=true&orderId=${order.id}&tokenNo=${order.tokenNo}`;
    window.open(printUrl, '_blank');
  };

  // Persist simple A5 content toggle (e.g. showSamplePinBox)
  const handleConfigChange = (nextConfig: PrintSettingsConfig) => {
    const locked: PrintSettingsConfig = {
      ...nextConfig,
      paperSize: 'A5',
      orientation: 'portrait',
      slipType: 'half_page_combo',
      scalePercent: 100
    };
    setConfig(locked);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(locked));
    } catch {
      // ignore
    }
  };

  // Intercept Ctrl+P / Cmd+P to run our clean isolated print
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        e.stopPropagation();
        handlePrint();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, []);

  // Dynamically inject CSS @page rules for strict A5 Portrait with 0.25in border/margin
  useEffect(() => {
    let styleEl = document.getElementById('tailor-dynamic-page-print-style') as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'tailor-dynamic-page-print-style';
      document.head.appendChild(styleEl);
    }

    styleEl.textContent = `
      @media print {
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
          background-color: white !important;
          color: black !important;
          margin: 0 !important;
          padding: 0 !important;
          width: 100% !important;
          height: auto !important;
          max-height: none !important;
          overflow: visible !important;
        }
        #printable-memo-document {
          box-shadow: none !important;
          border: none !important;
          width: 100% !important;
          max-width: 135mm !important;
          height: auto !important;
          max-height: none !important;
          margin: 0 auto !important;
          padding: 0 !important;
          overflow: visible !important;
        }
        .a5-page-sheet {
          display: flex !important;
          flex-direction: column !important;
          width: 100% !important;
          max-width: 135mm !important;
          height: 190mm !important;
          max-height: 193mm !important;
          margin: 0 auto !important;
          padding: 0 !important;
          border: none !important;
          box-shadow: none !important;
          background: white !important;
          overflow: hidden !important;
          page-break-inside: avoid !important;
          break-inside: avoid !important;
        }
        .a5-page-break-after {
          page-break-after: always !important;
          break-after: page !important;
        }
        .a5-page-last {
          page-break-after: avoid !important;
          break-after: avoid !important;
        }
        .a5-trio-part {
          page-break-inside: avoid !important;
          break-inside: avoid !important;
          page-break-after: avoid !important;
          break-after: avoid !important;
        }
      }
    `;

    return () => {
      const existing = document.getElementById('tailor-dynamic-page-print-style');
      if (existing) {
        existing.remove();
      }
    };
  }, [config]);

  const handlePrint = () => {
    const printElem = document.getElementById('printable-memo-document');
    if (!printElem) {
      window.print();
      return;
    }

    try {
      let iframe = document.getElementById('tailor-dedicated-print-frame') as HTMLIFrameElement | null;
      if (!iframe) {
        iframe = document.createElement('iframe');
        iframe.id = 'tailor-dedicated-print-frame';
        iframe.style.position = 'fixed';
        iframe.style.bottom = '0';
        iframe.style.right = '0';
        iframe.style.width = '210mm';
        iframe.style.height = '297mm';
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
        .map(el => el.outerHTML)
        .join('\n');

      doc.open();
      doc.write(`<!doctype html>
<html lang="bn">
<head>
  <meta charset="UTF-8">
  <base href="${window.location.origin}/">
  <title>আই.ভি টেইলার্স - A5 প্রিন্ট</title>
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
    #printable-memo-document {
      width: 100% !important;
      max-width: 135mm !important;
      height: auto !important;
      max-height: none !important;
      margin: 0 auto !important;
      padding: 0 !important;
      border: none !important;
      box-shadow: none !important;
      overflow: visible !important;
    }
    .a5-page-sheet {
      display: flex !important;
      flex-direction: column !important;
      width: 100% !important;
      max-width: 135mm !important;
      height: 190mm !important;
      max-height: 193mm !important;
      margin: 0 auto !important;
      padding: 0 !important;
      border: none !important;
      box-shadow: none !important;
      background: white !important;
      overflow: hidden !important;
      page-break-inside: avoid !important;
      break-inside: avoid !important;
    }
    .a5-page-break-after {
      page-break-after: always !important;
      break-after: page !important;
    }
    .a5-page-last {
      page-break-after: avoid !important;
      break-after: avoid !important;
    }
  </style>
</head>
<body class="bg-white text-slate-900 font-['Hind_Siliguri',sans-serif]">
  <div id="printable-memo-document">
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

  // Container width locked to A5 Portrait (148mm with 0.25in border padding on screen)
  const getContainerMaxWidth = () => 'max-w-[148mm]';

  const getFontSizeClass = () => 'text-[12px]';

  const isThermal = false;

  // Reusable Cash Memo Table Component
  const renderCashMemoContent = () => (
    <div className="mt-3">
      <table className="w-full text-xs border-collapse">
        <thead>
          <tr className="bg-slate-100 border-y border-slate-300 text-slate-700 font-semibold text-left">
            <th className="py-1 px-1.5">নং</th>
            <th className="py-1 px-1.5">পোশাকের বিবরণ</th>
            <th className="py-1 px-1.5 text-center">পরিমাণ</th>
            {config.showPricing && (
              <>
                <th className="py-1 px-1.5 text-right">মজুরি</th>
                <th className="py-1 px-1.5 text-right">মোট</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {order.items.map((item, idx) => (
            <tr key={item.id} className="border-b border-slate-200">
              <td className="py-1.5 px-1.5 text-slate-500 font-mono">{idx + 1}</td>
              <td className="py-1.5 px-1.5">
                <p className="font-bold text-slate-900">{item.title}</p>
                {config.showStyleDetails && item.styleDetails && (
                  <p className="text-[10px] text-slate-500">
                    {[
                      item.styleDetails.fitStyle,
                      item.styleDetails.collarStyle,
                      item.styleDetails.pocketStyle,
                      item.styleDetails.sleeveStyle,
                      item.styleDetails.cuffStyle,
                      item.styleDetails.zipperStyle,
                      item.styleDetails.buttonStyle,
                      item.styleDetails.backPocket
                        ? `পিছনে পকেট (${Math.min(2, Math.max(1, Number(item.styleDetails.backPocketCount) || 1)) === 2 ? '২' : '১'}টি)`
                        : '',
                      ...(item.styleDetails.stickerDesigns || []),
                      ...(item.styleDetails.extraDesigns || []),
                    ].filter(Boolean).join(' -- ')}
                  </p>
                )}
                {config.showClothDetails && (
                  <p className="text-[10px] text-amber-950 font-semibold mt-0.5 print:text-black">
                    🧵 কাপড়: {item.clothDetails || (item.clothSource === 'customer' ? 'কাস্টমারের নিজস্ব কাপড়' : 'দোকানের কাপড়')}
                    {item.sampleTagNo && (
                      <span className="ml-1 text-[9px] bg-blue-100 text-blue-900 px-1 py-0.2 rounded font-mono font-bold print:border print:border-black">
                        ট্যাগ: {item.sampleTagNo}
                      </span>
                    )}
                  </p>
                )}
              </td>
              <td className="py-1.5 px-1.5 text-center font-medium whitespace-nowrap">{item.quantity} পিস</td>
              {config.showPricing && (
                <>
                  <td className="py-1.5 px-1.5 text-right font-medium whitespace-nowrap">৳{item.makingRate}</td>
                  <td className="py-1.5 px-1.5 text-right font-bold text-slate-900 whitespace-nowrap">
                    ৳{item.makingRate * item.quantity}
                  </td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      {/* Cash Memo Fabric Swatches Sample Pinning Box */}
      {config.showSamplePinBox && (
        <div className="mt-3 p-2.5 border-2 border-dashed border-slate-400 rounded-xl bg-amber-50/25 print:border-black print:bg-white">
          <div className="flex items-center justify-between mb-1.5 border-b border-dashed border-slate-300 pb-1 print:border-black">
            <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5 print:text-black">
              <span>📍</span>
              <span>মেমো কাপড়ের স্যাম্পল পিন ঘর (Fabric Swatch Pinning)</span>
            </span>
            <span className="text-xs text-slate-700 font-mono font-black print:text-black">
              অর্ডার {order.tokenNo}
            </span>
          </div>
          <div className={`grid gap-2 ${order.items.length > 2 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'}`}>
            {order.items.map((item, idx) => (
              <div key={item.id} className="border-2 border-dashed border-slate-300 rounded-lg p-2 bg-white flex flex-col justify-between text-center min-h-[58px] print:border-black">
                <div>
                  <div className="text-[11px] font-bold text-slate-900 print:text-black">
                    আইটেম #{idx + 1}: {item.title}
                  </div>
                  <div className="text-[10px] text-amber-900 font-semibold print:text-black line-clamp-1">
                    কাপড়: {item.clothDetails || (item.clothSource === 'customer' ? 'কাস্টমারের কাপড়' : 'দোকানের কাপড়')}
                  </div>
                  {item.sampleTagNo && (
                    <span className="text-[9px] font-mono text-blue-800 font-bold block">
                      ট্যাগ: {item.sampleTagNo}
                    </span>
                  )}
                </div>
                <span className="text-[8.5px] text-slate-400 print:text-black mt-1">
                  [ এখানে কাপড়ের টুকরো পিন করুন ]
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bill Calculation Box */}
      {config.showPricing && (
        <div className="mt-3 flex justify-between items-start gap-3">
          {config.showNotes && (
            <div className="text-[11px] text-slate-500 flex-1">
              <p className="font-semibold text-slate-700">বিশেষ দ্রষ্টব্য:</p>
              <p>• ডেলিভারির সময় এই রশিদ প্রদর্শন করুন।</p>
              <p>• ট্রায়াল দিয়ে পোশাক ডেলিভারি নেওয়া উত্তম।</p>
              <p>• ৩০ দিনের মধ্যে পোশাক ডেলিভারি নিন।</p>
            </div>
          )}

          <div className="w-44 text-xs border border-slate-300 rounded-lg p-2 bg-slate-50 shrink-0">
            <div className="flex justify-between py-0.5 text-slate-600">
              <span>মোট বিল:</span>
              <span className="font-bold text-slate-900">৳{order.totalAmount}</span>
            </div>
            <div className="flex justify-between py-0.5 text-emerald-700 font-semibold">
              <span>অগ্রিম জমা:</span>
              <span>৳{order.advancePaid}</span>
            </div>
            <div className="border-t border-slate-300 my-1"></div>
            <div className="flex justify-between py-0.5 text-xs font-extrabold text-red-600">
              <span>বকেয়া:</span>
              <span>৳{order.dueAmount}</span>
            </div>
            <div className="mt-1 text-center">
              <span className={`inline-block text-[10px] px-2 py-0.5 rounded font-bold ${
                order.dueAmount === 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}>
                {order.dueAmount === 0 ? 'পরিশোধিত' : 'বকেয়া রয়েছে'}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // Reusable Cutting Slip Master Content Component
  const renderCuttingSlipContent = () => (
    <div className="mt-3 space-y-3">
      {/* Prominent Header Banner with Order No, Customer, and Delivery Info */}
      <div className="bg-amber-100/90 border-2 border-amber-400 p-2 sm:p-2.5 rounded-xl print:border-black print:bg-white text-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="px-3 py-1 bg-amber-500 text-slate-950 font-black text-xl sm:text-2xl rounded-lg border-2 border-slate-900 font-mono shadow-xs print:bg-white print:border-black print:text-black flex items-baseline gap-1.5 leading-none">
              <span className="text-xs font-bold text-slate-900">অর্ডার নং:</span>
              <span>{order.tokenNo}</span>
            </div>
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-slate-950 flex items-center gap-1.5">
                <span>✂️ কাটিং মাস্টার স্লিপ</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-200 text-amber-950 border border-amber-300 print:hidden">
                  নিখুঁত মাপ ও কাটিং বিবরণী
                </span>
              </h3>
              <p className="text-[11px] text-slate-700 font-semibold print:text-black">
                কাস্টমার: <strong className="text-slate-950">{order.customerName}</strong> ({order.customerPhone})
              </p>
            </div>
          </div>

          <div className="text-right text-xs space-y-0.5">
            <div className="font-bold text-blue-900 print:text-black">
              ডেলিভারি তারিখ: <span className="font-black text-rose-700 font-mono print:text-black">{formatDisplayDate(order.deliveryDate)}</span>
            </div>
            <div className="text-[11px] text-slate-600 print:text-black">
              অর্ডার তারিখ: <span className="font-semibold font-mono">{formatDisplayDate(order.orderDate)}</span>
            </div>
            {order.isUrgent && (
              <span className="inline-block px-1.5 py-0.2 bg-rose-600 text-white font-extrabold rounded text-[10px] print:border print:border-black print:text-black">
                ⚠️ জরুরি ডেলিভারি
              </span>
            )}
          </div>
        </div>

        {order.items.length > 1 && (
          <div className="mt-2 pt-1.5 border-t border-amber-300/80 text-[11px] text-amber-950 font-semibold flex items-center gap-1.5 bg-amber-50/80 px-2 py-1 rounded print:border-black print:bg-white">
            <span>💡</span>
            <span>এই অর্ডারে একই সিরিয়ালে মোট <strong>{order.items.length}টি আলাদা পোশাক</strong> রয়েছে। প্রতিটির নির্দিষ্ট কাপড়ের স্যাম্পল পিন ঘর ও পরিমাপ নিচে আলাদা কার্ডে দেওয়া হলো:</span>
          </div>
        )}
      </div>

      {order.items.map((item, idx) => (
        <div key={item.id} className="border-2 border-slate-300 rounded-xl p-3 bg-slate-50/40 print:border-black print:bg-white relative">
          <div className="flex flex-wrap justify-between items-center border-b-2 border-slate-200 pb-2 mb-2 print:border-black gap-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 bg-slate-800 text-white font-mono font-black text-sm sm:text-base rounded print:bg-white print:border print:border-black print:text-black leading-none">
                অর্ডার নং {order.tokenNo}
              </span>
              <h4 className="font-black text-sm sm:text-base text-slate-900">
                আইটেম {idx + 1}/{order.items.length}: {item.title} ({item.quantity} পিস)
              </h4>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {config.showClothDetails && (
                <div className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-300 text-amber-950 font-bold text-xs print:border-black print:bg-white">
                  <span className="text-[10px] text-amber-800 block">কোন কাপড় দিয়ে তৈরি হবে:</span>
                  <span>{item.clothDetails ? item.clothDetails : (item.clothSource === 'customer' ? 'কাস্টমারের নিজস্ব কাপড়' : 'দোকানের কাপড়')}</span>
                  {item.sampleTagNo && <span className="ml-1 text-blue-800">[ট্যাগ: {item.sampleTagNo}]</span>}
                </div>
              )}
            </div>
          </div>

          {/* Measurements Table */}
          {config.showMeasurements && (
            <div className={`grid gap-1.5 my-2 ${isThermal ? 'grid-cols-2' : 'grid-cols-3 sm:grid-cols-5'}`}>
              {(() => {
                const dt = (item.dressType || '').toLowerCase();
                const isPant = dt === 'pant';
                const isLower = dt.includes('pajama') || dt.includes('selwar') || dt.includes('delwar') || isPant;
                const pantOrder = ['length', 'waist', 'hip', 'bottom', 'thigh', 'crotch', 'beltOrElastic'];
                const lowerOrder = ['length', 'waist', 'bottom', 'thigh', 'crotch', 'beltOrElastic'];
                const upperOrder = ['length', 'chest', 'chestLoose', 'shoulder', 'sleeve', 'cuff', 'collar', 'collarLoose', 'flare'];
                const orderedEntries = (isPant ? pantOrder : isLower ? lowerOrder : upperOrder).map(
                  (k) => [k, item.measurements?.[k] || ''] as [string, string]
                );
                const banglaLabels: Record<string, string> = {
                  length: 'লম্বা',
                  chest: 'বুক',
                  chestLoose: 'বুকের লুজ',
                  flare: 'ঘের',
                  shoulder: 'পুট',
                  sleeve: 'হাতা',
                  cuff: 'মুহুরী',
                  collar: 'কলার',
                  collarLoose: 'কলারের লুজ',
                  waist: 'কোমর',
                  hip: 'হিপ',
                  armhole: 'বগল',
                  crotch: 'হাই',
                  thigh: 'রান',
                  bottom: 'মুহুরী',
                  knee: 'হাঁটু',
                  beltOrElastic: 'কোমরের ধরন'
                };
                return orderedEntries.map(([key, val]) => (
                  <div key={key} className="bg-white border border-slate-200 p-1 rounded text-center">
                    <span className="block text-[9px] text-slate-500 truncate">{banglaLabels[key] || key}</span>
                    <span className="block font-black text-sm text-slate-900">
                      {val ? (key === 'beltOrElastic' ? val : `${val}"`) : '-'}
                    </span>
                  </div>
                ));
              })()}
            </div>
          )}

          {/* Styles & Cutting Details */}
          {config.showStyleDetails && item.styleDetails && (
            item.styleDetails.fitStyle ||
            item.styleDetails.collarStyle ||
            item.styleDetails.pocketStyle ||
            item.styleDetails.sleeveStyle ||
            item.styleDetails.cuffStyle ||
            item.styleDetails.zipperStyle ||
            item.styleDetails.buttonStyle ||
            item.styleDetails.backPocket ||
            (item.styleDetails.stickerDesigns && item.styleDetails.stickerDesigns.length > 0) ||
            (item.styleDetails.extraDesigns && item.styleDetails.extraDesigns.length > 0)
          ) && (
            <div className="mt-2 pt-1.5 border-t border-slate-200 text-[11px] font-semibold text-slate-900">
              <span className="text-amber-900 font-bold mr-1.5">স্টাইল:</span>
              <span>
                {[
                  item.styleDetails.fitStyle,
                  item.styleDetails.collarStyle,
                  item.styleDetails.pocketStyle,
                  item.styleDetails.sleeveStyle,
                  item.styleDetails.cuffStyle,
                  item.styleDetails.zipperStyle,
                  item.styleDetails.buttonStyle,
                  item.styleDetails.backPocket
                    ? `পিছনে পকেট (${Math.min(2, Math.max(1, Number(item.styleDetails.backPocketCount) || 1)) === 2 ? '২' : '১'}টি)`
                    : '',
                  ...(item.styleDetails.stickerDesigns || []),
                  ...(item.styleDetails.extraDesigns || [])
                ].filter(Boolean).join(' -- ')}
              </span>
            </div>
          )}

          {item.styleDetails?.specialNotes && (
            <div className="mt-1.5 bg-yellow-100/70 p-1.5 rounded text-[11px] text-yellow-900 font-medium">
              নোট: {item.styleDetails.specialNotes}
            </div>
          )}

          {/* 2D Cutting Blueprint Diagram */}
          {config.show2DDiagram && (
            <div className="mt-2.5 pt-2 border-t border-dashed border-slate-300">
              <div className="flex items-center justify-between mb-1 print:hidden">
                <span className="text-[10px] font-bold text-slate-800 flex items-center gap-1">
                  <Scissors className="w-3 h-3 text-blue-600" />
                  কারিগর কাটিং নকশা (চিত্র দেখে কাটার ব্লুপ্রিন্ট):
                </span>
              </div>
              <Garment2DDiagram
                orderNumber={order.orderNumber || order.tokenNo}
                customerName={order.customerName}
                customerPhone={order.customerPhone}
                orderDate={order.orderDate}
                deliveryDate={formatDisplayDate(order.deliveryDate)}
                dressType={item.dressType}
                title={item.title}
                quantity={item.quantity}
                measurements={item.measurements}
                styleDetails={item.styleDetails}
                clothDetails={item.clothDetails}
                sampleTagNo={item.sampleTagNo}
                showSamplePinBox={false}
                className="bg-white border-slate-300 print:shadow-none"
              />
            </div>
          )}
        </div>
      ))}

      {config.showNotes && order.notes && (
        <div className="p-2 border border-slate-300 rounded text-[11px] bg-white">
          <span className="font-bold text-slate-700">অর্ডার বিশেষ নোট: </span>
          <span>{order.notes}</span>
        </div>
      )}
    </div>
  );

  // Dedicated A5 Layout:
  // - Page 1: 1 Customer Copy + first 2 measurement slips
  // - Page 2+: up to 3 measurement slips per A5 page (saves paper)
  const getA5Pages = () => {
    const items = order.items && order.items.length > 0 ? order.items : [];
    const allSlips: { item: DressItem; itemIndex: number; role: 'কারিগর কপি' | 'মাস্টার কপি' }[] = [];
    items.forEach((item, idx) => {
      allSlips.push({ item, itemIndex: idx, role: 'কারিগর কপি' });
      allSlips.push({ item, itemIndex: idx, role: 'মাস্টার কপি' });
    });

    const pages: { item: DressItem; itemIndex: number; role: 'কারিগর কপি' | 'মাস্টার কপি' }[][] = [];
    if (allSlips.length <= 2) {
      pages.push(allSlips);
    } else {
      pages.push(allSlips.slice(0, 2));
      for (let i = 2; i < allSlips.length; i += 3) {
        pages.push(allSlips.slice(i, i + 3));
      }
    }
    return { items, pages };
  };

  const renderHalfPageComboContent = () => {
    const { items, pages } = getA5Pages();

    return (
      <div className="space-y-5 print:space-y-0">
        {pages.map((pageSlips, pageIdx) => {
          const isFirstPage = pageIdx === 0;
          const isLastPage = pageIdx === pages.length - 1;
          const isFullThreeSlips = !isFirstPage && pageSlips.length === 3;

          return (
            <div
              key={pageIdx}
              className={`a5-page-sheet flex flex-col ${
                isFirstPage || isFullThreeSlips ? 'justify-between' : 'justify-start gap-2.5'
              } w-full bg-white text-slate-900 p-[0.25in] rounded-xl shadow-xl border border-slate-300 print:p-0 print:m-0 print:border-none print:shadow-none print:rounded-none min-h-[192mm] max-h-[194mm] overflow-hidden text-[9px] leading-tight select-none ${
                isLastPage ? 'a5-page-last' : 'a5-page-break-after'
              }`}
            >
              {/* ================= শুধুমাত্র প্রথম পাতায় একটিমাত্র কাস্টমার কপি ================= */}
              {isFirstPage && (
                <>
                  <div className="a5-section a5-customer-section flex justify-center w-full shrink-0 overflow-hidden">
                    <CustomerCopyCard order={order} shop={shop} phonesList={phonesList} />
                  </div>

                  {pageSlips.length > 0 && (
                    <div className="flex items-center justify-center gap-1.5 py-0.5 text-[7.5px] sm:text-[8px] text-slate-500 font-mono select-none print:text-black shrink-0">
                      <Scissors className="w-3 h-3 text-slate-700" />
                      <span className="font-bold tracking-wider">
                        - - - - - - - - - - ✂️ কেটে আলাদা করার লাইন (কাস্টমার কপি এবং {pageSlips[0].role}) - - - - - - - - - -
                      </span>
                      <Scissors className="w-3 h-3 text-slate-700" />
                    </div>
                  )}
                </>
              )}

              {/* Slips on this A5 page (2 on Page 1, up to 3 on Page 2+) */}
              {pageSlips.map((entry, sIdx) => {
                const nextEntry = pageSlips[sIdx + 1];
                const isMaster = entry.role === 'মাস্টার কপি';

                return (
                  <React.Fragment key={`${entry.item.id || entry.itemIndex}-${entry.role}-${sIdx}`}>
                    <div className="a5-section shrink-0">
                      <Garment2DDiagram
                        orderNumber={order.orderNumber || order.tokenNo}
                        customerName={order.customerName}
                        customerPhone={isMaster ? order.customerPhone : undefined}
                        orderDate={isMaster ? order.orderDate : undefined}
                        deliveryDate={formatDisplayDate(order.deliveryDate)}
                        dressType={entry.item.dressType}
                        title={entry.item.title}
                        quantity={entry.item.quantity}
                        measurements={entry.item.measurements}
                        styleDetails={entry.item.styleDetails}
                        clothDetails={entry.item.clothDetails}
                        sampleTagNo={entry.item.sampleTagNo}
                        showSamplePinBox={false}
                        slipMode={true}
                        denseSlip={isFullThreeSlips}
                        subIndex={entry.itemIndex + 1}
                        totalItems={items.length}
                        slipRoleLabel={entry.role}
                        slipTitle=""
                        className="w-full bg-white"
                      />
                    </div>

                    {nextEntry && (
                      <div className="flex items-center justify-center gap-1.5 py-0.5 text-[7.5px] sm:text-[8px] text-slate-500 font-mono select-none print:text-black shrink-0">
                        <Scissors className="w-3 h-3 text-slate-700" />
                        <span className="font-bold tracking-wider">
                          - - - - - - - - - - ✂️ কেটে আলাদা করার লাইন ({entry.role} এবং {nextEntry.role}) - - - - - - - - - -
                        </span>
                        <Scissors className="w-3 h-3 text-slate-700" />
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto print:p-0 print:m-0 print:bg-transparent print:backdrop-blur-none print:static print:block print:inset-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-4xl rounded-2xl bg-white border border-slate-200 shadow-2xl text-slate-900 flex flex-col max-h-[95vh] overflow-hidden print:border-none print:shadow-none print:max-w-none print:max-h-none print:w-full print:rounded-none print:overflow-visible print:bg-transparent"
      >
        {/* Top Header Bar */}
        <div className="flex items-center justify-between p-3.5 border-b border-slate-200 bg-gradient-to-r from-blue-50/80 via-slate-50 to-emerald-50/80 print:hidden shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-xs">
              <Printer className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                <span>প্রিন্ট প্রিভিউ (শুধুমাত্র A5)</span>
                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold border border-emerald-300">
                  A5 (০.২৫" বর্ডার • {getA5Pages().pages.length} পাতা)
                </span>
              </h3>
              <p className="text-[11px] text-slate-500">
                প্রথম পাতায় কাস্টমার কপি ও ২টি মাপ এবং পরবর্তী প্রতি পাতায় সর্বোচ্চ ৩টি মাপ প্রিন্ট হবে
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Primary Direct Clean A5 Print (100% Free of Google AI Studio header, Remix, and Device) */}
            <a
              id="btn-trigger-print"
              href={`${window.location.origin}${window.location.pathname}?directPrint=true&orderId=${order.id}&tokenNo=${order.tokenNo}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                try {
                  localStorage.setItem('tailor_direct_print_order', JSON.stringify(order));
                } catch {
                  // ignore
                }
              }}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-black text-xs shadow-md hover:shadow-lg transition cursor-pointer active:scale-98"
              title="Google AI Studio ও Remix ছাড়া সরাসরি পরিষ্কার A5 মেমো প্রিন্ট করুন"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>A5 সরাসরি প্রিন্ট</span>
            </a>

            {/* Save as PDF */}
            <button
              onClick={handleSaveAsPdf}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition cursor-pointer active:scale-95"
              title="A5 মেমোটি PDF ফাইল হিসেবে সংরক্ষণ করুন"
            >
              <Download className="w-3.5 h-3.5" />
              <span>PDF সেভ</span>
            </button>

            {/* Copy Receipt Text */}
            <button
              onClick={handleCopyMemoText}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 font-bold text-xs transition cursor-pointer"
              title="মেমোর সারাংশ কপি করুন"
            >
              {copiedMemo ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-600" />}
              <span>{copiedMemo ? 'কপি হয়েছে' : 'কপি'}</span>
            </button>

            {/* SMS / WhatsApp */}
            <button
              onClick={() => setShowSmsModal(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-300 font-bold text-xs transition cursor-pointer"
              title="কাস্টমারকে SMS বা হোয়াটসঅ্যাপে বার্তা পাঠান"
            >
              <MessageSquare className="w-3.5 h-3.5 text-teal-600" />
              <span className="hidden sm:inline">SMS / WhatsApp</span>
            </button>

            {/* Close */}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-700 cursor-pointer transition ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Helpful Explanation Banner for A5 0.25in Margin Print */}
        <div className="bg-amber-50/95 border-y border-amber-300 px-3.5 py-2 text-xs text-amber-950 space-y-1.5 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 pb-1">
            <div className="flex items-center gap-1.5 font-bold text-amber-900">
              <span className="text-base">🖨️</span>
              <span>শুধুমাত্র A5 প্রিন্ট সেটিংস গাইড (০.২৫" বর্ডার):</span>
            </div>
            <span className="text-[10px] bg-blue-100 text-blue-900 px-2 py-0.5 rounded font-bold">
              A5 • মোট {getA5Pages().pages.length}টি পেজ ({order.items.length}টি পোশাক)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-1 text-[11px] leading-tight">
            <div className="bg-white/80 p-1.5 rounded border border-amber-200">
              <strong>Destination:</strong> আপনার প্রিন্টার
            </div>
            <div className="bg-white/80 p-1.5 rounded border border-amber-200">
              <strong>Paper Size:</strong> শুধুমাত্র <strong>A5</strong>
            </div>
            <div className="bg-white/80 p-1.5 rounded border border-amber-200">
              <strong>Margins:</strong> Default / Custom <strong>০.২৫"</strong>
            </div>
            <div className="bg-white/80 p-1.5 rounded border border-amber-200">
              <strong>Scale:</strong> 100
            </div>
          </div>

          <div className="text-[11px] text-emerald-950 font-bold flex items-center gap-1.5 bg-emerald-100/80 px-2.5 py-1 rounded-lg border border-emerald-300">
            <span>✓</span>
            <span>
              <strong>Options:</strong> <span className="underline">Background graphics</span> টিক দিন — তাহলে বক্সের কালার ও শার্টের ছবি আসবে।
            </span>
          </div>
        </div>

        {/* Simplified A5-Only Toolbar */}
        <div className="print:hidden">
          <PrintPaperCustomizer
            config={config}
            onChange={handleConfigChange}
          />
        </div>

        {/* Scrollable Document Preview Area */}
        <div className="overflow-y-auto p-3 sm:p-6 bg-slate-200/80 flex justify-center items-start flex-1 min-h-[300px] print:p-0 print:m-0 print:bg-transparent print:overflow-visible">
          {/* Printable Document Paper Simulation (A5 with 0.25in border) */}
          <div
            ref={printContentRef}
            id="printable-memo-document"
            className={
              config.slipType === 'half_page_combo'
                ? `w-full ${getContainerMaxWidth()} ${getFontSizeClass()} transition-all duration-200 print:p-0 print:m-0`
                : `w-full ${getContainerMaxWidth()} ${getFontSizeClass()} bg-white text-slate-900 p-[0.25in] rounded-xl shadow-xl border border-slate-300 transition-all duration-200 print:shadow-none print:border-none print:p-0 print:m-0 print:rounded-none`
            }
          >
            {/* Shop Header (Optional Toggle - only for single slip mode to avoid duplicate header on A5 combo) */}
            {config.slipType !== 'half_page_combo' && config.showShopHeader && (
              <div className="border-b-2 border-slate-900 pb-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 shrink-0 rounded-full overflow-hidden border border-blue-200 p-0.5 bg-white shadow-2xs">
                    <img
                      src={shop.logoUrl || '/logo.png'}
                      alt="Tailor Logo"
                      className="w-full h-full object-contain rounded-full"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/logo.png';
                      }}
                    />
                  </div>
                  <div className="flex-1 text-center">
                    <div className="inline-block px-2.5 py-0.5 mb-0.5 bg-blue-50 text-blue-900 border border-blue-200 rounded-full text-[10px] font-bold">
                      ★ {shop.specialty} ★
                    </div>
                    <h1 className="text-xl sm:text-2xl font-black tracking-wide text-slate-900 font-['Hind_Siliguri',sans-serif]">
                      {shop.name}
                    </h1>
                    <p className="text-[11px] font-semibold text-slate-700">
                      প্রোপাইটার: <span className="font-bold text-slate-900">{shop.proprietor}</span>
                    </p>
                    <p className="text-[10px] text-slate-600">
                      {shop.address}
                    </p>
                    <p className="text-[10px] font-semibold text-slate-800 flex items-center justify-center gap-1 mt-0.5">
                      <Phone className="w-2.5 h-2.5 text-slate-700" />
                      <span>মোবাইল: {phonesList.join(' , ')}</span>
                    </p>
                  </div>
                  <div className="w-14 h-14 sm:w-16 sm:h-16 shrink-0 rounded-full overflow-hidden border border-amber-500/40 p-0.5 bg-white shadow-2xs hidden sm:block">
                    <img
                      src={shop.logoUrl || '/logo.png'}
                      alt="Tailor Logo"
                      className="w-full h-full object-contain rounded-full"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/logo.png';
                      }}
                    />
                  </div>
                </div>
                {shop.tagline && (
                  <div className="text-[10px] italic text-slate-500 mt-1 text-center">
                    "{shop.tagline}"
                  </div>
                )}
              </div>
            )}

            {/* Customer Information & Order Meta (only for single slip mode) */}
            {config.slipType !== 'half_page_combo' && config.showCustomerInfo && (
              <div className="flex flex-wrap items-center justify-between mt-2.5 pb-2.5 border-b border-dashed border-slate-300 text-xs gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 p-1.5 bg-red-50/90 border-2 border-red-500 rounded-lg print:border-2 print:border-black print:bg-white w-fit">
                    <span className="text-xs font-bold text-red-800 print:text-black">অর্ডার নং:</span>
                    <span className="font-black text-2xl sm:text-3xl text-red-600 print:text-black tracking-tight font-mono leading-none">
                      {order.tokenNo}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">গ্রাহকের নাম: </span>
                    <span className="font-bold text-slate-900">{order.customerName}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">মোবাইল: </span>
                    <span className="font-semibold text-slate-900">{order.customerPhone}</span>
                  </div>
                  {order.customerAddress && (
                    <div>
                      <span className="text-slate-500">ঠিকানা: </span>
                      <span>{order.customerAddress}</span>
                    </div>
                  )}
                </div>

                <div className="space-y-0.5 text-right mt-1 sm:mt-0">
                  <div className="inline-block px-2 py-0.5 bg-slate-100 rounded text-[11px] font-bold text-slate-800 print:hidden">
                    {config.slipType === 'half_page_combo' && 'A5 ১-পাতা (কাস্টমার কপি + কারিগর ব্লুপ্রিন্ট)'}
                    {config.slipType === 'memo' && 'কাস্টমার ক্যাশ মেমো'}
                    {config.slipType === 'cutting' && 'কাটিং মাস্টার মাপ স্লিপ'}
                    {config.slipType === 'both' && 'মেমো ও কাটিং স্লিপ'}
                  </div>
                  <div>
                    <span className="text-slate-500">অর্ডার তারিখ: </span>
                    <span className="font-semibold">{formatDisplayDate(order.orderDate)}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">ডেলিভারি তারিখ: </span>
                    <span className="font-black text-blue-700 underline">{formatDisplayDate(order.deliveryDate)}</span>
                  </div>
                  {order.isUrgent && (
                    <div className="inline-block px-2 py-0.5 bg-red-100 text-red-700 font-bold text-[10px] rounded">
                      ⚠️ অতীব জরুরি
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* SLIP CONTENT RENDERING */}
            {config.slipType === 'half_page_combo' && renderHalfPageComboContent()}

            {config.slipType === 'memo' && renderCashMemoContent()}

            {config.slipType === 'cutting' && renderCuttingSlipContent()}

            {config.slipType === 'both' && (
              <div className="space-y-6">
                <div>
                  <div className="bg-blue-50 border border-blue-200 px-2 py-1 rounded text-xs font-bold text-blue-900 mb-2">
                    ১. কাস্টমার কপি (ক্যাশ মেমো)
                  </div>
                  {renderCashMemoContent()}
                </div>

                {/* Page Break / Slip divider */}
                <div className="page-break-after-slip border-t-2 border-dashed border-slate-400 pt-4 mt-6">
                  <div className="bg-amber-50 border border-amber-300 px-2 py-1 rounded text-xs font-bold text-amber-900 mb-2">
                    ২. কারখানা / কাটিং মাস্টার কপি
                  </div>
                  {renderCuttingSlipContent()}
                </div>
              </div>
            )}

            {/* Signature Area (Optional Toggle - only for single slip mode) */}
            {config.slipType !== 'half_page_combo' && config.showSignatures && (
              <div className="mt-6 pt-4 border-t border-slate-300 flex justify-between items-end text-[11px] text-slate-600">
                <div className="text-center">
                  <div className="w-24 border-b border-slate-400 mb-1"></div>
                  <span>গ্রাহকের স্বাক্ষর</span>
                </div>
                <div className="text-center">
                  <span className="font-semibold text-slate-900 block font-['Hind_Siliguri']">{shop.name}</span>
                  <div className="w-28 border-b border-slate-400 mb-1 mt-2"></div>
                  <span>কাটিং মাস্টার / ব্যবস্থাপক</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-3 border-t border-slate-200 bg-slate-50 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2 print:hidden shrink-0">
          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>
              প্রিন্ট সাইজ: <strong>শুধুমাত্র A5 (১৪৮ × ২১০ মিমি • ০.২৫" বর্ডার)</strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold cursor-pointer shadow-2xs"
            >
              বন্ধ করুন
            </button>
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {showSmsModal && (
          <CustomerSmsModal
            order={order}
            customer={customer}
            defaultTemplate="confirmed"
            onClose={() => setShowSmsModal(false)}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
};
