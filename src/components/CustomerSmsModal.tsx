import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { formatDisplayDate } from '../utils/dateFormatter';
import { Order, Customer } from '../types';
import {
  MessageSquare,
  Phone,
  Check,
  Copy,
  X,
  AlertCircle,
  ExternalLink,
  Smartphone,
  MessageCircle,
  Globe,
} from 'lucide-react';
import {
  SmsTemplateType,
  SmsFormatMode,
  generateShortSmsMessage,
  generateCustomerMessage,
  formatPhoneForWhatsApp,
  formatPhoneForSms,
  buildSmsUri,
  buildWhatsAppUri,
  copyTextSafely,
  isMobileDevice,
  isIosDevice,
  isRunningInIframe,
} from '../utils/smsHelper';

const SMS_BANGLADESH_CAMPAIGN_URL = 'https://panel2.smsbangladesh.com/user/campaign';

function getSmsCountInfo(text: string): { chars: number; parts: number; isUnicode: boolean } {
  const chars = text.length;
  if (chars === 0) return { chars: 0, parts: 0, isUnicode: false };
  const isUnicode = /[^\u0000-\u007F]/.test(text);
  const parts = isUnicode
    ? chars <= 70
      ? 1
      : Math.ceil(chars / 67)
    : chars <= 160
    ? 1
    : Math.ceil(chars / 153);
  return { chars, parts, isUnicode };
}

interface CustomerSmsModalProps {
  order: Order;
  customer?: Customer;
  defaultTemplate?: SmsTemplateType;
  initialTemplate?: SmsTemplateType;
  onClose: () => void;
  onSent?: (channel: 'whatsapp' | 'sms') => void;
}

export const CustomerSmsModal: React.FC<CustomerSmsModalProps> = ({
  order,
  customer,
  defaultTemplate,
  initialTemplate = 'ready',
  onClose,
  onSent,
}) => {
  const [formatMode, setFormatMode] = useState<SmsFormatMode>('short_sms');
  const [templateType, setTemplateType] = useState<SmsTemplateType>(defaultTemplate || initialTemplate);
  const [recipientPhone, setRecipientPhone] = useState<string>(order.customerPhone || customer?.phone || '');
  const [use88Prefix, setUse88Prefix] = useState<boolean>(false);
  const [messageText, setMessageText] = useState<string>('');
  const [phoneCopied, setPhoneCopied] = useState<boolean>(false);
  const [msgCopied, setMsgCopied] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastSentChannel, setLastSentChannel] = useState<'whatsapp' | 'sms' | 'smsbangladesh' | null>(null);

  useEffect(() => {
    setRecipientPhone(order.customerPhone || customer?.phone || '');
  }, [order.customerPhone, customer?.phone]);

  // Sync template text whenever templateType or formatMode changes or on mount
  useEffect(() => {
    setMessageText(
      formatMode === 'short_sms'
        ? generateShortSmsMessage(templateType, order)
        : generateCustomerMessage(templateType, order)
    );
    setMsgCopied(false);
  }, [templateType, formatMode, order]);

  const cleanWaNumber = formatPhoneForWhatsApp(recipientPhone);
  const cleanSmsNumber = formatPhoneForSms(recipientPhone);
  const campaignNumber = use88Prefix
    ? cleanWaNumber || cleanSmsNumber
    : cleanSmsNumber || recipientPhone.trim();

  const smsUri = buildSmsUri(recipientPhone, messageText);
  const waUri = buildWhatsAppUri(recipientPhone, messageText);
  const mobile = isMobileDevice();
  const inIframe = isRunningInIframe();
  const smsTarget = inIframe ? (isIosDevice() ? '_top' : '_blank') : undefined;
  const smsStats = getSmsCountInfo(messageText);

  const handleCopyPhone = async () => {
    if (!campaignNumber) {
      setErrorMsg('কপি করার জন্য সঠিক মোবাইল নম্বর দিন।');
      return;
    }
    setErrorMsg(null);
    const ok = await copyTextSafely(campaignNumber);
    if (ok) {
      setPhoneCopied(true);
      setTimeout(() => setPhoneCopied(false), 4000);
    } else {
      setErrorMsg('নম্বর কপি করা যায়নি, ইনপুট বক্স থেকে ম্যানুয়ালি কপি করুন।');
    }
  };

  const handleCopyText = async () => {
    if (!messageText.trim()) {
      setErrorMsg('কপি করার জন্য কোনো বার্তা নেই।');
      return;
    }
    setErrorMsg(null);
    const ok = await copyTextSafely(messageText);
    if (ok) {
      setMsgCopied(true);
      setTimeout(() => setMsgCopied(false), 4000);
    } else {
      setErrorMsg('ব্রাউজার থেকে সরাসরি কপি করা যায়নি, টেক্সট বক্স থেকে ম্যানুয়ালি কপি করুন।');
    }
  };

  const handleOpenSmsBangladesh = () => {
    setErrorMsg(null);
    if (!msgCopied && messageText.trim()) {
      void copyTextSafely(messageText).then((ok) => {
        if (ok) setMsgCopied(true);
      });
    }
    setLastSentChannel('smsbangladesh');
    if (onSent) onSent('sms');
  };

  const handleWhatsAppClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    setErrorMsg(null);
    if (!cleanWaNumber || !waUri) {
      e.preventDefault();
      setErrorMsg('সঠিক মোবাইল নম্বর পাওয়া যায়নি! পাশের মোবাইল নম্বরের ঘরে সঠিক ১১ ডিজিটের নম্বর দিন।');
      return;
    }
    if (!messageText.trim()) {
      e.preventDefault();
      setErrorMsg('পাঠানোর আগে অনুগ্রহ করে বার্তা লিখুন।');
      return;
    }
    setLastSentChannel('whatsapp');
    if (onSent) onSent('whatsapp');
  };

  const handleGeneralSmsClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    setErrorMsg(null);
    if (!cleanSmsNumber || cleanSmsNumber.length < 6 || !smsUri) {
      e.preventDefault();
      setErrorMsg('সঠিক মোবাইল নম্বর পাওয়া যায়নি! পাশের মোবাইল নম্বরের ঘরে সঠিক নম্বর দিন।');
      return;
    }
    if (!messageText.trim()) {
      e.preventDefault();
      setErrorMsg('পাঠানোর আগে অনুগ্রহ করে বার্তা লিখুন।');
      return;
    }

    void copyTextSafely(messageText).then((ok) => {
      if (ok) setMsgCopied(true);
    });
    setLastSentChannel('sms');
    if (onSent) onSent('sms');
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-2xl text-slate-900 flex flex-col max-h-[94vh]"
      >
        {/* Top Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-gradient-to-r from-blue-50/80 via-emerald-50/70 to-blue-50/80 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-600 text-white shadow-xs">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base sm:text-lg text-slate-900 flex items-center gap-2">
                <span>কাস্টমারকে SMS / WhatsApp বার্তা</span>
              </h3>
              <p className="text-xs text-slate-600">
                SMS Bangladesh প্যানেল, WhatsApp অথবা মোবাইলের সাধারণ SMS দিয়ে সহজভাবে পাঠান
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          {/* Compact Customer & Order Summary Strip */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono font-black text-sm text-blue-700 bg-blue-100 px-2 py-0.5 rounded border border-blue-200">
                অর্ডার নং #{order.tokenNo}
              </span>
              <span className="font-bold text-slate-900 text-sm">{order.customerName}</span>
              <span className="text-slate-400">•</span>
              <span className="text-slate-600">
                ডেলিভারি: <strong className="text-slate-800">{formatDisplayDate(order.deliveryDate)}</strong>
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-slate-500">বকেয়া:</span>
              <strong className={`text-sm font-black ${order.dueAmount > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                ৳{order.dueAmount}
              </strong>
            </div>
          </div>

          {/* Message Format Switcher: Short 1-SMS vs Detailed WhatsApp */}
          <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setFormatMode('short_sms')}
              className={`py-2 px-3 rounded-lg text-xs font-black transition cursor-pointer flex items-center justify-center gap-1.5 ${
                formatMode === 'short_sms'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-white/70'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              <span>ছোট সাধারণ SMS (১টি SMS)</span>
            </button>

            <button
              type="button"
              onClick={() => setFormatMode('detailed_whatsapp')}
              className={`py-2 px-3 rounded-lg text-xs font-black transition cursor-pointer flex items-center justify-center gap-1.5 ${
                formatMode === 'detailed_whatsapp'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-white/70'
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
              <span>বিস্তারিত বার্তা (WhatsApp)</span>
            </button>
          </div>

          {/* Template Choice Tabs */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              মেসেজের ধরন ({formatMode === 'short_sms' ? 'ছোট ১-SMS টেমপ্লেট' : 'বিস্তারিত টেমপ্লেট'}):
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => setTemplateType('ready')}
                className={`px-2.5 py-2 rounded-xl text-center font-bold transition cursor-pointer border ${
                  templateType === 'ready'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                ✓ পোশাক রেডি
              </button>

              <button
                type="button"
                onClick={() => setTemplateType('delivered')}
                className={`px-2.5 py-2 rounded-xl text-center font-bold transition cursor-pointer border ${
                  templateType === 'delivered'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                📦 ডেলিভারি
              </button>

              <button
                type="button"
                onClick={() => setTemplateType('confirmed')}
                className={`px-2.5 py-2 rounded-xl text-center font-bold transition cursor-pointer border ${
                  templateType === 'confirmed'
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                📝 কনফার্ম
              </button>

              <button
                type="button"
                onClick={() => setTemplateType('due_reminder')}
                className={`px-2.5 py-2 rounded-xl text-center font-bold transition cursor-pointer border ${
                  templateType === 'due_reminder'
                    ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                💰 বকেয়া
              </button>

              <button
                type="button"
                onClick={() => setTemplateType('custom')}
                className={`px-2.5 py-2 rounded-xl text-center font-bold transition cursor-pointer border col-span-2 sm:col-span-1 ${
                  templateType === 'custom'
                    ? 'bg-slate-800 text-white border-slate-800 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                ✍️ কাস্টম
              </button>
            </div>
          </div>

          {/* Side-by-Side Layout: Left = Message Text | Right = Customer Phone Number */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch">
            {/* Left: Message Text */}
            <div className="md:col-span-7 flex flex-col bg-slate-50/70 border border-slate-200 rounded-xl p-3">
              <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
                <label className="font-bold text-slate-800">মেসেজের টেক্সট:</label>
                <span
                  className={`text-[10.5px] font-bold px-2 py-0.5 rounded border ${
                    smsStats.parts <= 1
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : 'bg-amber-50 text-amber-800 border-amber-300'
                  }`}
                >
                  {smsStats.parts <= 1
                    ? `✓ ${smsStats.chars}/${smsStats.isUnicode ? 70 : 160} অক্ষর • ১ টি SMS`
                    : `⚠️ ${smsStats.chars} অক্ষর • ${smsStats.parts} টি SMS`}
                </span>
              </div>
              <textarea
                rows={5}
                value={messageText}
                onChange={(e) => {
                  setMessageText(e.target.value);
                  setErrorMsg(null);
                  setMsgCopied(false);
                }}
                className="w-full flex-1 p-2.5 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:border-blue-600 focus:outline-none transition leading-relaxed resize-none"
                placeholder="এখানে আপনার বার্তা লিখুন..."
              />
              <button
                type="button"
                onClick={handleCopyText}
                className={`mt-2 w-full py-2 px-3 rounded-lg font-bold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer border ${
                  msgCopied
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300'
                }`}
              >
                {msgCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5 text-slate-600" />}
                <span>{msgCopied ? 'মেসেজ কপি হয়েছে ✓' : 'মেসেজ কপি করুন'}</span>
              </button>
            </div>

            {/* Right: Recipient Number Side-by-Side */}
            <div className="md:col-span-5 flex flex-col justify-between bg-blue-50/60 border border-blue-200 rounded-xl p-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-1">
                  <label className="text-xs font-bold text-slate-800">কাস্টমারের নম্বর:</label>
                  <button
                    type="button"
                    onClick={() => {
                      setUse88Prefix((prev) => !prev);
                      setPhoneCopied(false);
                    }}
                    className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-white border border-blue-300 text-blue-800 hover:bg-blue-100 cursor-pointer transition"
                    title="নম্বরের আগে 88 যোগ বা বাদ দিন"
                  >
                    {use88Prefix ? 'ফরম্যাট: 88017...' : 'ফরম্যাট: 017...'}
                  </button>
                </div>

                <div className="flex items-center gap-1.5 bg-white border-2 border-blue-300 rounded-xl px-2.5 py-2 focus-within:border-blue-600">
                  <Phone className="w-4 h-4 text-blue-600 shrink-0" />
                  <input
                    type="tel"
                    value={recipientPhone}
                    onChange={(e) => {
                      setRecipientPhone(e.target.value);
                      setErrorMsg(null);
                      setPhoneCopied(false);
                    }}
                    placeholder="017XXXXXXXX"
                    className="w-full bg-transparent font-mono font-black text-slate-950 text-sm sm:text-base focus:outline-none"
                  />
                </div>

                <div className="bg-white/80 border border-blue-200/80 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-700 flex items-center justify-between">
                  <span>কপি হবে:</span>
                  <strong className="font-mono text-slate-950 text-xs">
                    {campaignNumber || 'নম্বর নেই'}
                  </strong>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCopyPhone}
                className={`mt-2.5 w-full py-2.5 px-3 rounded-lg font-bold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer border ${
                  phoneCopied
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-blue-600 hover:bg-blue-700 text-white border-blue-600 shadow-xs'
                }`}
              >
                {phoneCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{phoneCopied ? 'নম্বর কপি হয়েছে ✓' : 'নম্বর কপি করুন'}</span>
              </button>
            </div>
          </div>

          {/* Dedicated SMS Bangladesh Campaign Panel Box */}
          <div className="bg-gradient-to-r from-indigo-50 via-blue-50 to-indigo-50 border-2 border-indigo-200 rounded-xl p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-indigo-600 text-white">
                  <Globe className="w-4 h-4" />
                </span>
                <div>
                  <h4 className="text-xs sm:text-sm font-black text-indigo-950">
                    SMS Bangladesh প্যানেল দিয়ে পাঠান (সহজ ৩ ধাপ)
                  </h4>
                  <p className="text-[10.5px] text-indigo-800">
                    উপরের বাটন থেকে নম্বর ও মেসেজ কপি করে নিচের বাটনে চাপলেই আপনার Campaign পেজ খুলবে
                  </p>
                </div>
              </div>
            </div>

            <a
              href={SMS_BANGLADESH_CAMPAIGN_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleOpenSmsBangladesh}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white font-black text-xs sm:text-sm shadow-sm transition flex items-center justify-center gap-2 cursor-pointer no-underline"
            >
              <Globe className="w-4 h-4 text-indigo-100 shrink-0" />
              <span>SMS Bangladesh Campaign পেজ খুলুন (মেসেজ অটো-কপি)</span>
              <ExternalLink className="w-4 h-4 text-indigo-200 shrink-0" />
            </a>
          </div>

          {/* Validation Error */}
          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Channel Feedback */}
          {lastSentChannel && (
            <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs font-semibold flex items-start gap-2">
              <Check className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <span>
                {lastSentChannel === 'smsbangladesh'
                  ? 'নতুন ট্যাবে SMS Bangladesh Campaign পেজ খোলা হয়েছে! এবার পেজের নম্বরের ঘরে নম্বর ও মেসেজের ঘরে মেসেজটি Paste করে Send দিন।'
                  : lastSentChannel === 'whatsapp'
                  ? 'হোয়াটসঅ্যাপ মেসেজ উইন্ডো খোলা হয়েছে!'
                  : mobile
                  ? `মোবাইলের সাধারণ SMS অ্যাপ খোলা হয়েছে (${cleanSmsNumber})—সেখান থেকে Send চাপুন।`
                  : `কম্পিউটার থেকে সাধারণ সিম SMS পাঠাতে SMS Bangladesh প্যানেল অথবা Google Messages Web ব্যবহার করুন।`}
              </span>
            </div>
          )}

          {/* Other Quick Sending Channels */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
            <a
              href={waUri || '#'}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleWhatsAppClick}
              className="py-2.5 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-bold text-xs sm:text-sm shadow-xs transition flex items-center justify-center gap-2 cursor-pointer no-underline"
            >
              <MessageCircle className="w-4 h-4 text-emerald-100 shrink-0" />
              <span>হোয়াটসঅ্যাপে পাঠান</span>
              <ExternalLink className="w-3.5 h-3.5 text-emerald-200 shrink-0" />
            </a>

            <a
              href={smsUri || '#'}
              target={smsTarget}
              rel={smsTarget === '_blank' ? 'noopener noreferrer' : undefined}
              onClick={handleGeneralSmsClick}
              className="py-2.5 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-900 active:scale-[0.99] text-white font-bold text-xs sm:text-sm shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer no-underline"
            >
              <Smartphone className="w-4 h-4 shrink-0" />
              <span>মোবাইল সিম SMS অ্যাপ</span>
            </a>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-3 border-t border-slate-100 bg-slate-50 flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold border border-slate-200 cursor-pointer shadow-2xs"
          >
            বন্ধ করুন
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};


