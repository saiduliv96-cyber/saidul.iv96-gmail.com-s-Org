import React from 'react';
import { motion } from 'motion/react';
import { Order } from '../types';
import { AlertTriangle, Trash2, X, Phone, Calendar, Clock, DollarSign, Scissors } from 'lucide-react';
import { formatDisplayDate } from '../utils/dateFormatter';

interface DeleteOrderConfirmationModalProps {
  order: Order;
  onClose: () => void;
  onConfirmDelete: (orderId: string) => void;
}

export const DeleteOrderConfirmationModal: React.FC<DeleteOrderConfirmationModalProps> = ({
  order,
  onClose,
  onConfirmDelete,
}) => {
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
        className="w-full max-w-md rounded-3xl bg-white border border-rose-200 shadow-2xl text-slate-900 overflow-hidden"
      >
        {/* Header with Warning */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-rose-100 bg-gradient-to-r from-rose-50 via-red-50 to-rose-50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-rose-600 text-white shadow-md shadow-rose-600/30 shrink-0">
              <AlertTriangle className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <span className="text-[11px] font-bold text-rose-700 uppercase tracking-wider block">
                সতর্কতা বার্তা (Warning)
              </span>
              <h2 className="text-base sm:text-lg font-black text-slate-900">
                অর্ডার মুছে ফেলার নিশ্চিতকরণ
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-rose-100 text-slate-400 hover:text-slate-700 transition cursor-pointer"
            title="বন্ধ করুন"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 space-y-4">
          <p className="text-sm text-slate-700 leading-relaxed">
            আপনি কি নিশ্চিতভাবে এই অর্ডারটি তালিকা থেকে মুছে ফেলতে চান?
          </p>

          {/* Order Details Card */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-black font-mono text-sm border border-slate-900 shadow-2xs">
                  #{order.tokenNo}
                </span>
                <div>
                  <h3 className="font-bold text-sm sm:text-base text-slate-900">{order.customerName}</h3>
                  <div className="flex items-center gap-1 text-xs font-mono text-blue-700">
                    <Phone className="w-3 h-3 text-blue-600" />
                    <span>{order.customerPhone}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Dresses */}
            <div className="border-t border-slate-200/80 pt-2 flex flex-wrap gap-1.5">
              {order.items.map((it) => (
                <span
                  key={it.id}
                  className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-xs font-medium text-slate-800"
                >
                  {it.title} ({it.quantity} পিস)
                </span>
              ))}
            </div>

            {/* Financials & Dates */}
            <div className="grid grid-cols-2 gap-2 text-xs border-t border-slate-200/80 pt-2">
              <div>
                <span className="text-slate-500 block">মোট বিল:</span>
                <strong className="text-slate-900 font-mono">৳{order.totalAmount}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">বকেয়া:</span>
                <strong className={`font-mono ${order.dueAmount > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                  ৳{order.dueAmount}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">অর্ডার তারিখ:</span>
                <span className="font-semibold text-slate-700">{formatDisplayDate(order.orderDate)}</span>
              </div>
              <div>
                <span className="text-slate-500 block">ডেলিভারি তারিখ:</span>
                <span className="font-bold text-amber-800">{formatDisplayDate(order.deliveryDate)}</span>
              </div>
            </div>
          </div>

          <div className="text-xs text-rose-800 bg-rose-50 p-3 rounded-xl border border-rose-200 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>
              অর্ডার মুছে ফেললে অর্ডার তালিকা থেকে এই রেকর্ডটি বাদ যাবে। (যে সকল অর্ডার ইতিমধ্যে ডেলিভারি হয়ে গেছে তা মোছা যাবে না)।
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs sm:text-sm font-bold transition cursor-pointer shadow-2xs"
          >
            বাতিল করুন
          </button>

          <button
            type="button"
            onClick={() => onConfirmDelete(order.id)}
            id="btn-confirm-delete-order"
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white text-xs sm:text-sm font-bold shadow-md shadow-rose-600/25 transition transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>হ্যাঁ, অর্ডার মুছে ফেলুন</span>
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};
