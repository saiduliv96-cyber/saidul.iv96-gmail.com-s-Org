import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  X,
  FileSpreadsheet,
  ExternalLink,
  Save,
  RefreshCw,
  CheckCircle2,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  WifiOff,
} from 'lucide-react';
import {
  GoogleSheetConfig,
  SAMPLE_APPS_SCRIPT_CODE,
} from '../utils/googleSheetSync';

interface GoogleSheetSetupModalProps {
  config: GoogleSheetConfig;
  pendingCount: number;
  isOnline: boolean;
  onSaveConfig: (nextConfig: GoogleSheetConfig) => void;
  onSyncPendingNow: () => Promise<{ flushedCount: number; remainingCount: number }>;
  onClose: () => void;
}

export const GoogleSheetSetupModal: React.FC<GoogleSheetSetupModalProps> = ({
  config,
  pendingCount,
  isOnline,
  onSaveConfig,
  onSyncPendingNow,
  onClose,
}) => {
  const [webAppUrl, setWebAppUrl] = useState(config.webAppUrl || '');
  const [sheetUrl, setSheetUrl] = useState(config.sheetUrl || '');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [showScriptHelp, setShowScriptHelp] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);

  const trimmedSheetUrl = sheetUrl.trim();
  const trimmedWebAppUrl = webAppUrl.trim();
  const hasValidSheetUrl = /^https?:\/\//i.test(trimmedSheetUrl);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const saved = { webAppUrl: trimmedWebAppUrl, sheetUrl: trimmedSheetUrl };
    onSaveConfig(saved);

    if (saved.webAppUrl && pendingCount > 0 && isOnline) {
      setIsSyncing(true);
      const res = await onSyncPendingNow();
      setIsSyncing(false);
      if (res.flushedCount > 0 && res.remainingCount === 0) {
        setStatusMsg(`লিংক সেভ হয়েছে এবং ${res.flushedCount} টি পেন্ডিং ডাটা Google Sheet-এ সেভ হয়েছে!`);
      } else if (res.remainingCount > 0) {
        setStatusMsg('লিংক সেভ হয়েছে, তবে কিছু ডাটা সিঙ্ক বাকি রয়েছে।');
      } else {
        setStatusMsg('Google Sheet ও Apps Script লিংক সেভ হয়েছে!');
      }
    } else {
      setStatusMsg('Google Sheet ও Apps Script লিংক সফলভাবে সেভ হয়েছে!');
    }
  };

  const handleManualSync = async () => {
    if (!trimmedWebAppUrl) {
      setStatusMsg('অনুগ্রহ করে আগে Apps Script Web App URL দিন।');
      return;
    }
    onSaveConfig({ webAppUrl: trimmedWebAppUrl, sheetUrl: trimmedSheetUrl });
    setIsSyncing(true);
    const res = await onSyncPendingNow();
    setIsSyncing(false);
    if (res.flushedCount > 0) {
      setStatusMsg(`${res.flushedCount} টি ডাটা Google Sheet-এ পাঠানো হয়েছে!`);
    } else if (res.remainingCount === 0) {
      setStatusMsg('সব ডাটা ইতিমধ্যে Google Sheet-এ সেভ আছে।');
    } else {
      setStatusMsg('এই মুহূর্তে Sheet-এ পাঠানো যায়নি — পরে আবার চেষ্টা হবে।');
    }
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(SAMPLE_APPS_SCRIPT_CODE);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2500);
    } catch {
      // ignore clipboard error
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full max-w-xl rounded-3xl border border-slate-200 shadow-2xl overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900 px-5 py-4 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/20 border border-emerald-400/30">
              <FileSpreadsheet className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold leading-tight">
                Google Sheet অটো-সেভ ও ব্যাকআপ লিংক
              </h2>
              <p className="text-[11px] text-emerald-200/90">
                প্রতিটি নতুন অর্ডার, মেমো ও পেমেন্ট Local Storage এবং Google Sheet-এ একসাথে সেভ হবে
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {!isOnline && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
              <WifiOff className="w-4 h-4 shrink-0 text-amber-600" />
              <span>ইন্টারনেট নেই — অফলাইন - পরে সেভ হবে</span>
            </div>
          )}

          {pendingCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-amber-50/90 border border-amber-200 text-xs">
              <span className="font-bold text-amber-900">
                অপেক্ষমাণ (Pending) ডাটা: {pendingCount} টি (Local Storage-এ নিরাপদ আছে)
              </span>
              <button
                type="button"
                disabled={isSyncing || !isOnline}
                onClick={handleManualSync}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold transition cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'সিঙ্ক হচ্ছে...' : 'এখনই সেভ করুন'}</span>
              </button>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              ১. Apps Script Web App URL (ডাটা পাঠানোর জন্য)
            </label>
            <input
              type="url"
              value={webAppUrl}
              onChange={(e) => setWebAppUrl(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-mono text-slate-800 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              আপনার Google Sheet এর Extensions → Apps Script থেকে Deploy করা Web App লিংকটি এখানে বসান।
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              ২. Google Sheet লিংক ("Google Sheet এ ব্যাকআপ দেখুন" বাটনের জন্য)
            </label>
            <input
              type="url"
              value={sheetUrl}
              onChange={(e) => setSheetUrl(e.target.value)}
              placeholder="https://docs.google.com/spreadsheets/d/..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-mono text-slate-800 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
            />
          </div>

          {statusMsg && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{statusMsg}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>লিংক সেভ করুন</span>
            </button>

            {hasValidSheetUrl && (
              <a
                href={trimmedSheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold shadow-sm transition"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                <span>Google Sheet এ ব্যাকআপ দেখুন</span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-300" />
              </a>
            )}
          </div>

          {/* Collapsible Apps Script Reference */}
          <div className="border-t border-slate-200 pt-3">
            <button
              type="button"
              onClick={() => setShowScriptHelp((prev) => !prev)}
              className="w-full flex items-center justify-between text-xs font-bold text-slate-700 hover:text-emerald-700 transition cursor-pointer"
            >
              <span>Apps Script (doPost) কোড প্রয়োজন হলে এখান থেকে কপি করুন</span>
              {showScriptHelp ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {showScriptHelp && (
              <div className="mt-2.5 space-y-2">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleCopyScript}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold border border-slate-300 cursor-pointer"
                  >
                    {copiedScript ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>কপি হয়েছে</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>কোড কপি করুন</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="bg-slate-900 text-emerald-200 text-[10.5px] p-3 rounded-xl overflow-x-auto max-h-48 font-mono leading-relaxed">
                  {SAMPLE_APPS_SCRIPT_CODE}
                </pre>
              </div>
            )}
          </div>
        </form>
      </motion.div>
    </div>
  );
};
