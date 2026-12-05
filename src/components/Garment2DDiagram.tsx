import React, { useMemo } from 'react';
import QRCode from 'qrcode';
import { DressStyleDetails } from '../types';
import { formatDisplayDate } from '../utils/dateFormatter';

interface Garment2DDiagramProps {
  orderNumber?: string | number;
  customerName?: string;
  customerPhone?: string;
  orderDate?: string;
  deliveryDate?: string;
  dressType: string;
  title: string;
  quantity?: number;
  measurements: Record<string, string>;
  styleDetails?: DressStyleDetails;
  clothDetails?: string;
  sampleTagNo?: string;
  className?: string;
  compact?: boolean;
  a5Fit?: boolean;
  showSamplePinBox?: boolean;
  slipMode?: boolean;
  subIndex?: number;
  totalItems?: number;
  slipRoleLabel?: string;
  slipTitle?: string;
  denseSlip?: boolean;
}

const toBanglaDigits = (value: number | string): string => {
  const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(value).replace(/\d/g, (d) => bnDigits[Number(d)] ?? d);
};

export const Garment2DDiagram: React.FC<Garment2DDiagramProps> = ({
  orderNumber,
  customerName,
  customerPhone,
  orderDate,
  deliveryDate,
  dressType,
  title,
  quantity = 1,
  measurements,
  styleDetails,
  clothDetails,
  sampleTagNo,
  className = '',
  compact = false,
  a5Fit = false,
  slipMode = false,
  subIndex,
  totalItems,
  slipRoleLabel,
  slipTitle,
  denseSlip = false,
}) => {
  // Normalize dress type & title
  const type = (dressType || '').toLowerCase();
  const normTitle = (title || '').toLowerCase();
  const extraDesigns = Array.isArray(styleDetails?.extraDesigns) ? styleDetails.extraDesigns : [];
  const hasKolidarDesign =
    extraDesigns.some((d) => d.includes('কলিদার')) ||
    type.includes('kolidar') ||
    normTitle.includes('কলিদার') ||
    normTitle.includes('kolidar');
  const isArabianDesign =
    type === 'arabian' ||
    type === 'jubba_arabian' ||
    normTitle.includes('এরাবিয়ান') ||
    normTitle.includes('এরাবিয়ান') ||
    normTitle.includes('arabian');
  const isJubbaDesign =
    !isArabianDesign &&
    (type === 'jubba' || normTitle.includes('জুব্বা') || normTitle.includes('jubba'));
  const isMadaniDesign =
    type === 'madani' ||
    normTitle.includes('মাদানী') ||
    normTitle.includes('মাদানি') ||
    normTitle.includes('madani');
  const isFaraPunjabiDesign =
    type === 'fara_punjabi' ||
    type === 'punjabi' ||
    normTitle.includes('ফারা পাঞ্জাবি') ||
    normTitle.includes('ফাড়া পাঞ্জাবি') ||
    normTitle.includes('fara');

  const customBlueprintImage =
    isMadaniDesign && hasKolidarDesign
      ? { src: '/assets/aistudio/madani__kolidar_fbe1cad2.png', alt: 'মাদানী কলিদার নকশা' }
      : hasKolidarDesign
      ? { src: '/assets/aistudio/Kolidar_0881b136.png', alt: 'কলিদার নকশা' }
      : isArabianDesign
      ? { src: '/assets/aistudio/Aribian_dd3ada73.png', alt: 'এরাবিয়ান নকশা' }
      : isJubbaDesign
      ? { src: '/assets/aistudio/jubba_d4803a6f.png', alt: 'জুব্বা নকশা' }
      : isMadaniDesign
      ? { src: '/assets/aistudio/madani_adbf49a4.png', alt: 'মাদানী নকশা' }
      : isFaraPunjabiDesign
      ? { src: '/assets/aistudio/fara_panjabi_dd8f0c57.png', alt: 'ফারা পাঞ্জাবি নকশা' }
      : null;

  const isPajama = type.includes('pajama') || type.includes('selwar') || type.includes('delwar');
  const isPant = type === 'pant';
  const isShirt = type.includes('shirt');
  const isKotiOrCourt = type.includes('koti') || type.includes('court') || type.includes('safari');
  // Default to Punjabi / Fara Punjabi / Kabli / Fotua when no dedicated photo blueprint matches
  const isPunjabiFamily = !isPajama && !isPant && !isShirt && !isKotiOrCourt && !customBlueprintImage;

  // Design-driven SVG details (collar, pocket, sleeve)
  const pocketStyleStr = (styleDetails?.pocketStyle || '').toLowerCase();
  const hasChestPocket = pocketStyleStr.includes('বুকপকেট') || pocketStyleStr.includes('বুক পকেট') || pocketStyleStr.includes('বুক') || pocketStyleStr.includes('chest');
  const hasNoPocket = pocketStyleStr.includes('পকেট ছাড়া') || pocketStyleStr.includes('পকেট নেই') || pocketStyleStr.includes('ছাড়া');
  const hasSidePockets = !hasNoPocket && (pocketStyleStr.includes('বগলে') || pocketStyleStr.includes('ভিতরে') || pocketStyleStr.includes('সাইড') || !styleDetails?.pocketStyle);

  const collarStyleStr = (styleDetails?.collarStyle || '').toLowerCase();
  const isRoundNeck = collarStyleStr.includes('গোল') || collarStyleStr.includes('রাউন্ড');
  const isShirtCollar = collarStyleStr.includes('শার্ট');

  const sleeveStyleStr = (styleDetails?.sleeveStyle || '').toLowerCase();
  const hasPlainSleeve = sleeveStyleStr.includes('প্লেন');

  // Upper garment ordered measurement slots: লম্বা, বুক, বুকের লুজ, পুট, হাতা, মুহুরী, কলার, কলারের লুজ, ঘের
  const punjabiShirtKeys = [
    { key: 'length', label: 'লম্বা' },
    { key: 'chest', label: 'বুক' },
    { key: 'chestLoose', label: 'বুকের লুজ' },
    { key: 'shoulder', label: 'পুট' },
    { key: 'sleeve', label: 'হাতা' },
    { key: 'cuff', label: 'মুহুরী' },
    { key: 'collar', label: 'কলার' },
    { key: 'collarLoose', label: 'কলারের লুজ' },
    { key: 'flare', label: 'ঘের' }
  ];

  const pajamaPantKeys = [
    { key: 'length', label: 'লম্বা' },
    { key: 'waist', label: 'কোমর' },
    { key: 'bottom', label: 'মুহুরী' },
    { key: 'thigh', label: 'রান' },
    { key: 'crotch', label: 'হাই' },
    { key: 'beltOrElastic', label: 'কোমরের ধরন' }
  ];

  const pantKeys = [
    { key: 'length', label: 'লম্বা' },
    { key: 'waist', label: 'কোমর' },
    { key: 'hip', label: 'হিপ' },
    { key: 'bottom', label: 'মুহুরী' },
    { key: 'thigh', label: 'রান' },
    { key: 'crotch', label: 'হাই' },
    { key: 'beltOrElastic', label: 'কোমরের ধরন' }
  ];

  const templateKeys = isPant ? pantKeys : isPajama ? pajamaPantKeys : punjabiShirtKeys;
  const grid12 = templateKeys.map(item => ({
    key: item.key,
    label: item.label,
    value: measurements[item.key] || ''
  }));

  const isKarigorCopy = slipRoleLabel === 'কারিগর কপি';

  // Generate QR code containing design details and measurement details for Karigor Copy
  const karigorQrData = useMemo(() => {
    if (!isKarigorCopy) return null;

    const measParts: string[] = [];
    const includedKeys = new Set<string>();
    const extraBanglaLabels: Record<string, string> = {
      length: 'লম্বা',
      chest: 'বুক',
      chestLoose: 'বুকের লুজ',
      shoulder: 'পুট',
      sleeve: 'হাতা',
      cuff: 'মুহুরী',
      collar: 'কলার',
      collarLoose: 'কলারের লুজ',
      flare: 'ঘের',
      waist: 'কোমর',
      hip: 'হিপ',
      bottom: 'মুহুরী',
      thigh: 'রান',
      crotch: 'হাই',
      knee: 'হাঁটু',
      armhole: 'বগল',
      beltOrElastic: 'কোমরের ধরন',
    };

    templateKeys.forEach((tk) => {
      includedKeys.add(tk.key);
      const val = (measurements?.[tk.key] || '').trim();
      if (val) {
        measParts.push(
          tk.key === 'beltOrElastic' ? `${tk.label}: ${val}` : `${tk.label}: ${val}"`
        );
      }
    });

    Object.entries(measurements || {}).forEach(([k, v]) => {
      if (includedKeys.has(k)) return;
      const val = String(v || '').trim();
      if (val) {
        const lbl = extraBanglaLabels[k] || k;
        measParts.push(k === 'beltOrElastic' ? `${lbl}: ${val}` : `${lbl}: ${val}"`);
      }
    });

    const designParts: string[] = [];
    if (styleDetails) {
      if (styleDetails.fitStyle) designParts.push(styleDetails.fitStyle);
      if (styleDetails.collarStyle) designParts.push(styleDetails.collarStyle);
      if (styleDetails.pocketStyle) designParts.push(styleDetails.pocketStyle);
      if (styleDetails.sleeveStyle) designParts.push(styleDetails.sleeveStyle);
      if (styleDetails.cuffStyle) designParts.push(styleDetails.cuffStyle);
      if (styleDetails.zipperStyle) designParts.push(styleDetails.zipperStyle);
      if (styleDetails.buttonStyle) designParts.push(styleDetails.buttonStyle);
      if (styleDetails.pattiStyle) designParts.push(styleDetails.pattiStyle);
      if (styleDetails.bottomCut) designParts.push(styleDetails.bottomCut);
      if (styleDetails.backPocket) {
        const cnt = Math.min(2, Math.max(1, Number(styleDetails.backPocketCount) || 1));
        designParts.push(`পিছনে পকেট (${cnt === 2 ? '২' : '১'}টি)`);
      }
      if (Array.isArray(styleDetails.stickerDesigns) && styleDetails.stickerDesigns.length > 0) {
        designParts.push(...styleDetails.stickerDesigns);
      }
      if (Array.isArray(styleDetails.extraDesigns) && styleDetails.extraDesigns.length > 0) {
        designParts.push(...styleDetails.extraDesigns);
      }
    }

    const lines: string[] = [];
    if (orderNumber !== undefined && orderNumber !== '') {
      lines.push(
        `অর্ডার নং: ${orderNumber}${totalItems && totalItems > 1 && subIndex ? ` (${subIndex}/${totalItems})` : ''}`
      );
    }
    lines.push(`পোশাক: ${title} (${toBanglaDigits(quantity)} পিস)`);
    lines.push(
      `মাপের বিবরণ: ${measParts.length > 0 ? measParts.join(', ') : 'উল্লেখ নেই'}`
    );
    lines.push(
      `ডিজাইনের বিবরণ: ${designParts.length > 0 ? designParts.join(' -- ') : 'সাধারণ'}`
    );
    if (clothDetails) {
      lines.push(`কাপড়: ${clothDetails}${sampleTagNo ? ` [ট্যাগ: ${sampleTagNo}]` : ''}`);
    }
    if (styleDetails?.specialNotes) {
      lines.push(`নোট: ${styleDetails.specialNotes}`);
    }

    const fullPayload = lines.join('\n');

    try {
      const encodedBytes = new TextEncoder().encode(fullPayload);
      const ecLevel: 'Q' | 'M' | 'L' =
        encodedBytes.length <= 150 ? 'Q' : encodedBytes.length <= 260 ? 'M' : 'L';

      let qr;
      try {
        qr = QRCode.create([{ data: encodedBytes, mode: 'byte' }], {
          errorCorrectionLevel: ecLevel,
        });
      } catch {
        qr = QRCode.create([{ data: encodedBytes, mode: 'byte' }], {
          errorCorrectionLevel: 'L',
        });
      }

      const size = qr.modules.size;
      let path = '';
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (qr.modules.get(r, c)) {
            path += `M${c},${r}h1v1h-1z`;
          }
        }
      }
      return { size, path };
    } catch {
      return null;
    }
  }, [
    isKarigorCopy,
    orderNumber,
    subIndex,
    totalItems,
    title,
    quantity,
    measurements,
    styleDetails,
    clothDetails,
    sampleTagNo,
    templateKeys,
  ]);

  return (
    <div
      className={`bg-white text-slate-900 font-sans print:shadow-none ${
        slipMode
          ? 'border-0 print:border-none rounded-none p-0.5 sm:p-1 shadow-none overflow-hidden'
          : a5Fit
          ? 'border-0 print:border-none shadow-none p-0 max-h-[135mm] overflow-hidden'
          : compact
          ? 'border-slate-800 p-1.5 border print:p-1'
          : 'border-2 border-slate-800 p-2.5 sm:p-3 print:p-2 rounded-xl shadow-sm'
      } ${className}`}
    >
      {/* 1. Slip Mode Header Bar */}
      {slipMode ? (
        <div className={`flex items-center justify-between gap-2 border-b border-slate-700 print:border-black ${denseSlip ? 'pb-0.5 mb-0.5' : 'pb-0.5 mb-1'}`}>
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {/* Box with ONLY the Order Number in Large Font filling the whole box */}
            <div className="border-2 border-slate-900 rounded px-2 py-0.5 bg-slate-50 text-slate-950 flex items-center justify-center min-w-[52px] shrink-0 print:border-black print:bg-white">
              <span className="font-mono font-black text-2xl sm:text-[26px] text-slate-950 leading-none tracking-wider text-center">
                {orderNumber}
              </span>
              {totalItems && totalItems > 1 && (
                <span className="text-[10px] font-bold text-slate-700 font-mono ml-1">
                  ({subIndex}/{totalItems})
                </span>
              )}
            </div>
            {slipTitle && (
              <span className="text-xs sm:text-[13px] font-black text-slate-950 leading-none shrink-0">
                {slipTitle}
              </span>
            )}
            <div className="min-w-0 flex-1 leading-tight">
              {customerName && (
                <div className="text-[11px] sm:text-[11.5px] font-bold text-slate-900 leading-tight break-words">
                  গ্রাহক: <strong className="font-black text-slate-950">{customerName}</strong>
                </div>
              )}
              {customerPhone && (
                <div className="text-[10px] sm:text-[10.5px] font-bold text-slate-900 font-mono leading-tight">
                  মোবাইল: <strong className="font-black text-slate-950">{customerPhone}</strong>
                </div>
              )}
            </div>
          </div>

          {(orderDate || deliveryDate) && (
            <div className="text-right shrink-0 font-mono whitespace-nowrap leading-tight space-y-0.5">
              {orderDate && (
                <div className="text-[11px] sm:text-[11.5px] font-bold text-slate-900">
                  অর্ডার: <strong className="font-black text-slate-950 text-[12px] sm:text-[13px]">{formatDisplayDate(orderDate)}</strong>
                </div>
              )}
              {deliveryDate && (
                <div className="text-[11px] sm:text-[11.5px] font-bold text-slate-950">
                  ডেলিভারি: <strong className="font-black text-slate-950 text-[12.5px] sm:text-[13.5px]">{formatDisplayDate(deliveryDate)}</strong>
                </div>
              )}
            </div>
          )}
        </div>
      ) : !a5Fit && (
        !compact ? (
          <div className="flex flex-wrap items-center justify-between gap-1.5 border-b-2 border-slate-800 pb-1.5 mb-2 print:border-black">
            <div className="flex items-center gap-2">
              {orderNumber && (
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-400 text-slate-950 font-black border-2 border-slate-900 print:border-black print:bg-white print:text-black shadow-xs">
                  <span className="text-xs sm:text-sm font-bold text-slate-800">অর্ডার নং:</span>
                  <span className="font-mono text-xl sm:text-2xl font-black tracking-tight leading-none">{orderNumber}</span>
                </div>
              )}
              <div>
                <h4 className="font-black text-slate-950 uppercase tracking-tight flex items-center gap-1.5 text-sm">
                  <span>✂️ {title}</span>
                  <span className="text-[9.5px] text-blue-700 bg-blue-50 px-1.5 py-0.2 rounded-full border border-blue-200 print:hidden font-bold">
                    কারিগর ব্লুপ্রিন্ট
                  </span>
                </h4>
                <span className="text-[10px] text-slate-600 font-medium">
                  পোশাকের ২ডি কাটিং চিত্র • নকশা অনুযায়ী কাপড় কাটিং করুন
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {customerName && (
                <span className="font-bold bg-blue-50 text-blue-900 rounded border border-blue-300 print:border-black print:bg-white px-2 py-0.5 text-[10.5px]">
                  কাস্টমার: <strong>{customerName}</strong>
                </span>
              )}
              {deliveryDate && (
                <span className="font-bold bg-emerald-50 text-emerald-900 rounded border border-emerald-300 print:border-black print:bg-white px-2 py-0.5 text-[10px]">
                  ডেলিভারি: {formatDisplayDate(deliveryDate)}
                </span>
              )}
              {clothDetails && (
                <span className="font-bold bg-amber-50 text-amber-950 rounded border border-amber-300 print:border-black print:bg-white px-2 py-0.5 text-[10px]">
                  কাপড়: {clothDetails} {sampleTagNo ? `[ট্যাগ: ${sampleTagNo}]` : ''}
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between pb-1 mb-1 border-b border-slate-200 text-xs print:border-black">
            <div className="flex items-center gap-1.5">
              <span className="font-black text-slate-900 text-xs">✂️ {title}</span>
              <span className="text-[8px] text-emerald-800 bg-emerald-50 px-1 py-0.2 rounded font-bold border border-emerald-200 print:hidden">
                কারিগর ব্লুপ্রিন্ট
              </span>
            </div>
            {clothDetails && (
              <span className="text-[8px] text-amber-950 font-bold bg-amber-50 px-1 rounded border border-amber-200 print:border-black print:bg-white">
                কাপড়: {clothDetails} {sampleTagNo ? `[ট্যাগ: ${sampleTagNo}]` : ''}
              </span>
            )}
          </div>
        )
      )}

      {/* 2. Side-by-Side Blueprint & Measurements Layout */}
      <div className={`flex flex-row items-stretch ${slipMode ? 'gap-1.5 print:gap-1.5' : a5Fit ? 'gap-1 print:gap-1' : 'gap-2 print:gap-1.5'}`}>
        {/* LEFT COLUMN: 2D Cutting Blueprint Diagram (Taller vertically, clean drawing without measurement labels) */}
        <div className={`${
          slipMode
            ? isKarigorCopy
              ? denseSlip
                ? 'w-[116px] sm:w-[122px] min-h-[144px] max-h-[168px] bg-white border-slate-800 print:border-black'
                : 'w-[120px] sm:w-[126px] min-h-[164px] max-h-[192px] bg-white border-slate-800 print:border-black'
              : denseSlip
              ? 'w-[134px] sm:w-[140px] min-h-[144px] max-h-[160px] bg-white border-slate-800 print:border-black'
              : 'w-[138px] sm:w-[146px] min-h-[164px] max-h-[184px] bg-white border-slate-800 print:border-black'
            : a5Fit 
            ? 'w-[170px] sm:w-[200px] max-h-[132mm] bg-blue-50/20 border-blue-400 print:border-black' 
            : compact 
            ? 'w-[130px] sm:w-[150px] min-h-[150px]' 
            : 'w-[150px] sm:w-[175px] min-h-[175px]'
        } shrink-0 bg-white rounded-lg border-2 border-slate-800 print:border-black p-1 flex flex-col items-center justify-between`}>
          <div className={`w-full flex-1 flex items-center justify-center select-none overflow-hidden ${slipMode ? (denseSlip ? 'h-[116px] max-h-[130px]' : 'h-[132px] max-h-[148px]') : a5Fit ? 'max-h-[112mm]' : ''}`}>
          {customBlueprintImage && (
            <img
              src={customBlueprintImage.src}
              alt={customBlueprintImage.alt}
              className="w-full h-full max-h-full object-contain select-none"
            />
          )}
          {isPunjabiFamily && (
            /* CLEAN 2D PUNJABI CUTTING DIAGRAM (NO OVERLAID MEASUREMENTS) */
            <svg
              viewBox="38 36 404 456"
              className="w-full h-full max-h-full drop-shadow-xs overflow-visible"
              preserveAspectRatio="xMidYMid meet"
              xmlns="http://www.w3.org/2000/svg"
            >

              {/* Background Fabric/Canvas Fill for Punjabi Outline */}
              {/* Punjabi Body + Sleeves Single Outer Contour */}
              <path
                d="M 210 74 
                   C 225 66, 255 66, 270 74 
                   L 352 96 
                   L 428 214 
                   L 394 234 
                   L 336 150 
                   L 326 166 
                   L 316 250 
                   L 328 325 
                   L 348 480 
                   C 310 488, 170 488, 132 480 
                   L 152 325 
                   L 164 250 
                   L 154 166 
                   L 144 150 
                   L 86 234 
                   L 52 214 
                   L 128 96 Z"
                fill="#ffffff"
                stroke="#0f172a"
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
              />

              {/* Fabric Texture Lines (Subtle light stitching texture) */}
              <path
                d="M 132 480 C 170 488, 310 488, 348 480"
                fill="none"
                stroke="#cbd5e1"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />

              {/* 1. TIRA / SHOULDER YOKE (পুট/তীরা কাটিং লাইন) */}
              <path
                d="M 128 96 L 210 74 M 270 74 L 352 96"
                fill="none"
                stroke="#0f172a"
                strokeWidth="2"
              />
              <path
                d="M 148 116 Q 240 100 332 116"
                fill="none"
                stroke="#94a3b8"
                strokeWidth="1.5"
                strokeDasharray="3 2"
              />

              {/* 2. SLEEVE ATTACHMENT SEAM (হাতা জোড়ার লাইন) */}
              <path
                d="M 128 96 C 146 116, 148 140, 154 166"
                fill="none"
                stroke="#64748b"
                strokeWidth="1.75"
              />
              <path
                d="M 352 96 C 334 116, 332 140, 326 166"
                fill="none"
                stroke="#64748b"
                strokeWidth="1.75"
              />

              {/* 3. SLEEVE CUFFS (হাতার কাফ ও বোতাম বা প্লেন হাতা) */}
              {!hasPlainSleeve ? (
                <g>
                  {/* Left Cuff */}
                  <polygon
                    points="52,214 86,234 78,248 44,228"
                    fill="#f1f5f9"
                    stroke="#0f172a"
                    strokeWidth="2"
                  />
                  <circle cx="65" cy="231" r="2" fill="#0f172a" />
                  <line x1="86" y1="210" x2="74" y2="230" stroke="#64748b" strokeWidth="1" strokeDasharray="2 1" />

                  {/* Right Cuff */}
                  <polygon
                    points="428,214 394,234 402,248 436,228"
                    fill="#f1f5f9"
                    stroke="#0f172a"
                    strokeWidth="2"
                  />
                  <circle cx="415" cy="231" r="2" fill="#0f172a" />
                  <line x1="394" y1="210" x2="406" y2="230" stroke="#64748b" strokeWidth="1" strokeDasharray="2 1" />
                </g>
              ) : (
                <g>
                  {/* Plain sleeve open ends */}
                  <line x1="52" y1="214" x2="86" y2="234" stroke="#0f172a" strokeWidth="2.5" />
                  <line x1="428" y1="214" x2="394" y2="234" stroke="#0f172a" strokeWidth="2.5" />
                </g>
              )}

              {/* 4. COLLAR / NECKLINE (কলার ডিজাইন অনুযায়ী) */}
              {isRoundNeck ? (
                <g>
                  {/* Round Neckline without standing collar */}
                  <path
                    d="M 210 74 C 220 98, 260 98, 270 74"
                    fill="#f1f5f9"
                    stroke="#0f172a"
                    strokeWidth="2"
                  />
                  <path
                    d="M 216 78 C 224 94, 256 94, 264 78"
                    fill="none"
                    stroke="#64748b"
                    strokeWidth="1.2"
                    strokeDasharray="2 1.5"
                  />
                </g>
              ) : isShirtCollar ? (
                <g>
                  {/* Shirt Collar Wings */}
                  <polygon points="210,74 196,96 226,92 234,74" fill="#dbeafe" stroke="#1d4ed8" strokeWidth="1.75" />
                  <polygon points="270,74 284,96 254,92 246,74" fill="#dbeafe" stroke="#1d4ed8" strokeWidth="1.75" />
                  <path d="M 210 74 C 220 86, 260 86, 270 74" fill="none" stroke="#0f172a" strokeWidth="1.5" />
                </g>
              ) : (
                <g>
                  {/* Standing Sherwani / Band Collar */}
                  <path
                    d="M 210 74 C 220 86, 260 86, 270 74"
                    fill="none"
                    stroke="#0f172a"
                    strokeWidth="2"
                  />
                  <path
                    d="M 210 74 C 210 50, 222 42, 237 42 L 243 42 C 258 42, 270 50, 270 74 L 265 74 C 265 54, 256 48, 243 48 L 237 48 C 224 48, 215 54, 215 74 Z"
                    fill="#dbeafe"
                    stroke="#1d4ed8"
                    strokeWidth="2"
                  />
                  <path
                    d="M 218 64 C 224 54, 232 50, 240 50 C 248 50, 256 54, 262 64"
                    fill="none"
                    stroke="#2563eb"
                    strokeWidth="1.25"
                    strokeDasharray="2 1.5"
                  />
                </g>
              )}

              {/* 5. FRONT BUTTON PLACKET (সামনের বোতাম পট্টি) */}
              <rect
                x="234"
                y="74"
                width="12"
                height="120"
                fill="#f8fafc"
                stroke="#0f172a"
                strokeWidth="1.75"
              />
              {/* Placket pointed bottom */}
              <polygon
                points="234,194 240,202 246,194"
                fill="#f8fafc"
                stroke="#0f172a"
                strokeWidth="1.75"
              />
              {/* Placket center stitch */}
              <line x1="240" y1="74" x2="240" y2="194" stroke="#94a3b8" strokeWidth="1" strokeDasharray="2 2" />

              {/* 5 Neat Placket Buttons with 4-hole look */}
              {[90, 114, 138, 162, 184].map((btnY, i) => (
                <g key={i}>
                  <circle cx="240" cy={btnY} r="2.75" fill="#ffffff" stroke="#0f172a" strokeWidth="1" />
                  <circle cx="239" cy={btnY - 0.75} r="0.5" fill="#0f172a" />
                  <circle cx="241" cy={btnY - 0.75} r="0.5" fill="#0f172a" />
                  <circle cx="239" cy={btnY + 0.75} r="0.5" fill="#0f172a" />
                  <circle cx="241" cy={btnY + 0.75} r="0.5" fill="#0f172a" />
                </g>
              ))}

              {/* 6. CHEST POCKET (বুক পকেট - User Request: যেমন বুকপকেট থাকলে বুকপকেটের ছবি হবে। উল্লেখ না থাকলে সেই ডিজাইনটি যুক্ত হবে না) */}
              {hasChestPocket && (
                <g>
                  <rect
                    x="256"
                    y="126"
                    width="24"
                    height="28"
                    rx="2"
                    fill="#ffffff"
                    stroke="#0f172a"
                    strokeWidth="1.5"
                  />
                  <path d="M 256 132 L 280 132" stroke="#0f172a" strokeWidth="1.5" />
                  <path d="M 256 148 L 268 154 L 280 148" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="2 1" />
                </g>
              )}

              {/* 7. SIDE POCKETS (সাইড পকেট - উল্লেখ বা পছন্দ থাকলে) */}
              {hasSidePockets && (
                <g>
                  <rect x="156" y="244" width="6" height="34" rx="2" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.25" />
                  <rect x="318" y="244" width="6" height="34" rx="2" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.25" />
                </g>
              )}

              {/* 8. SIDE SLITS / FARA (দুই পাশের ফাড়া) */}
              {/* Left Fara Notch & Cut Line */}
              <line x1="152" y1="325" x2="132" y2="480" stroke="#dc2626" strokeWidth="2.5" strokeDasharray="4 2.5" />
              <circle cx="152" cy="325" r="3" fill="#dc2626" />
              {/* Right Fara Notch & Cut Line */}
              <line x1="328" y1="325" x2="348" y2="480" stroke="#dc2626" strokeWidth="2.5" strokeDasharray="4 2.5" />
              <circle cx="328" cy="325" r="3" fill="#dc2626" />
            </svg>
          )}

          {isPajama && (
            /* PAJAMA / SELWAR 2D CUTTING DIAGRAM (CLEAN, NO OVERLAID MEASUREMENTS) */
            <svg
              viewBox="105 32 210 436"
              className="w-full h-full max-h-full drop-shadow-xs"
              preserveAspectRatio="xMidYMid meet"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Pajama Trouser Legs Outline */}
              <path
                d="M 120 40 
                   L 300 40 
                   L 282 460 
                   L 236 460 
                   L 210 200 
                   L 184 460 
                   L 138 460 Z"
                fill="#ffffff"
                stroke="#0f172a"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />

              {/* Waistband Stitch */}
              <line x1="120" y1="64" x2="300" y2="64" stroke="#64748b" strokeWidth="2" strokeDasharray="3 2" />
              <line x1="210" y1="40" x2="210" y2="200" stroke="#0f172a" strokeWidth="1.5" strokeDasharray="2 2" />

              {/* Crotch curve */}
              <path d="M 210 160 C 210 200, 210 200, 210 200" stroke="#0f172a" strokeWidth="2" />
            </svg>
          )}

          {isPant && (
            /* FORMAL PANT 2D CUTTING DIAGRAM (CLEAN, NO OVERLAID MEASUREMENTS) */
            <svg
              viewBox="105 32 210 436"
              className="w-full h-full max-h-full drop-shadow-xs"
              preserveAspectRatio="xMidYMid meet"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M 120 40 L 300 40 L 284 460 L 238 460 L 210 200 L 182 460 L 136 460 Z"
                fill="#ffffff"
                stroke="#0f172a"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <line x1="120" y1="62" x2="300" y2="62" stroke="#0f172a" strokeWidth="2" />
              <line x1="210" y1="62" x2="210" y2="150" stroke="#0f172a" strokeWidth="2" />

              {/* Fly and Pockets */}
              <path d="M 210 130 C 224 130, 224 80, 224 62" stroke="#64748b" strokeWidth="1.5" fill="none" />
              <line x1="126" y1="80" x2="160" y2="140" stroke="#0f172a" strokeWidth="2" />
              <line x1="294" y1="80" x2="260" y2="140" stroke="#0f172a" strokeWidth="2" />
            </svg>
          )}

          {isShirt && (
            /* SHIRT 2D CUTTING DIAGRAM (CLEAN, NO OVERLAID MEASUREMENTS) */
            <svg
              viewBox="30 50 400 345"
              className="w-full h-full max-h-full drop-shadow-xs"
              preserveAspectRatio="xMidYMid meet"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M 190 60 
                   L 270 60 
                   L 350 82 
                   L 420 180 
                   L 384 200 
                   L 330 134 
                   L 320 370 
                   Q 230 400 140 370 
                   L 130 134 
                   L 76 200 
                   L 40 180 
                   L 110 82 Z"
                fill="#ffffff"
                stroke="#0f172a"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />

              {/* Turn down shirt collar */}
              <polygon points="190,60 170,95 230,80 230,60" fill="#f1f5f9" stroke="#0f172a" strokeWidth="2" />
              <polygon points="270,60 290,95 230,80 230,60" fill="#f1f5f9" stroke="#0f172a" strokeWidth="2" />

              {/* Placket */}
              <line x1="230" y1="80" x2="230" y2="385" stroke="#0f172a" strokeWidth="2" />
              {[120, 160, 200, 240, 280, 320].map((y, i) => (
                <circle key={i} cx="230" cy={y} r="2.5" fill="#0f172a" />
              ))}

              {/* Left Pocket */}
              <rect x="250" y="130" width="26" height="30" rx="2" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
            </svg>
          )}

          {isKotiOrCourt && (
            /* KOTI / WAISTCOAT 2D CUTTING DIAGRAM (CLEAN, NO OVERLAID MEASUREMENTS) */
            <svg
              viewBox="100 42 220 320"
              className="w-full h-full max-h-full drop-shadow-xs"
              preserveAspectRatio="xMidYMid meet"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M 170 50 
                   L 250 50 
                   L 305 70 
                   L 290 140 
                   L 296 330 
                   L 210 354 
                   L 124 330 
                   L 130 140 
                   L 115 70 Z"
                fill="#ffffff"
                stroke="#0f172a"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <path d="M 170 50 L 210 130 L 250 50" fill="none" stroke="#0f172a" strokeWidth="2" />
              <line x1="210" y1="130" x2="210" y2="354" stroke="#0f172a" strokeWidth="2" />

              {/* 5 Buttons */}
              {[155, 190, 225, 260, 295].map((y, i) => (
                <circle key={i} cx="210" cy={y} r="2.75" fill="#d97706" stroke="#0f172a" strokeWidth="1" />
              ))}

              {/* Welt pockets */}
              <rect x="230" y="145" width="24" height="6" rx="1" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1" />
              <rect x="230" y="250" width="30" height="6" rx="1" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1" />
              <rect x="160" y="250" width="30" height="6" rx="1" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1" />
            </svg>
          )}
          </div>
          <span className="text-[10px] sm:text-[10.5px] font-black text-slate-950 print:text-black mt-0.5 text-center block w-full bg-slate-100 py-0.5 px-1 rounded border border-slate-400 print:border-black leading-tight break-words">
            {title} -{toBanglaDigits(quantity)}
          </span>
        </div>

        {/* RIGHT SIDE: Measurements & Specifications (+ Right Order No & QR Panel for Karigor Copy) */}
        <div className={`flex-1 min-w-0 flex flex-row items-stretch gap-1.5 pl-0.5`}>
          <div className={`flex-1 min-w-0 flex flex-col justify-between ${denseSlip ? 'space-y-0' : 'space-y-0.5'}`}>
            {/* 1. কাটিং মাপসমূহ (সব মাপ অক্ষুণ্ণ ও ফন্ট ছোট না করে) */}
            <div className="p-0">
              <div className="flex items-center justify-between font-black text-slate-900 print:text-black border-b border-slate-700 pb-0.2 mb-0.5 text-[9.5px] sm:text-[10px]">
                <div className="flex items-center gap-1.5">
                  <span className="px-1.5 py-0.2 bg-amber-100 text-amber-950 border border-amber-300 rounded text-[8.5px] font-black print:bg-white print:border-black">
                    {slipRoleLabel || 'মাস্টার কপি'}
                  </span>
                  <span className="font-black text-slate-950">📐 কাটিং মাস্টার মাপসমূহ:</span>
                </div>
                <span className="text-[9px] text-slate-600 font-mono font-bold">ইঞ্চি (")</span>
              </div>
              <div className={`grid ${
                isKarigorCopy
                  ? 'grid-cols-3'
                  : isPant
                  ? 'grid-cols-4'
                  : isPajama
                  ? 'grid-cols-3'
                  : 'grid-cols-5'
              } gap-0.5 sm:gap-1 ${denseSlip ? 'py-0' : 'py-0.2'}`}>
                {grid12.map((m) => (
                  <div 
                    key={m.key} 
                    className={`bg-white border border-slate-600 rounded px-1 ${denseSlip ? 'py-0.5' : 'py-1'} text-center shadow-none flex flex-col justify-between print:border-black print:bg-white`}
                  >
                    <span className={`block text-slate-900 font-bold ${denseSlip ? 'text-[9.5px] leading-none' : 'text-[10px] sm:text-[10.5px] leading-tight'} whitespace-nowrap truncate`}>
                      {m.label}
                    </span>
                    <span
                      className={`block font-black text-slate-950 leading-none mt-0.5 ${
                        m.key === 'beltOrElastic' ? 'font-sans text-[13px] sm:text-[14px]' : 'font-mono text-[17px]'
                      }`}
                    >
                      {m.value ? (m.key === 'beltOrElastic' ? m.value : `${m.value}"`) : '-'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 2. ডিজাইন ও স্টাইল বৈশিষ্ট্য (শুধু মান -- দ্বারা যুক্ত) */}
            {styleDetails && (
              styleDetails.fitStyle ||
              styleDetails.collarStyle ||
              styleDetails.pocketStyle ||
              styleDetails.sleeveStyle ||
              styleDetails.cuffStyle ||
              styleDetails.zipperStyle ||
              styleDetails.buttonStyle ||
              styleDetails.backPocket ||
              (styleDetails.stickerDesigns && styleDetails.stickerDesigns.length > 0) ||
              (styleDetails.extraDesigns && styleDetails.extraDesigns.length > 0)
            ) && (
              <div className="text-[9.5px] sm:text-[10px] font-bold text-slate-900 py-0.5 border-t border-slate-200 mt-0.2 leading-snug">
                <span className="text-amber-900 font-black mr-1">স্টাইল:</span>
                <span>
                  {[
                    styleDetails.fitStyle,
                    styleDetails.collarStyle,
                    styleDetails.pocketStyle,
                    styleDetails.sleeveStyle,
                    styleDetails.cuffStyle,
                    styleDetails.zipperStyle,
                    styleDetails.buttonStyle,
                    styleDetails.backPocket
                      ? `পিছনে পকেট (${Math.min(2, Math.max(1, Number(styleDetails.backPocketCount) || 1)) === 2 ? '২' : '১'}টি)`
                      : '',
                    ...(styleDetails.stickerDesigns || []),
                    ...(styleDetails.extraDesigns || [])
                  ].filter(Boolean).join(' -- ')}
                </span>
              </div>
            )}

            {/* 3. কাপড়ের বিবরণ (নমুনা পিন ঘর ছাড়া) */}
            {clothDetails && (
              <div className="text-[9px] sm:text-[9.5px] py-0.2 text-slate-900 font-bold leading-tight">
                <span className="text-slate-600 font-medium">কাপড়:</span> {clothDetails} {sampleTagNo ? `[ট্যাগ: ${sampleTagNo}]` : ''}
              </div>
            )}

            {/* 4. বিশেষ নোট (যদি থাকে) */}
            {styleDetails?.specialNotes && (
              <div className="text-[9.5px] sm:text-[10px] text-amber-950 font-medium bg-amber-50 p-1 rounded border border-amber-300 print:border-black">
                <strong className="text-red-700 font-bold">নোট:</strong> {styleDetails.specialNotes}
              </div>
            )}
          </div>

          {/* RIGHT PANEL FOR KARIGOR COPY: Order Number & QR Code (ডিজাইনের বিবরণ ও মাপের বিবরণ) */}
          {isKarigorCopy && (
            <div className="w-[78px] sm:w-[82px] shrink-0 flex flex-col items-stretch justify-between gap-1">
              <div className="border-2 border-slate-900 rounded-md px-1 py-1 bg-slate-50 text-center print:border-black print:bg-white">
                <span className="block text-[9.5px] font-bold text-slate-800 leading-none">
                  অর্ডার নং
                </span>
                <span className="block font-mono font-black text-[20px] sm:text-[22px] text-slate-950 leading-none tracking-wide mt-0.5">
                  {orderNumber}
                </span>
              </div>

              <div
                className="flex-1 border border-slate-600 rounded-md bg-white p-1 flex flex-col items-center justify-center print:border-black"
                title="ডিজাইনের বিবরণ ও মাপের বিবরণ QR কোড"
              >
                {karigorQrData ? (
                  <svg
                    viewBox={`-2 -2 ${karigorQrData.size + 4} ${karigorQrData.size + 4}`}
                    className="w-[68px] h-[68px] sm:w-[72px] sm:h-[72px] block"
                    shapeRendering="crispEdges"
                    aria-label={`Order ${orderNumber} Karigor Design & Measurement QR Code`}
                  >
                    <rect
                      x={-2}
                      y={-2}
                      width={karigorQrData.size + 4}
                      height={karigorQrData.size + 4}
                      fill="#ffffff"
                    />
                    <path d={karigorQrData.path} fill="#0f172a" />
                  </svg>
                ) : (
                  <span className="text-[9px] font-bold text-slate-500">QR</span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
