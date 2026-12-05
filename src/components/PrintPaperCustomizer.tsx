import React from 'react';
import { PrintSettingsConfig } from '../types';
import { Printer } from 'lucide-react';

interface PrintPaperCustomizerProps {
  config: PrintSettingsConfig;
  onChange: (config: PrintSettingsConfig) => void;
}

export const PrintPaperCustomizer: React.FC<PrintPaperCustomizerProps> = () => {
  return (
    <div className="bg-slate-50 border-b border-slate-200 text-slate-800 print:hidden text-xs">
      <div className="px-3 py-2 sm:px-4 flex flex-wrap items-center justify-between gap-2.5">
        {/* Locked A5 0.25in Border Indicator */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-blue-600 text-white font-bold shadow-2xs">
            <Printer className="w-3.5 h-3.5" />
            <span>শুধুমাত্র A5 সাইজ (১৪৮ × ২১০ মিমি)</span>
          </div>
          <span className="px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-900 border border-emerald-300 font-bold">
            বর্ডার / মার্জিন: ০.২৫" (চারপাশে)
          </span>
        </div>
      </div>
    </div>
  );
};
