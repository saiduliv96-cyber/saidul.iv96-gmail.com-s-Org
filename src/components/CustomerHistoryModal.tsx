import React from 'react';
import { motion } from 'motion/react';
import { Customer, Order } from '../types';
import { X, Phone, MapPin, Scissors, Calendar, Clock, Printer, Plus, Edit3, Trash2, Eye, RotateCcw } from 'lucide-react';
import { formatDisplayDate } from '../utils/dateFormatter';
import { sortOrdersSerialLatestTop } from '../utils/orderSort';

interface CustomerHistoryModalProps {
  customer: Customer;
  orders: Order[];
  onClose: () => void;
  onAddNewOrder: (customer: Customer) => void;
  onPrintOrder: (order: Order) => void;
  onEditCustomer?: (customer: Customer, order?: Order) => void;
  onDeleteCustomer?: (customer: Customer) => void;
  onRepeatOrder?: (customer: Customer, order: Order) => void;
}

export const CustomerHistoryModal: React.FC<CustomerHistoryModalProps> = ({
  customer,
  orders,
  onClose,
  onAddNewOrder,
  onPrintOrder,
  onEditCustomer,
  onDeleteCustomer,
  onRepeatOrder,
}) => {
  const customerOrders = sortOrdersSerialLatestTop(
    orders.filter((o) => o.customerId === customer.id)
  );
  const punjabiMeas = customer.savedMeasurements?.punjabi;
  const pajamaMeas = customer.savedMeasurements?.pajama;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-3xl rounded-2xl bg-white border border-slate-200 shadow-2xl text-slate-900 flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-gradient-to-r from-blue-50/70 to-emerald-50/70 shrink-0">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{customer.name}</h2>
            <div className="flex items-center gap-3 text-xs text-slate-600 mt-0.5">
              <span className="flex items-center gap-1 font-mono text-blue-700 font-bold">
                <Phone className="w-3 h-3 text-blue-600" /> {customer.phone}
              </span>
              {customer.address && (
                <span className="flex items-center gap-1 text-slate-600">
                  <MapPin className="w-3 h-3 text-slate-400" /> {customer.address}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onDeleteCustomer && (
              <button
                onClick={() => {
                  onClose();
                  onDeleteCustomer(customer);
                }}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs border border-rose-200 shadow-xs transition cursor-pointer"
                title="কাস্টমার মুছে ফেলুন"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                <span className="hidden sm:inline">কাস্টমার মুছুন</span>
              </button>
            )}
            <button
              onClick={() => {
                onClose();
                onAddNewOrder(customer);
              }}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>নতুন পোশাক যোগ</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* Saved Measurements card */}
          {punjabiMeas && (
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 shadow-2xs">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold text-blue-800 flex items-center gap-1.5">
                  <Scissors className="w-3.5 h-3.5 text-blue-600" />
                  সংরক্ষিত পাঞ্জাবির মাপ (Saved Punjabi Measurements):
                </h3>
                {onEditCustomer && (
                  <button
                    onClick={() => {
                      onClose();
                      onEditCustomer(customer, customerOrders[0]);
                    }}
                    className="flex items-center gap-1 text-xs text-blue-700 hover:text-blue-900 font-bold bg-white px-2.5 py-1 rounded-lg border border-slate-300 shadow-2xs cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-blue-600" />
                    <span>এডিট / ভিউ</span>
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 text-xs text-center">
                <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-2xs">
                  <span className="text-[10px] text-slate-500 block font-medium">লম্বা</span>
                  <span className="font-bold text-slate-800">{punjabiMeas.length || '-'}"</span>
                </div>
                <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-2xs">
                  <span className="text-[10px] text-slate-500 block font-medium">বুক</span>
                  <span className="font-bold text-slate-800">{punjabiMeas.chest || '-'}"</span>
                </div>
                <div className="bg-emerald-50/70 p-2 rounded-lg border border-emerald-200 shadow-2xs">
                  <span className="text-[10px] text-emerald-800 block font-bold">বুকের লুজ</span>
                  <span className="font-bold text-emerald-950">{punjabiMeas.chestLoose || '-'}"</span>
                </div>
                <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-2xs">
                  <span className="text-[10px] text-slate-500 block font-medium">পুট</span>
                  <span className="font-bold text-slate-800">{punjabiMeas.shoulder || '-'}"</span>
                </div>
                <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-2xs">
                  <span className="text-[10px] text-slate-500 block font-medium">হাতা</span>
                  <span className="font-bold text-slate-800">{punjabiMeas.sleeve || '-'}"</span>
                </div>
                <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-2xs">
                  <span className="text-[10px] text-slate-500 block font-medium">মুহুরী</span>
                  <span className="font-bold text-slate-800">{punjabiMeas.cuff || '-'}"</span>
                </div>
                <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-2xs">
                  <span className="text-[10px] text-slate-500 block font-medium">কলার</span>
                  <span className="font-bold text-slate-800">{punjabiMeas.collar || '-'}"</span>
                </div>
                <div className="bg-emerald-50/70 p-2 rounded-lg border border-emerald-200 shadow-2xs">
                  <span className="text-[10px] text-emerald-800 block font-bold">কলারের লুজ</span>
                  <span className="font-bold text-emerald-950">{punjabiMeas.collarLoose || '-'}"</span>
                </div>
                <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-2xs">
                  <span className="text-[10px] text-slate-500 block font-medium">ঘের</span>
                  <span className="font-bold text-slate-800">{punjabiMeas.flare || '-'}"</span>
                </div>
              </div>
            </div>
          )}

          {/* Saved Pajama Measurements card */}
          {pajamaMeas && (
            <div className="bg-emerald-50/50 p-4 rounded-xl border border-emerald-200 shadow-2xs">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                  <Scissors className="w-3.5 h-3.5 text-emerald-600" />
                  সংরক্ষিত পায়জামার মাপ (Saved Pajama Measurements):
                </h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 text-xs text-center">
                <div className="bg-white p-2 rounded-lg border border-emerald-100 shadow-2xs">
                  <span className="text-[10px] text-slate-500 block font-medium">লম্বা</span>
                  <span className="font-bold text-slate-800">{pajamaMeas.length || '-'}"</span>
                </div>
                <div className="bg-white p-2 rounded-lg border border-emerald-100 shadow-2xs">
                  <span className="text-[10px] text-slate-500 block font-medium">কোমর</span>
                  <span className="font-bold text-slate-800">{pajamaMeas.waist || '-'}"</span>
                </div>
                <div className="bg-white p-2 rounded-lg border border-emerald-100 shadow-2xs">
                  <span className="text-[10px] text-slate-500 block font-medium">মুহুরী</span>
                  <span className="font-bold text-slate-800">{pajamaMeas.bottom || '-'}"</span>
                </div>
                <div className="bg-white p-2 rounded-lg border border-emerald-100 shadow-2xs">
                  <span className="text-[10px] text-slate-500 block font-medium">রান</span>
                  <span className="font-bold text-slate-800">{pajamaMeas.thigh || '-'}"</span>
                </div>
                <div className="bg-white p-2 rounded-lg border border-emerald-100 shadow-2xs">
                  <span className="text-[10px] text-slate-500 block font-medium">হাই</span>
                  <span className="font-bold text-slate-800">{pajamaMeas.crotch || '-'}"</span>
                </div>
                <div className="bg-white p-2 rounded-lg border border-emerald-100 shadow-2xs">
                  <span className="text-[10px] text-slate-500 block font-medium">কোমরের ধরন</span>
                  <span className="font-bold text-slate-800">{pajamaMeas.beltOrElastic || '-'}</span>
                </div>
              </div>
            </div>
          )}

          {!punjabiMeas && !pajamaMeas && (
            <div className="bg-slate-50 p-4 rounded-xl border border-dashed border-slate-300 flex items-center justify-between text-xs text-slate-600">
              <span>এই কাস্টমারের কোনো স্থায়ী মাপ সেভ করা নেই।</span>
              {onEditCustomer && (
                <button
                  onClick={() => {
                    onClose();
                    onEditCustomer(customer);
                  }}
                  className="px-3 py-1.5 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition cursor-pointer"
                >
                  + মাপ যোগ করুন
                </button>
              )}
            </div>
          )}
          <div>
            <h3 className="text-sm font-bold text-slate-800 mb-3">
              অর্ডার ইতিহাস ({customerOrders.length} টি)
            </h3>

            {customerOrders.length === 0 ? (
              <p className="text-xs text-slate-500 bg-slate-50 p-4 rounded-xl text-center border border-slate-200">
                এই কাস্টমারের কোনো পূর্বের অর্ডার নেই।
              </p>
            ) : (
              <div className="space-y-3">
                {customerOrders.map((ord) => (
                  <div key={ord.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs px-2 py-0.5 rounded bg-blue-50 text-blue-800 font-black border border-blue-200">
                          অর্ডার নং #{ord.tokenNo}
                        </span>
                        <span className="text-xs text-slate-500">অর্ডার তারিখ: {formatDisplayDate(ord.orderDate)}</span>
                        <span className="text-xs text-blue-700 font-semibold">• ডেলিভারি: {formatDisplayDate(ord.deliveryDate)}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {onRepeatOrder && (
                          <button
                            onClick={() => {
                              onClose();
                              onRepeatOrder(customer, ord);
                            }}
                            className="flex items-center gap-1 text-xs px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 font-bold rounded-lg border border-indigo-200 transition cursor-pointer"
                            title="এই অর্ডার নং ও পূর্বের মাপ বহাল রেখে নতুন অর্ডার নিন"
                          >
                            <RotateCcw className="w-3.5 h-3.5 text-indigo-600" />
                            <span>পুনরায় অর্ডার</span>
                          </button>
                        )}
                        {onEditCustomer && (
                          <button
                            onClick={() => {
                              onClose();
                              onEditCustomer(customer, ord);
                            }}
                            className="flex items-center gap-1 text-xs px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg border border-blue-200 transition cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5 text-blue-600" />
                            <span>এডিট / ভিউ</span>
                          </button>
                        )}
                        <button
                          onClick={() => onPrintOrder(ord)}
                          className="flex items-center gap-1 text-xs px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg border border-slate-200 transition cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5 text-blue-600" />
                          <span>মেমো</span>
                        </button>
                      </div>
                    </div>

                    {/* Items */}
                    <div className="space-y-1">
                      {ord.items.map((it) => (
                        <div key={it.id} className="text-xs text-slate-700 flex justify-between bg-slate-50 p-2 rounded-lg border border-slate-100">
                          <span>
                            {it.title} ({it.quantity} পিস)
                            {it.styleDetails?.collarStyle ? ` - ${it.styleDetails.collarStyle}` : ''}
                          </span>
                          <span className="font-mono font-semibold text-slate-900">৳{it.makingRate * it.quantity}</span>
                        </div>
                      ))}
                    </div>

                    <div className="flex justify-between items-center text-xs pt-1 border-t border-slate-100 text-slate-600">
                      <span>মোট: ৳{ord.totalAmount} • জমা: ৳{ord.advancePaid}</span>
                      <span className={ord.dueAmount > 0 ? 'text-rose-600 font-bold' : 'text-emerald-700 font-bold'}>
                        {ord.dueAmount > 0 ? `বকেয়া: ৳${ord.dueAmount}` : 'পরিশোধিত'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
