import React from 'react';
import { motion } from 'motion/react';
import { Customer, Order } from '../types';
import { 
  AlertTriangle, 
  Trash2, 
  X, 
  Phone, 
  MapPin, 
  Ruler, 
  Scissors,
  Receipt
} from 'lucide-react';

interface DeleteCustomerConfirmationModalProps {
  customer: Customer;
  orders: Order[];
  onClose: () => void;
  onConfirmDelete: (customerId: string) => void;
}

export const DeleteCustomerConfirmationModal: React.FC<DeleteCustomerConfirmationModalProps> = ({
  customer,
  orders,
  onClose,
  onConfirmDelete,
}) => {
  const customerOrders = orders.filter((o) => o.customerId === customer.id);
  const totalDue = customerOrders.reduce((sum, o) => sum + (o.dueAmount || 0), 0);
  const hasSavedMeas = Boolean(
    customer.savedMeasurements?.punjabi || 
    customer.savedMeasurements?.pajama || 
    customer.savedMeasurements?.shirt || 
    customer.savedMeasurements?.pant
  );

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
        {/* Header with Warning Accent */}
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
                কাস্টমার মুছে ফেলার নিশ্চিতকরণ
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

        {/* Modal Content */}
        <div className="p-5 sm:p-6 space-y-4">
          <p className="text-sm text-slate-700 leading-relaxed">
            আপনি কি নিশ্চিতভাবে এই কাস্টমারকে তালিকা থেকে মুছে ফেলতে চান?
          </p>

          {/* Customer Summary Card */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-slate-900">{customer.name}</h3>
                <div className="flex items-center gap-2 text-xs font-mono text-blue-700 mt-0.5">
                  <Phone className="w-3.5 h-3.5 text-blue-600" />
                  <span>{customer.phone}</span>
                </div>
              </div>

              <div className="text-right">
                <span className="px-2 py-0.5 rounded-full text-xs font-bold font-mono bg-blue-50 text-blue-800 border border-blue-200">
                  {customerOrders.length} টি অর্ডার
                </span>
              </div>
            </div>

            {customer.address && (
              <p className="text-xs text-slate-600 flex items-center gap-1.5 border-t border-slate-200/80 pt-2">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{customer.address}</span>
              </p>
            )}

            {hasSavedMeas && (
              <div className="flex items-center gap-1.5 text-xs text-amber-800 bg-amber-50 px-2.5 py-1.5 rounded-xl border border-amber-200">
                <Ruler className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>এই কাস্টমারের সংরক্ষিত মাপসমূহ ডিরেক্টরি থেকে স্থায়ীভাবে মুছে যাবে।</span>
              </div>
            )}
          </div>

          {/* Due Warning if exists */}
          {totalDue > 0 && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-900 text-xs font-medium space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-rose-700">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>বকেয়া সতর্কতা:</span>
              </div>
              <p>
                এই কাস্টমারের বর্তমানে <strong className="font-mono font-black text-rose-700 text-sm">৳{totalDue}</strong> টাকা বকেয়া রয়েছে। কাস্টমার মুছে ফেলার আগে বকেয়া আদায় নিশ্চিত করার পরামর্শ দেওয়া হচ্ছে।
              </p>
            </div>
          )}

          <div className="text-xs text-slate-500 bg-slate-100 p-3 rounded-xl border border-slate-200">
            ℹ️ কাস্টমার মুছে ফেললে কাস্টমার তালিকা থেকে তার প্রোফাইল ও মাপ বাদ যাবে, তবে পূর্বের সম্পন্ন বা চলমান অর্ডারের রেকর্ড অপরিবর্তিত থাকবে।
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
            onClick={() => onConfirmDelete(customer.id)}
            id="btn-confirm-delete-customer"
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white text-xs sm:text-sm font-bold shadow-md shadow-rose-600/25 transition transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>হ্যাঁ, কাস্টমার মুছে ফেলুন</span>
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};
