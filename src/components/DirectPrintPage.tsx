import React, { useEffect, useState } from 'react';
import { Order, DressItem, SHOP_INFO, AppSettings } from '../types';
import { CustomerCopyCard } from './CustomerCopyCard';
import { Garment2DDiagram } from './Garment2DDiagram';
import { formatDisplayDate } from '../utils/dateFormatter';
import { Scissors, Printer, X, CheckCircle, Download, Share2, Copy, Check, FileText } from 'lucide-react';

interface DirectPrintPageProps {
  order: Order;
  settings?: AppSettings;
}

interface SlipEntry {
  item: DressItem;
  itemIndex: number;
  role: 'কারিগর কপি' | 'মাস্টার কপি';
}

export const DirectPrintPage: React.FC<DirectPrintPageProps> = ({ order, settings }) => {
  const shop = settings?.shopInfo || SHOP_INFO;
  const phonesList = shop.altPhone ? [shop.phone, shop.altPhone] : [shop.phone];

  const items = order.items && order.items.length > 0 ? order.items : [];
  const allSlips: SlipEntry[] = [];
  items.forEach((item, idx) => {
    allSlips.push({ item, itemIndex: idx, role: 'কারিগর কপি' });
    allSlips.push({ item, itemIndex: idx, role: 'মাস্টার কপি' });
  });

  // Page 1: Customer Copy + first 2 slips; Page 2+: 3 slips per A5 page
  const pages: SlipEntry[][] = [];
  if (allSlips.length <= 2) {
    pages.push(allSlips);
  } else {
    pages.push(allSlips.slice(0, 2));
    for (let i = 2; i < allSlips.length; i += 3) {
      pages.push(allSlips.slice(i, i + 3));
    }
  }
  const totalPages = pages.length;

  const [copiedMemo, setCopiedMemo] = useState(false);

  // Generate clean Bengali formatted receipt for WhatsApp & Clipboard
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

  const handleSendWhatsApp = () => {
    const text = encodeURIComponent(getMemoTextSummary());
    const cleanPhone = order.customerPhone.replace(/[^0-9]/g, '');
    let targetPhone = cleanPhone;
    if (targetPhone.startsWith('0')) {
      targetPhone = '88' + targetPhone;
    }
    const url = targetPhone.length >= 11 
      ? `https://api.whatsapp.com/send?phone=${targetPhone}&text=${text}`
      : `https://api.whatsapp.com/send?text=${text}`;
    window.open(url, '_blank');
  };

  const handleSaveAsPdf = () => {
    // Set descriptive title so when user chooses "Save as PDF", the browser pre-fills the file name cleanly
    document.title = `আই.ভি টেইলার্স - মেমো ${order.tokenNo} - ${order.customerName}`;
    window.print();
  };

  // Auto trigger print dialog once fonts and DOM are fully rendered
  useEffect(() => {
    // Change document title so if browser headers are enabled, it shows shop name cleanly
    const prevTitle = document.title;
    document.title = `আই.ভি টেইলার্স - মেমো ${order.tokenNo}`;

    let isCancelled = false;

    const prepareAndPrint = async () => {
      try {
        if (document.fonts?.ready) {
          await document.fonts.ready;
        }
      } catch {
        // ignore
      }

      // Small delay to ensure browser layout & SVG/CSS rendering is 100% complete
      setTimeout(() => {
        if (!isCancelled) {
          window.print();
        }
      }, 500);
    };

    prepareAndPrint();

    return () => {
      isCancelled = true;
      document.title = prevTitle;
    };
  }, [order.tokenNo]);

  return (
    <div className="min-h-screen bg-slate-100 p-2 sm:p-4 flex flex-col items-center justify-start print:p-0 print:m-0 print:bg-white print:min-h-0 print:h-auto select-none">
      {/* Dynamic page print style */}
      <style>{`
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
          font-family: 'Hind Siliguri', system-ui, sans-serif !important;
        }
        @media print {
          .no-print, .print\\:hidden, button {
            display: none !important;
          }
          html, body, #root, #root > div {
            padding: 0 !important;
            margin: 0 !important;
            background: white !important;
            visibility: visible !important;
            height: auto !important;
            max-height: none !important;
            overflow: visible !important;
          }
          #printable-memo-document {
            display: block !important;
            visibility: visible !important;
            opacity: 1 !important;
            width: 100% !important;
            max-width: 135mm !important;
            height: auto !important;
            max-height: none !important;
            margin: 0 auto !important;
            padding: 0 !important;
            border: none !important;
            box-shadow: none !important;
            background: white !important;
            color: black !important;
            overflow: visible !important;
          }
          #printable-memo-document * {
            visibility: visible !important;
            opacity: 1 !important;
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
        }
      `}</style>

      {/* On-Screen Professional Action Bar (Hidden in Print) */}
      <div className="no-print w-full max-w-[146mm] mb-3 bg-white border border-slate-300 rounded-xl p-3 shadow-md flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <CheckCircle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xs sm:text-sm font-black text-slate-900 leading-tight flex items-center gap-1.5">
              <span>A5 মেমো প্রিন্ট ও সেভ সেন্টার</span>
              <span className="px-1.5 py-0.2 bg-blue-100 text-blue-800 rounded text-[9.5px] font-bold font-mono">
                #{order.tokenNo}
              </span>
            </h2>
            <p className="text-[10px] text-slate-500 leading-tight">
              গ্রাহক: <strong>{order.customerName}</strong> ({order.customerPhone}) • বিল: <strong>৳{order.totalAmount}</strong>
            </p>
          </div>
        </div>

        {/* Professional Save & Export Buttons Suite */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Save as PDF */}
          <button
            onClick={handleSaveAsPdf}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition cursor-pointer active:scale-95"
            title="Destination: 'Save as PDF' নির্বাচন করে সরাসরি নিখুঁত A5 PDF ফাইলে সংরক্ষণ করুন"
          >
            <Download className="w-3.5 h-3.5" />
            <span>PDF সেভ করুন</span>
          </button>

          {/* WhatsApp Direct Share */}
          <button
            onClick={handleSendWhatsApp}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#128C7E] hover:bg-[#075E54] text-white font-bold text-xs shadow-xs transition cursor-pointer active:scale-95"
            title="গ্রাহকের হোয়াটসঅ্যাপে মেমো ও বিলের তথ্য পাঠান"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>WhatsApp</span>
          </button>

          {/* Copy Formatted Text Receipt */}
          <button
            onClick={handleCopyMemoText}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-300 shadow-2xs transition cursor-pointer active:scale-95"
            title="মেমোর সারাংশ টেক্সট আকারে ক্লিপবোর্ডে কপি করুন"
          >
            {copiedMemo ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-600" />}
            <span>{copiedMemo ? 'কপি হয়েছে ✓' : 'মেমো কপি'}</span>
          </button>

          {/* Print A5 Button */}
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition cursor-pointer active:scale-95"
            title="প্রিন্টারে ১ পাতায় সরাসরি মেমো প্রিন্ট দিন"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>প্রিন্ট করুন</span>
          </button>

          {/* Close */}
          <button
            onClick={() => window.close()}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs cursor-pointer transition"
            title="উইন্ডো বন্ধ করুন"
          >
            <X className="w-3.5 h-3.5" />
            <span>বন্ধ</span>
          </button>
        </div>
      </div>

      {/* On-Screen Printer Settings Guide (Hidden in Print) */}
      <div className="no-print w-full max-w-[148mm] mb-3 bg-amber-50 border border-amber-300 rounded-xl p-2.5 text-xs text-amber-950 shadow-xs">
        <div className="flex items-center justify-between gap-1.5 font-bold text-amber-900 mb-1 border-b border-amber-200 pb-1">
          <div className="flex items-center gap-1.5">
            <span>🖨️</span>
            <span>শুধুমাত্র A5 প্রিন্ট সেটিংস গাইড (০.২৫" বর্ডার):</span>
          </div>
          <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-900 font-mono text-[10px]">
            মোট {totalPages}টি A5 পেজ ({items.length}টি পোশাক)
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] leading-tight">
          <div>• <strong>Destination:</strong> আপনার প্রিন্টার <span className="text-[10px] text-amber-800">(অথবা "Save as PDF")</span></div>
          <div>• <strong>Paper Size:</strong> শুধুমাত্র <strong>A5</strong> (১৪৮ × ২১০ মিমি)</div>
          <div>• <strong>Margins:</strong> Default / Custom <strong>০.২৫"</strong> <span className="text-[10px] text-amber-800">(স্বয়ংক্রিয় ০.২৫" বর্ডার)</span></div>
          <div>• <strong>Scale:</strong> 100</div>
          <div className="sm:col-span-2 text-emerald-950 font-bold bg-emerald-100/80 p-1.5 rounded border border-emerald-300 mt-0.5 flex items-center gap-1">
            <span>✓</span>
            <span><strong>Options:</strong> <span className="underline">Background graphics</span> টিক দিন — তাহলে বক্সের কালার ও শার্টের ছবি আসবে।</span>
          </div>
        </div>
      </div>

      {/* Printable Document Pages (Page 1: Customer Copy + 2 slips; Page 2+: up to 3 slips per A5 page) */}
      <div
        id="printable-memo-document"
        className="w-full max-w-[148mm] space-y-5 print:space-y-0 m-0 print:m-0 print:p-0"
      >
        {pages.map((pageSlips, pageIdx) => {
          const isFirstPage = pageIdx === 0;
          const isLastPage = pageIdx === pages.length - 1;
          const isFullThreeSlips = !isFirstPage && pageSlips.length === 3;

          return (
            <div
              key={pageIdx}
              className={`a5-page-sheet w-full bg-white text-slate-900 shadow-md border border-slate-300 p-[0.25in] m-0 print:border-none print:shadow-none print:m-0 print:p-0 flex flex-col ${
                isFirstPage || isFullThreeSlips ? 'justify-between' : 'justify-start gap-2.5'
              } overflow-hidden min-h-[192mm] max-h-[194mm] ${
                isLastPage ? 'a5-page-last' : 'a5-page-break-after'
              }`}
            >
              {/* Page 1: একটিমাত্র কাস্টমার কপি */}
              {isFirstPage && (
                <>
                  <div className="shrink-0 overflow-hidden">
                    <CustomerCopyCard order={order} shop={shop} phonesList={phonesList} />
                  </div>

                  {pageSlips.length > 0 && (
                    <div className="flex items-center justify-center gap-1.5 py-0.5 text-[7.5px] text-slate-500 font-mono select-none print:text-black shrink-0">
                      <Scissors className="w-3 h-3 text-slate-700" />
                      <span className="font-bold tracking-wider">- - - - - - - - - - ✂️ কেটে আলাদা করার লাইন (কাস্টমার কপি এবং {pageSlips[0].role}) - - - - - - - - - -</span>
                      <Scissors className="w-3 h-3 text-slate-700" />
                    </div>
                  )}
                </>
              )}

              {/* Slips on this A5 Page (2 on Page 1, up to 3 on Page 2+) */}
              {pageSlips.map((entry, sIdx) => {
                const nextEntry = pageSlips[sIdx + 1];
                const isMaster = entry.role === 'মাস্টার কপি';

                return (
                  <React.Fragment key={`${entry.item.id || entry.itemIndex}-${entry.role}-${sIdx}`}>
                    <div className="shrink-0">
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
                      <div className="flex items-center justify-center gap-1.5 py-0.5 text-[7.5px] text-slate-500 font-mono select-none print:text-black shrink-0">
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
    </div>
  );
};
