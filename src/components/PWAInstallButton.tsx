import React, { useState } from 'react';
import { 
  Download, 
  CheckCircle2, 
  Smartphone, 
  Laptop, 
  Apple, 
  X, 
  WifiOff, 
  Zap, 
  ShieldCheck,
  ExternalLink,
  Copy,
  Check,
  Info
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  className?: string;
  variant?: 'compact' | 'nav' | 'header';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ className = '', variant = 'nav' }) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, isMobile, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [activeGuideTab, setActiveGuideTab] = useState<'android' | 'ios' | 'pc'>('pc');
  const [copied, setCopied] = useState(false);

  const standaloneUrl = 'https://ais-pre-esk2unnkhtcqarwbgxh6gn-431953283607.asia-southeast1.run.app';
  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;

  // Set default tab based on detected platform
  const openGuide = () => {
    if (isIOS) setActiveGuideTab('ios');
    else if (isAndroid || isMobile) setActiveGuideTab('android');
    else setActiveGuideTab('pc');
    setShowGuide(true);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(standaloneUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  if (isInstalled) {
    return (
      <div 
        id="pwa-installed-badge" 
        onClick={openGuide}
        title="আই.ভি টেইলার্স অ্যাপ মোডে চলছে • অফলাইনে সক্রিয়"
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-500/25 border border-emerald-400/50 text-emerald-200 text-xs font-bold shadow-2xs cursor-pointer hover:bg-emerald-500/35 transition whitespace-nowrap ${className}`}
      >
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
        <span className="hidden sm:inline">অ্যাপ সক্রিয় (অফলাইন)</span>
        <span className="sm:hidden">অ্যাপ সক্রিয়</span>
      </div>
    );
  }

  return (
    <>
      <button
        onClick={() => {
          if (isInstallable) {
            install();
          } else {
            openGuide();
          }
        }}
        title="মোবাইল বা কম্পিউটারে অ্যাপ হিসেবে ইনস্টল করুন"
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs sm:text-sm shadow-md shadow-emerald-700/25 ring-2 ring-emerald-400/60 transition-all active:scale-95 cursor-pointer whitespace-nowrap ${className}`}
      >
        <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 animate-bounce" />
        <span>{isMobile ? '📲 অ্যাপ ইনস্টল' : '📲 অ্যাপ ইনস্টল করুন'}</span>
      </button>

      {showGuide && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div className="w-full max-w-lg rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-2xl text-slate-900 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                  <Smartphone className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 font-['Hind_Siliguri',sans-serif]">
                    অ্যাপ হিসেবে ইনস্টল ও ব্যবহারের নিয়ম
                  </h3>
                  <p className="text-xs text-slate-500">
                    ইন্টারনেট ছাড়াই মোবাইল ও কম্পিউটারে আসল সফটওয়্যারের মতো চালান
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition cursor-pointer"
                title="বন্ধ করুন"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* IFRAME / BUILDER NOTICE - The exact reason user couldn't see install icon */}
            <div className="mt-3.5 p-3.5 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-300 text-amber-950 text-xs space-y-2">
              <div className="flex items-center gap-2 font-black text-amber-900 text-sm">
                <Info className="w-4 h-4 text-amber-700 shrink-0" />
                <span>ব্রাউজারের ৩-ডট মেনুতে ইনস্টল বাটন দেখতে পাচ্ছেন না?</span>
              </div>
              <p className="leading-relaxed text-slate-700">
                আপনি বর্তমানে Google AI Studio প্রিভিউ উইন্ডোর ভেতরে আছেন। ক্রোম ব্রাউজার সরাসরি প্রিভিউ ফ্রেমের ভেতরে ইনস্টল বাটন দেয় না। <strong>নিচের লিংকে ক্লিক করে নতুন ফুল ট্যাবে ওপেন করলেই ইনস্টল অপশন পাবেন:</strong>
              </p>
              
              <div className="flex flex-col sm:flex-row items-stretch gap-2 pt-1">
                <a
                  href={standaloneUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>আলাদা ট্যাবে ফুল অ্যাপ ওপেন করুন</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="py-2 px-3 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700 font-bold">কপি হয়েছে!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-slate-600" />
                      <span>অ্যাপ লিংক কপি</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Platform Selector Tabs */}
            <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl my-3 text-xs font-bold">
              <button
                type="button"
                onClick={() => setActiveGuideTab('pc')}
                className={`flex-1 py-2 px-2 rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  activeGuideTab === 'pc'
                    ? 'bg-white text-blue-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Laptop className="w-4 h-4 text-blue-600" />
                <span>উইন্ডোজ পিসি (PC)</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveGuideTab('android')}
                className={`flex-1 py-2 px-2 rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  activeGuideTab === 'android'
                    ? 'bg-white text-emerald-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Smartphone className="w-4 h-4 text-emerald-600" />
                <span>অ্যান্ড্রয়েড ফোন</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveGuideTab('ios')}
                className={`flex-1 py-2 px-2 rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  activeGuideTab === 'ios'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Apple className="w-4 h-4 text-slate-800" />
                <span>আইফোন (iOS)</span>
              </button>
            </div>

            {/* Tab 1: Windows / Desktop Guide */}
            {activeGuideTab === 'pc' && (
              <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 text-slate-900 font-medium flex items-center gap-2">
                  <Laptop className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>Windows 10/11 কম্পিউটার বা ল্যাপটপে ইনস্টল করার ধাপসমূহ:</span>
                </div>

                <div className="space-y-2.5 pl-1">
                  <div className="flex items-start gap-2.5">
                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-xs font-bold shrink-0 mt-0.5">১</span>
                    <span>উপরে দেওয়া <strong>"আলাদা ট্যাবে ফুল অ্যাপ ওপেন করুন"</strong> বাটনে ক্লিক করে ফুল সাইটে যান।</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-xs font-bold shrink-0 mt-0.5">২</span>
                    <span>Chrome বা Edge ব্রাউজারের অ্যাড্রেস বারের ডানপাশে থাকা <strong>ইনস্টল আইকন (Install / ⊕)</strong>-এ ক্লিক করুন।</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-xs font-bold shrink-0 mt-0.5">৩</span>
                    <span>অথবা ব্রাউজারের ৩-ডট মেনু (⋮) ➔ <strong>"Cast, save, and share"</strong> ➔ <strong>"Install IV Tailors" (বা "Install this site as an app")</strong> নির্বাচন করুন।</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-xs font-bold shrink-0 mt-0.5">৪</span>
                    <span>ইনস্টল সম্পন্ন হলে এটি সরাসরি আপনার Windows ডেস্কটপ ও Start Menu-তে শর্টকাট সফটওয়্যার হিসেবে চলে আসবে!</span>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 2: Android Guide */}
            {activeGuideTab === 'android' && (
              <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
                <div className="bg-emerald-50 p-3 rounded-2xl border border-emerald-200 text-emerald-950 font-medium flex items-center gap-2">
                  <Zap className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Google Chrome ব্রাউজারে এটি সরাসরি অফিসিয়াল অ্যান্ড্রয়েড অ্যাপের মতো কাজ করবে:</span>
                </div>

                <div className="space-y-2.5 pl-1">
                  <div className="flex items-start gap-2.5">
                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold shrink-0 mt-0.5">১</span>
                    <span>মোবাইলের Chrome ব্রাউজারে অ্যাপটির লিংক ওপেন করুন।</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold shrink-0 mt-0.5">২</span>
                    <span>Chrome ব্রাউজারের উপরে ডানদিকের <strong>তিনটি ডট মেনু (⋮)</strong>-তে ট্যাপ করুন।</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold shrink-0 mt-0.5">৩</span>
                    <span>মেনু তালিকা থেকে <strong>"Install app"</strong> বা <strong>"Add to Home screen" (হোম স্ক্রিনে যোগ করুন)</strong> অপশন সিলেক্ট করুন।</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold shrink-0 mt-0.5">৪</span>
                    <span>কয়েক সেকেন্ডে আপনার ফোনের হোম স্ক্রিনে আই.ভি টেইলার্স অ্যাপ চলে আসবে!</span>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 3: iPhone / Safari Guide */}
            {activeGuideTab === 'ios' && (
              <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
                <div className="bg-blue-50 p-3 rounded-2xl border border-blue-200 text-blue-950 font-medium flex items-center gap-2">
                  <Apple className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>আইফোন বা আইপ্যাডে Safari ব্রাউজার ব্যবহার করে ইনস্টল করুন:</span>
                </div>

                <div className="space-y-2.5 pl-1">
                  <div className="flex items-start gap-2.5">
                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-xs font-bold shrink-0 mt-0.5">১</span>
                    <span>Safari ব্রাউজারে সরাসরি অ্যাপ লিংকটি ওপেন করুন।</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-xs font-bold shrink-0 mt-0.5">২</span>
                    <span>ব্রাউজারের নিচের বারে থাকা <strong>Share (শেয়ার / তীরচিহ্নযুক্ত বক্স)</strong> আইকনে চাপুন।</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-xs font-bold shrink-0 mt-0.5">৩</span>
                    <span>স্ক্রল করে <strong>"Add to Home Screen" (হোম স্ক্রিনে যোগ করুন)</strong> অপশন চাপুন।</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-xs font-bold shrink-0 mt-0.5">৪</span>
                    <span>উপরে ডানপাশে <strong>"Add"</strong> বাটনে চাপলেই আপনার আইফোনের মূল স্ক্রিনে অ্যাপ তৈরি হয়ে যাবে!</span>
                  </div>
                </div>
              </div>
            )}

            {/* Why Install Highlights */}
            <div className="mt-3.5 pt-3 border-t border-slate-200 grid grid-cols-2 gap-2 text-[11px] text-slate-600">
              <div className="flex items-center gap-1.5">
                <WifiOff className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>ইন্টারনেট ছাড়াও ১০০% অফলাইনে সচল</span>
              </div>
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>কাস্টমার ও মেমোর ডাটা সম্পূর্ণ সুরক্ষিত</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-4 flex items-center gap-2">
              {isInstallable && (
                <button
                  type="button"
                  onClick={() => {
                    install();
                    setShowGuide(false);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm transition cursor-pointer shadow-xs flex items-center justify-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  <span>এখনই ইনস্টল করুন</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm transition cursor-pointer"
              >
                ঠিক আছে, বুঝেছি
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
