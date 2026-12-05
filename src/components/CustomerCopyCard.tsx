import React, { useMemo } from 'react';
import QRCode from 'qrcode';
import { Order, ShopProfile } from '../types';
import { formatDisplayDate } from '../utils/dateFormatter';

interface CustomerCopyCardProps {
  order: Order;
  shop?: ShopProfile;
  phonesList?: string[];
}

const toBanglaDigits = (value: number | string): string => {
  const bn = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(value).replace(/\d/g, (d) => bn[Number(d)]);
};

export const CustomerCopyCard: React.FC<CustomerCopyCardProps> = ({
  order,
  shop,
}) => {
  const dressQuantitySummary =
    order.items.length > 0
      ? order.items
          .map((item) => `${item.title} -${toBanglaDigits(Number(item.quantity) || 1)}`)
          .join(' ; ')
      : 'পাঞ্জাবি -১';
  const shopAddress = shop?.address || 'সুলতান মোড় (মোবাইল টাওয়ার) সংলগ্ন বদরগঞ্জ রোড, রংপুর।';

  // Generate synchronous crisp vector SVG QR Code with full order details & center sewing machine badge
  const qrData = useMemo(() => {
    const orderDateStr = formatDisplayDate(order.orderDate);
    const deliveryDateStr = formatDisplayDate(order.deliveryDate);
    const dressDetailsForQr =
      order.items.length > 0
        ? order.items
            .map((item) => {
              const qty = toBanglaDigits(Number(item.quantity) || 1);
              const cloth = item.clothDetails?.trim();
              return cloth ? `${item.title} (${qty} পিস, ${cloth})` : `${item.title} (${qty} পিস)`;
            })
            .join('; ')
        : 'পাঞ্জাবি (১ পিস)';

    const fullPayload = [
      `আই.ভি টেইলার্স`,
      `অর্ডার নং: ${order.tokenNo}`,
      `গ্রাহকের নাম: ${order.customerName}${order.customerPhone ? ` (${order.customerPhone})` : ''}`,
      `অর্ডার তারিখ: ${orderDateStr}`,
      `ডেলিভারি তারিখ: ${deliveryDateStr}`,
      `পোশাকের বিবরণ: ${dressDetailsForQr}`,
      `টাকা: ৳${order.totalAmount}`,
      `জমা: ৳${order.advancePaid || 0}`,
      `বাকি: ৳${order.dueAmount}`,
    ].join('\n');

    try {
      const encodedBytes = new TextEncoder().encode(fullPayload);
      const ecLevel: 'H' | 'Q' | 'M' =
        encodedBytes.length <= 86 ? 'H' : encodedBytes.length <= 160 ? 'Q' : 'M';

      let qr;
      try {
        qr = QRCode.create([{ data: encodedBytes, mode: 'byte' }], {
          errorCorrectionLevel: ecLevel,
        });
      } catch {
        // Fallback to Level L if an exceptionally long multi-item order exceeds M capacity
        qr = QRCode.create([{ data: encodedBytes, mode: 'byte' }], {
          errorCorrectionLevel: 'L',
        });
      }

      const size = qr.modules.size;
      const center = size / 2;
      const clearHalf = Math.max(3.6, size * 0.102);

      const isFinderCell = (r: number, c: number) =>
        (r < 7 && c < 7) ||
        (r < 7 && c >= size - 7) ||
        (r >= size - 7 && c < 7);

      const isCenterClearCell = (r: number, c: number) =>
        Math.abs(c + 0.5 - center) <= clearHalf &&
        Math.abs(r + 0.5 - center) <= clearHalf;

      // Render data modules crisply (sharp minimal inset for high-density QR so camera scanners read effortlessly)
      let dataPath = '';
      const inset = size > 65 ? 0.025 : 0.08;
      const modSize = 1 - inset * 2;
      const rad = size > 65 ? 0.06 : 0.18;

      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (isFinderCell(r, c) || isCenterClearCell(r, c)) continue;
          if (qr.modules.get(r, c)) {
            const x = +(c + inset).toFixed(2);
            const y = +(r + inset).toFixed(2);
            const s = +modSize.toFixed(2);
            const lineLen = +(s - rad * 2).toFixed(2);
            dataPath += `M${+(x + rad).toFixed(2)},${y}h${lineLen}q${rad},0 ${rad},${rad}v${lineLen}q0,${rad} -${rad},${rad}h-${lineLen}q-${rad},0 -${rad},-${rad}v-${lineLen}q0,-${rad} ${rad},-${rad}z`;
          }
        }
      }

      return { size, dataPath, clearHalf };
    } catch {
      return null;
    }
  }, [
    order.tokenNo,
    order.customerName,
    order.customerPhone,
    order.orderDate,
    order.deliveryDate,
    order.items,
    order.totalAmount,
    order.advancePaid,
    order.dueAmount,
  ]);

  return (
    <div
      className="w-full h-[55mm] max-h-[55.5mm] mx-auto overflow-hidden bg-white flex flex-col justify-between text-slate-900 select-none box-border border-0 print:border-none print:shadow-none"
      style={{
        width: '100%',
        height: '55mm',
        maxHeight: '55.5mm',
      }}
    >
      {/* Upper Section: Left Brand Image (Exact 2.75in × 2in) + Right Order Data Section */}
      <div className="flex-1 flex flex-row items-stretch min-h-0 overflow-hidden relative">
        {/* ================= LEFT SIDE: USER-UPLOADED BRAND BANNER (2.75in × 2in) ================= */}
        <div
          className="bg-white relative overflow-hidden shrink-0 flex items-center justify-center p-0 m-0"
          style={{
            width: '2.75in',
            height: '2in',
            minWidth: '2.75in',
            minHeight: '2in',
            maxWidth: '2.75in',
            maxHeight: '2in',
          }}
        >
          <img
            src="/assets/aistudio/NEW_IMAJ_clean_825x600.jpg"
            alt={shop?.name || 'আই.ভি টেইলার্স'}
            referrerPolicy="no-referrer"
            className="block select-none object-fill"
            style={{
              width: '2.75in',
              height: '2in',
              minWidth: '2.75in',
              minHeight: '2in',
              maxWidth: '2.75in',
              maxHeight: '2in',
            }}
          />
        </div>

        {/* ================= RIGHT SIDE: CUSTOMER COPY INFO (COMPACT A5 FIT) ================= */}
        <div className="flex-1 bg-white px-1.5 py-[2px] flex flex-col justify-between min-w-0 overflow-hidden">
          {/* Header Row: Dark Blue Pill '📝 অর্ডার তথ্য' + 'কাস্টমার কপি' Badge */}
          <div className="flex items-center justify-between pb-[2px] border-b border-slate-200 shrink-0">
            <div className="bg-[#103b66] text-white text-[8.5px] font-bold px-1.5 py-[1px] rounded-full flex items-center gap-0.5 shadow-2xs leading-tight">
              <span>📝</span>
              <span className="tracking-wide">অর্ডার তথ্য</span>
            </div>
            <span className="text-[8px] font-black text-rose-700 bg-rose-50 px-1.5 py-[1px] rounded-full leading-none border border-rose-200">
              কাস্টমার কপি
            </span>
          </div>

          {/* Two-Column Customer Copy Data Grid */}
          <div className="flex-1 flex flex-row items-stretch justify-between gap-1 py-[2px] min-h-0">
            {/* বাম দিক (Left): অর্ডার নং, গ্রাহকের নাম, অর্ডার তারিখ, ডেলিভারি তারিখ, পোশাক, মোট টাকা ও জমা */}
            <div className="w-[65%] pr-1 border-r border-slate-200 flex flex-col justify-between min-w-0">
              {/* ১. অর্ডার নং */}
              <div className="flex items-baseline gap-1 leading-none">
                <strong className="text-slate-800 text-[8.5px] font-bold shrink-0">অর্ডার নং:</strong>
                <span className="font-mono font-black text-slate-950 text-[18px] leading-none tracking-wide">
                  {order.tokenNo}
                </span>
              </div>

              {/* ২. গ্রাহকের নাম */}
              <div className="flex items-baseline gap-1 leading-tight min-w-0">
                <strong className="text-slate-800 text-[8.5px] font-bold shrink-0">গ্রাহক:</strong>
                <span className="font-black text-slate-950 text-[9.5px] leading-tight truncate">
                  {order.customerName}
                </span>
              </div>

              {/* ৩. অর্ডার তারিখ */}
              <div className="flex items-baseline gap-1 leading-none">
                <strong className="text-slate-900 text-[8.5px] font-bold shrink-0">অর্ডার তারিখ:</strong>
                <span className="font-mono font-black text-slate-950 text-[9.5px] leading-none whitespace-nowrap">
                  {formatDisplayDate(order.orderDate)}
                </span>
              </div>

              {/* ৪. ডেলিভারি তারিখ */}
              <div className="flex items-baseline gap-1 leading-none">
                <strong className="text-rose-900 text-[8.5px] font-black shrink-0">ডেলিভারি তারিখ:</strong>
                <span className="font-mono font-black text-rose-700 text-[9.5px] leading-none whitespace-nowrap">
                  {formatDisplayDate(order.deliveryDate)}
                </span>
              </div>

              {/* ৫. পোশাক : জুব্বা -১ ; সেলোয়ার -১ */}
              <div className="flex items-baseline gap-1 leading-tight min-w-0">
                <strong className="text-slate-800 text-[8.5px] font-bold shrink-0">পোশাক:</strong>
                <span className="font-black text-slate-950 text-[8.5px] leading-[1.12] line-clamp-2 break-words">
                  {dressQuantitySummary}
                </span>
              </div>

              {/* ৬. মোট ও জমা */}
              <div className="flex items-baseline justify-between gap-1 leading-none pt-[1px]">
                <span className="flex items-baseline gap-0.5">
                  <strong className="text-slate-800 text-[8.5px] font-bold">মোট:</strong>
                  <span className="font-mono font-black text-slate-950 text-[10.5px] leading-none">
                    ৳{order.totalAmount}
                  </span>
                </span>
                <span className="flex items-baseline gap-0.5">
                  <strong className="text-emerald-800 text-[8.5px] font-bold">জমা:</strong>
                  <span className="font-mono font-black text-emerald-900 text-[10.5px] leading-none">
                    ৳{order.advancePaid || 0}
                  </span>
                </span>
              </div>
            </div>

            {/* ডান অংশ (Right): এই তথ্যগুলোর একটি QR কোড এবং বাকি */}
            <div className="w-[35%] pl-0.5 flex flex-col items-center justify-between text-center min-w-0">
              <div className="flex-1 flex flex-col items-center justify-center min-h-0">
                {qrData ? (
                  <div
                    className="bg-white p-[2px] border border-slate-300 rounded-md shadow-2xs print:border-slate-800"
                    title="অর্ডারের তথ্যের স্মার্ট QR কোড"
                  >
                    <svg
                      viewBox={`-1.5 -1.5 ${qrData.size + 3} ${qrData.size + 3}`}
                      className="w-[70px] h-[70px] block"
                      shapeRendering="geometricPrecision"
                      aria-label={`Order ${order.tokenNo} QR Code`}
                    >
                      {/* Clean White Background */}
                      <rect
                        x={-1.5}
                        y={-1.5}
                        width={qrData.size + 3}
                        height={qrData.size + 3}
                        fill="#ffffff"
                      />

                      {/* Sleek Rounded Finder Eyes (Top-Left, Top-Right, Bottom-Left) */}
                      {[
                        { x: 0, y: 0 },
                        { x: qrData.size - 7, y: 0 },
                        { x: 0, y: qrData.size - 7 },
                      ].map((pos, idx) => (
                        <g key={idx}>
                          <rect
                            x={pos.x + 0.5}
                            y={pos.y + 0.5}
                            width={6}
                            height={6}
                            rx={1.25}
                            fill="none"
                            stroke="#0f172a"
                            strokeWidth={1}
                          />
                          <rect
                            x={pos.x + 2}
                            y={pos.y + 2}
                            width={3}
                            height={3}
                            rx={0.7}
                            fill="#0f172a"
                          />
                        </g>
                      ))}

                      {/* Clean Rounded QR Data Modules */}
                      <path d={qrData.dataPath} fill="#0f172a" />

                      {/* Centered Sewing Machine Badge */}
                      {(() => {
                        const cx = qrData.size / 2;
                        const cy = qrData.size / 2;
                        const badgeSize = qrData.clearHalf * 1.85;
                        const halfBadge = badgeSize / 2;
                        const scale = (badgeSize * 0.78) / 24;
                        const iconOffset = 12 * scale;
                        return (
                          <g>
                            {/* Crisp white rounded emblem backing */}
                            <rect
                              x={cx - halfBadge}
                              y={cy - halfBadge}
                              width={badgeSize}
                              height={badgeSize}
                              rx={badgeSize * 0.28}
                              fill="#ffffff"
                              stroke="#0f172a"
                              strokeWidth={0.45}
                            />
                            <rect
                              x={cx - halfBadge + 0.35}
                              y={cy - halfBadge + 0.35}
                              width={badgeSize - 0.7}
                              height={badgeSize - 0.7}
                              rx={badgeSize * 0.24}
                              fill="none"
                              stroke="#d97706"
                              strokeWidth={0.22}
                            />
                            {/* Classic Tailor Sewing Machine Illustration */}
                            <g
                              transform={`translate(${cx - iconOffset}, ${cy - iconOffset}) scale(${scale})`}
                            >
                              {/* Top spool pin & thread spool */}
                              <line
                                x1="14.5"
                                y1="4.0"
                                x2="14.5"
                                y2="7.2"
                                stroke="#0f172a"
                                strokeWidth="0.9"
                                strokeLinecap="round"
                              />
                              <rect
                                x="13.2"
                                y="4.6"
                                width="2.6"
                                height="2.2"
                                rx="0.5"
                                fill="#d97706"
                              />
                              {/* Main C-shaped sewing machine body */}
                              <path
                                d="M4.6 7.0 H16.6 C18.1 7.0 18.8 7.8 18.8 9.4 V17.4 H13.8 V12.9 C13.8 11.7 13.0 11.1 11.5 11.1 H8.2 V13.3 H4.6 Z"
                                fill="#0f172a"
                              />
                              {/* Decorative gold badge on arm */}
                              <circle cx="16.1" cy="12.7" r="0.95" fill="#f59e0b" />
                              {/* Tension dial on front */}
                              <circle cx="4.2" cy="10.2" r="0.9" fill="#d97706" />
                              {/* Needle bar, sharp needle & presser foot */}
                              <rect x="5.9" y="13.3" width="1.1" height="1.2" fill="#334155" />
                              <line
                                x1="6.45"
                                y1="14.5"
                                x2="6.45"
                                y2="17.0"
                                stroke="#0f172a"
                                strokeWidth="0.75"
                                strokeLinecap="round"
                              />
                              <path
                                d="M5.3 16.7 H7.7"
                                stroke="#475569"
                                strokeWidth="0.8"
                                strokeLinecap="round"
                              />
                              {/* Right flywheel */}
                              <line
                                x1="18.6"
                                y1="10.0"
                                x2="19.6"
                                y2="10.0"
                                stroke="#0f172a"
                                strokeWidth="1.0"
                              />
                              <circle
                                cx="20.4"
                                cy="10.0"
                                r="2.25"
                                fill="#ffffff"
                                stroke="#0f172a"
                                strokeWidth="0.95"
                              />
                              <circle cx="20.4" cy="10.0" r="0.8" fill="#d97706" />
                              {/* Sewing machine flat bed base */}
                              <rect
                                x="2.6"
                                y="17.2"
                                width="18.2"
                                height="2.6"
                                rx="0.75"
                                fill="#0f172a"
                              />
                              <line
                                x1="3.8"
                                y1="18.5"
                                x2="19.6"
                                y2="18.5"
                                stroke="#f59e0b"
                                strokeWidth="0.65"
                                strokeLinecap="round"
                              />
                            </g>
                          </g>
                        );
                      })()}
                    </svg>
                  </div>
                ) : (
                  <div className="w-[70px] h-[70px] border border-slate-300 rounded flex items-center justify-center text-[8px] text-slate-400">
                    QR
                  </div>
                )}
              </div>

              {/* বাকি */}
              <div className="w-full pt-[2px] border-t border-slate-200 flex items-baseline justify-center gap-0.5 leading-none shrink-0">
                <strong className="text-rose-800 text-[8.5px] font-black shrink-0">বাকি:</strong>
                <span className="font-mono font-black text-rose-700 text-[11px] leading-none">
                  ৳{order.dueAmount}
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Rules Block - Clean, Unboxed & Legible */}
          <div className="flex items-start gap-1 pt-[2px] border-t border-slate-200 shrink-0">
            <div className="w-[46px] flex flex-col justify-start shrink-0">
              <div className="bg-[#0d533d] text-white font-bold text-[6.5px] px-1 py-[1px] rounded-full text-center flex items-center justify-center gap-0.5 leading-none">
                <span>📋</span>
                <span>নিয়মাবলী</span>
              </div>
              <span className="text-[5.5px] text-blue-900 font-bold italic leading-[1.05] text-center block mt-[1px]">
                আপনার সন্তুষ্টিই লক্ষ্য
              </span>
            </div>
            <div className="flex-1 text-[5.6px] leading-[1.12] text-slate-800 space-y-[1px] min-w-0">
              <p className="font-medium">● কাপড় ডেলিভারী নেওয়ার পর কোনরূপ আপত্তি গ্রহণযোগ্য হইবে না।</p>
              <p className="font-medium">● অর্ডার দেওয়ার ৩০ দিনের মধ্যে কাপড় না নিলে পরে কোন দাবি গ্রহণযোগ্য হইবে না।</p>
              <p className="font-medium">● প্রাকৃতিক বা অনিবার্য কারণবশত ডেলিভারী তারিখ পরিবর্তন হতে পারে।</p>
            </div>
          </div>
        </div>
      </div>

      {/* ================= BOTTOM GREEN FOOTER BANNER ================= */}
      <div className="bg-[#0d533d] text-white text-[7.5px] font-semibold py-[2.5px] px-2 flex items-center justify-between leading-none shrink-0 border-t border-[#093c2c]">
        <div className="truncate">
          <span>{shopAddress}</span>
        </div>
        <div className="font-bold tracking-wider shrink-0 pl-2">
          <span>— আই.ভি টেইলার্স —</span>
        </div>
      </div>
    </div>
  );
};
