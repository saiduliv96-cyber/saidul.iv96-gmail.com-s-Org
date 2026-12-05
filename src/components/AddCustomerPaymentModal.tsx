import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Customer, Order } from '../types';
import { X, Check, DollarSign, Wallet, AlertCircle } from 'lucide-react';
import { formatDisplayDate } from '../utils/dateFormatter';

interface AddCustomerPaymentModalProps {
  customer: Customer;
  orders: Order[];
  onClose: () => void;
  onUpdatePayment: (orderId: string, additionalAmount: number) => void;
}

export const AddCustomerPaymentModal: React.FC<AddCustomerPaymentModalProps> = ({
  customer,
  orders,
  onClose,
  onUpdatePayment,
}) => {
  const customerOrders = orders.filter((o) => o.customerId === customer.id);
  const dueOrders = customerOrders.filter((o) => o.dueAmount > 0);
  const totalCustomerDue = customerOrders.reduce((acc, o) => acc + (o.dueAmount || 0), 0);

  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    dueOrders[0]?.id || customerOrders[0]?.id || ''
  );

  const currentOrder = customerOrders.find((o) => o.id === selectedOrderId);
  const maxPayable = currentOrder ? currentOrder.dueAmount : totalCustomerDue;

  const [payAmount, setPayAmount] = useState<number>(maxPayable > 0 ? maxPayable : 0);
  const [paymentNote, setPaymentNote] = useState<string>('বকেয়া পরিশোধ');

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrderId) {
      alert('অনুগ্রহ করে একটি অর্ডার নির্বাচন করুন');
      return;
    }
    if (payAmount <= 0) {
      alert('অনুগ্রহ করে জমার টাকার পরিমাণ লিখুন');
      return;
    }
    if (currentOrder && payAmount > currentOrder.dueAmount) {
      alert(`এই অর্ডারের বকেয়া ৳${currentOrder.dueAmount} এর চেয়ে বেশি জমা দেওয়া যাবে না`);
      return;
    }

    onUpdatePayment(selectedOrderId, payAmount);
    onClose();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-6"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl text-slate-900 overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-gradient-to-r from-emerald-50 to-teal-50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-600 text-white shadow-xs">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                কাস্টমারের বকেয়া টাকা জমা
              </h2>
              <p className="text-xs text-slate-600">
                {customer.name} • {customer.phone}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleConfirm} className="p-5 space-y-4">
          {/* Due Summary Card */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-500 font-medium block">কাস্টমারের মোট বকেয়া</span>
              <span className="text-lg font-black text-rose-600">৳{totalCustomerDue}</span>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-500 font-medium block">বকেয়া অর্ডার সংখ্যা</span>
              <span className="text-sm font-bold text-slate-800">{dueOrders.length} টি</span>
            </div>
          </div>

          {dueOrders.length === 0 ? (
            <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 text-center text-xs text-emerald-800 font-semibold">
              ✓ এই কাস্টমারের কোনো বকেয়া নেই! সব পেমেন্ট পরিশোধিত।
            </div>
          ) : (
            <>
              {/* Select which order to apply payment */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  কোন অর্ডারের বকেয়া জমা দিতে চান?
                </label>
                <select
                  value={selectedOrderId}
                  onChange={(e) => {
                    const ordId = e.target.value;
                    setSelectedOrderId(ordId);
                    const sel = customerOrders.find((o) => o.id === ordId);
                    if (sel) {
                      setPayAmount(sel.dueAmount);
                    }
                  }}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-500 shadow-2xs"
                >
                  {dueOrders.map((ord) => (
                    <option key={ord.id} value={ord.id}>
                      অর্ডার #{ord.tokenNo} (বকেয়া: ৳{ord.dueAmount} • ডেলিভারি: {formatDisplayDate(ord.deliveryDate)})
                    </option>
                  ))}
                </select>
              </div>

              {/* Order Info snippet */}
              {currentOrder && (
                <div className="bg-emerald-50/50 p-3 rounded-xl border border-emerald-200 text-xs space-y-1">
                  <div className="flex justify-between font-bold text-slate-800">
                    <span>অর্ডার #{currentOrder.tokenNo}</span>
                    <span className="text-rose-600">বর্তমান বকেয়া: ৳{currentOrder.dueAmount}</span>
                  </div>
                  <div className="flex justify-between text-slate-600 text-[11px]">
                    <span>মোট বিল: ৳{currentOrder.totalAmount}</span>
                    <span>পূর্বের জমা: ৳{currentOrder.advancePaid}</span>
                  </div>
                </div>
              )}

              {/* Pay Amount input */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  এখন কত টাকা জমা দিচ্ছেন? (৳) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <DollarSign className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="number"
                    min="1"
                    max={currentOrder?.dueAmount || totalCustomerDue}
                    required
                    value={payAmount || ''}
                    onChange={(e) => setPayAmount(parseInt(e.target.value) || 0)}
                    className="w-full bg-white border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-base font-bold text-slate-900 focus:outline-none focus:border-emerald-500 shadow-2xs"
                  />
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => setPayAmount(currentOrder?.dueAmount || 0)}
                    className="px-2.5 py-1 text-[11px] rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-bold transition cursor-pointer"
                  >
                    সম্পূর্ণ বকেয়া (৳{currentOrder?.dueAmount || 0})
                  </button>
                  {currentOrder && currentOrder.dueAmount > 200 && (
                    <button
                      type="button"
                      onClick={() => setPayAmount(Math.round(currentOrder.dueAmount / 2))}
                      className="px-2.5 py-1 text-[11px] rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition cursor-pointer"
                    >
                      অর্ধেক (৳{Math.round(currentOrder.dueAmount / 2)})
                    </button>
                  )}
                </div>
              </div>

              {/* Payment Note */}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  নোট / মাধ্যম (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  placeholder="যেমন: ক্যাশ টাকা / বিকাশ"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-emerald-500 shadow-2xs"
                />
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
                >
                  বাতিল
                </button>

                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>টাকা জমা নিশ্চিত করুন</span>
                </button>
              </div>
            </>
          )}
        </form>
      </motion.div>
    </motion.div>
  );
};
