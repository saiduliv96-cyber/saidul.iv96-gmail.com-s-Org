import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Order, Customer } from '../types';
import { 
  X, 
  CheckCircle2, 
  Wallet, 
  PackageCheck, 
  ArrowRight, 
  Clock, 
  Phone, 
  Scissors,
  AlertCircle
} from 'lucide-react';

interface DeliveryDuePaymentModalProps {
  order: Order;
  customer?: Customer;
  onClose: () => void;
  onConfirmDeliveryWithPayment: (orderId: string, collectedAmount: number) => void;
}

export const DeliveryDuePaymentModal: React.FC<DeliveryDuePaymentModalProps> = ({
  order,
  customer,
  onClose,
  onConfirmDeliveryWithPayment,
}) => {
  const [customAmount, setCustomAmount] = useState<number>(order.dueAmount);
  const [isCustomMode, setIsCustomMode] = useState<boolean>(false);

  // Quick preset chips if due is large enough
  const presetChips = React.useMemo(() => {
    const due = order.dueAmount;
    const chips: number[] = [];
    if (due >= 500) chips.push(200, 500);
    if (due >= 1000) chips.push(1000);
    chips.push(due);
    return Array.from(new Set(chips)).filter((c) => c <= due && c > 0);
  }, [order.dueAmount]);

  const handleFullPayDelivery = () => {
    onConfirmDeliveryWithPayment(order.id, order.dueAmount);
  };

  const handleCustomPayDelivery = (e: React.FormEvent) => {
    e.preventDefault();
    const validAmount = Math.max(0, Math.min(order.dueAmount, Number(customAmount) || 0));
    onConfirmDeliveryWithPayment(order.id, validAmount);
  };

  const handleDeliverWithoutPayment = () => {
    onConfirmDeliveryWithPayment(order.id, 0);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-lg rounded-3xl bg-white border border-slate-200 shadow-2xl text-slate-900 overflow-hidden"
      >
        {/* Top Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-emerald-100 bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-md shadow-emerald-600/30">
              <PackageCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[11px] font-black font-mono border border-emerald-300">
                  অর্ডার নং #{order.tokenNo}
                </span>
                <span className="text-[11px] font-bold text-emerald-700 bg-white px-2 py-0.5 rounded-md border border-emerald-200">
                  কাজের অবস্থা: ডেলিভারি
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 mt-0.5">
                পোশাক ডেলিভারি ও বাকি টাকা জমা
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-200/80 text-slate-400 hover:text-slate-700 transition cursor-pointer"
            title="বন্ধ করুন"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Customer & Dress Summary */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div>
              <span className="text-slate-500 font-medium block">কাস্টমারের নাম:</span>
              <strong className="text-sm text-slate-900">{order.customerName}</strong>
              <div className="flex items-center gap-1.5 text-blue-700 font-mono font-semibold mt-0.5">
                <Phone className="w-3 h-3 text-blue-600" />
                <span>{order.customerPhone}</span>
              </div>
            </div>

            <div className="text-left sm:text-right border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-200">
              <span className="text-slate-500 font-medium block">পোশাকের সংখ্যা:</span>
              <strong className="text-sm text-slate-800">
                {order.items?.length || 1} টি পদ ({order.items?.reduce((s, i) => s + (i.quantity || 1), 0)} পিস)
              </strong>
              <p className="text-[11px] text-slate-500 truncate max-w-[200px]">
                {order.items?.map((i) => i.title).join(', ')}
              </p>
            </div>
          </div>

          {/* Financial Breakdown 3-Card Grid */}
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="p-3 rounded-2xl bg-slate-100/90 border border-slate-200">
              <span className="text-[11px] text-slate-500 block font-medium">মোট বিল</span>
              <span className="text-base sm:text-lg font-black text-slate-800 font-mono">
                ৳{order.totalAmount}
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-emerald-50/80 border border-emerald-200">
              <span className="text-[11px] text-emerald-700 block font-medium">পূর্বে জমা</span>
              <span className="text-base sm:text-lg font-black text-emerald-800 font-mono">
                ৳{order.advancePaid}
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-rose-50 border-2 border-rose-300 shadow-xs ring-2 ring-rose-100">
              <span className="text-[11px] text-rose-700 block font-bold">বাকি টাকা</span>
              <span className="text-lg sm:text-xl font-black text-rose-600 font-mono">
                ৳{order.dueAmount}
              </span>
            </div>
          </div>

          {/* Notice Alert */}
          <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              এই অর্ডারের এখনো <strong className="text-rose-700 font-black">৳{order.dueAmount} টাকা বাকি</strong> রয়েছে। ডেলিভারি দেওয়ার সময় টাকা জমা নিতে নিচের অপশন ব্যবহার করুন:
            </span>
          </div>

          {/* Action Choice 1: FULL PAYMENT (Most Common & Recommended) */}
          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={handleFullPayDelivery}
              id="btn-confirm-full-delivery"
              className="w-full flex items-center justify-between p-4 rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold shadow-lg shadow-emerald-600/25 transition-all transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer group"
            >
              <div className="flex items-center gap-3 text-left">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="text-sm sm:text-base font-black flex items-center gap-1.5">
                    <span>পুরো বাকি ৳{order.dueAmount} জমা নিন ও ডেলিভারি দিন</span>
                  </div>
                  <p className="text-[11px] text-emerald-100 font-normal">
                    বকেয়া শূন্য (০) হবে ও সম্পূর্ণ পেইড মেমো তৈরি হবে
                  </p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-emerald-200 group-hover:translate-x-1 transition-transform shrink-0" />
            </button>

            {/* Action Choice 2: Custom / Partial Payment Toggle */}
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-3 transition">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-slate-600" />
                  <span className="text-xs font-bold text-slate-800">
                    আংশিক বা নির্দিষ্ট টাকা জমা দিয়ে ডেলিভারি
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCustomMode(!isCustomMode)}
                  className="text-xs text-blue-700 hover:text-blue-900 font-bold underline cursor-pointer"
                >
                  {isCustomMode ? 'সংক্ষেপ করুন' : 'টাকার পরিমাণ লিখুন'}
                </button>
              </div>

              {isCustomMode && (
                <form onSubmit={handleCustomPayDelivery} className="space-y-3 pt-2 border-t border-slate-100">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      আজকে কাস্টমার কত টাকা দিচ্ছেন? (সর্বোচ্চ ৳{order.dueAmount})
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-bold text-slate-400">
                        ৳
                      </span>
                      <input
                        type="number"
                        min="1"
                        max={order.dueAmount}
                        value={customAmount || ''}
                        onChange={(e) => setCustomAmount(Number(e.target.value) || 0)}
                        placeholder="জমার পরিমাণ লিখুন..."
                        className="w-full pl-8 pr-4 py-2.5 rounded-xl border border-emerald-400 bg-emerald-50/30 text-base font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-2xs font-mono"
                      />
                    </div>
                  </div>

                  {/* Preset chips */}
                  {presetChips.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="text-[11px] text-slate-500 font-medium">দ্রুত বাছাই:</span>
                      {presetChips.map((amount) => (
                        <button
                          key={amount}
                          type="button"
                          onClick={() => setCustomAmount(amount)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold font-mono transition cursor-pointer border ${
                            customAmount === amount
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                          }`}
                        >
                          ৳{amount}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                    <span>জমা নেওয়ার পর অবশিষ্ট বকেয়া থাকবে: </span>
                    <strong className="text-rose-600 font-bold font-mono">
                      ৳{Math.max(0, order.dueAmount - (Number(customAmount) || 0))}
                    </strong>
                  </div>

                  <button
                    type="submit"
                    disabled={!customAmount || customAmount <= 0}
                    className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white font-bold text-xs shadow-sm transition cursor-pointer flex items-center justify-center gap-2"
                  >
                    <span>৳{customAmount || 0} টাকা জমা নিয়ে ডেলিভারি করুন</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>

            {/* Action Choice 3: Deliver without payment (Due stays) */}
            <div className="pt-1">
              <button
                type="button"
                onClick={handleDeliverWithoutPayment}
                className="w-full py-2.5 px-3 rounded-xl border border-slate-300 hover:border-amber-400 bg-slate-50 hover:bg-amber-50/50 text-slate-700 hover:text-amber-900 text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
              >
                <span>কোনো টাকা জমা ছাড়া বকেয়া রেখেই ডেলিভারি দিন (বাকি ৳{order.dueAmount} থাকবে)</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer / Cancel */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
          <p className="text-[11px] text-slate-500">
            ডেলিভারি সম্পন্ন হলে কাস্টমারকে ধন্যবাদ SMS পাঠানোর উইন্ডো আসবে
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 transition cursor-pointer"
          >
            বাতিল
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};
