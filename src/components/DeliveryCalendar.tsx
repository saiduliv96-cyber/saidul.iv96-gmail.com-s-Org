import React, { useState, useMemo } from 'react';
import { Order, DRESS_TYPE_LABELS } from '../types';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Phone,
  Printer,
  Sparkles,
  MessageSquare,
  Plus,
  Check,
  Package,
  CalendarDays,
  Flame,
  ArrowRight,
  Table2,
  LayoutList
} from 'lucide-react';
import { SmsTemplateType } from '../utils/smsHelper';
import { formatDisplayDate } from '../utils/dateFormatter';

interface DeliveryCalendarProps {
  orders: Order[];
  onOpenPrintMemo: (order: Order) => void;
  onUpdateOrderStatus: (orderId: string, status: Order['orderStatus']) => void;
  onOpenSmsModal?: (order: Order, defaultTemplate?: SmsTemplateType) => void;
  onOpenNewOrder?: () => void;
  onOpenDateListPrint?: (dateStr: string) => void;
}

const BENGALI_MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

const BENGALI_DAYS_SHORT = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];

const BENGALI_DAYS_FULL = [
  'রবিবার',
  'সোমবার',
  'মঙ্গলবার',
  'বুধবার',
  'বৃহস্পতিবার',
  'শুক্রবার',
  'শনিবার',
];

export const DeliveryCalendar: React.FC<DeliveryCalendarProps> = ({
  orders,
  onOpenPrintMemo,
  onUpdateOrderStatus,
  onOpenSmsModal,
  onOpenNewOrder,
  onOpenDateListPrint,
}) => {
  // Today's date reference
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const todayStr = useMemo(() => {
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, [today]);

  // Current viewed month and year
  const [currentYear, setCurrentYear] = useState<number>(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState<number>(today.getMonth()); // 0-indexed

  // Selected date in "YYYY-MM-DD" format
  const [selectedDateStr, setSelectedDateStr] = useState<string>(todayStr);

  // Filter option for calendar days: 'all' | 'pending' | 'urgent'
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'urgent'>('pending');
  const [detailViewMode, setDetailViewMode] = useState<'cards' | 'table'>('cards');

  // Month navigation handlers
  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const handleGoToToday = () => {
    setCurrentYear(today.getFullYear());
    setCurrentMonth(today.getMonth());
    setSelectedDateStr(todayStr);
  };

  // Group active orders by deliveryDate string ("YYYY-MM-DD")
  const ordersByDate = useMemo(() => {
    const map = new Map<string, Order[]>();
    orders.forEach((order) => {
      if (!order.deliveryDate || order.orderStatus === 'cancelled') return;
      const list = map.get(order.deliveryDate) || [];
      list.push(order);
      map.set(order.deliveryDate, list);
    });
    return map;
  }, [orders]);

  // Calendar matrix calculation for the viewed month
  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
    const startingDayOfWeek = firstDayOfMonth.getDay(); // 0 = Sunday, 1 = Monday, etc.
    const daysInCurrentMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(currentYear, currentMonth, 0).getDate();

    interface CalendarDayCell {
      date: Date;
      dateStr: string;
      dayNum: number;
      isCurrentMonth: boolean;
      isToday: boolean;
      orders: Order[];
      pendingCount: number;
      completedCount: number;
      hasUrgent: boolean;
      deliveryCategory: 'none' | 'overdue' | 'today' | 'upcoming3' | 'future' | 'allCompleted';
    }

    const days: CalendarDayCell[] = [];

    // Format helper
    const formatDate = (y: number, m: number, d: number) => {
      const monthFormatted = String(m + 1).padStart(2, '0');
      const dayFormatted = String(d).padStart(2, '0');
      return `${y}-${monthFormatted}-${dayFormatted}`;
    };

    // Helper to calculate days diff from today
    const calcDaysDiff = (dateStr: string) => {
      const target = new Date(dateStr);
      target.setHours(0, 0, 0, 0);
      const diffTime = target.getTime() - today.getTime();
      return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    };

    // Helper to categorize delivery urgency
    const categorize = (dayOrders: Order[], dayDateStr: string): CalendarDayCell['deliveryCategory'] => {
      if (dayOrders.length === 0) return 'none';
      const pending = dayOrders.filter((o) => o.orderStatus !== 'delivered');
      if (pending.length === 0) return 'allCompleted';

      const diff = calcDaysDiff(dayDateStr);
      if (diff < 0) return 'overdue';
      if (diff === 0) return 'today';
      if (diff <= 3) return 'upcoming3';
      return 'future';
    };

    // 1. Previous month trailing days
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      const dayNum = daysInPrevMonth - i;
      const prevMonthIdx = currentMonth === 0 ? 11 : currentMonth - 1;
      const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
      const dateStr = formatDate(prevYear, prevMonthIdx, dayNum);
      const cellDate = new Date(prevYear, prevMonthIdx, dayNum);
      const dayOrders = ordersByDate.get(dateStr) || [];
      const pending = dayOrders.filter((o) => o.orderStatus !== 'delivered');
      const completed = dayOrders.filter((o) => o.orderStatus === 'delivered');

      days.push({
        date: cellDate,
        dateStr,
        dayNum,
        isCurrentMonth: false,
        isToday: dateStr === todayStr,
        orders: dayOrders,
        pendingCount: pending.length,
        completedCount: completed.length,
        hasUrgent: dayOrders.some((o) => o.isUrgent && o.orderStatus !== 'delivered'),
        deliveryCategory: categorize(dayOrders, dateStr),
      });
    }

    // 2. Current month days
    for (let dayNum = 1; dayNum <= daysInCurrentMonth; dayNum++) {
      const dateStr = formatDate(currentYear, currentMonth, dayNum);
      const cellDate = new Date(currentYear, currentMonth, dayNum);
      const dayOrders = ordersByDate.get(dateStr) || [];
      const pending = dayOrders.filter((o) => o.orderStatus !== 'delivered');
      const completed = dayOrders.filter((o) => o.orderStatus === 'delivered');

      days.push({
        date: cellDate,
        dateStr,
        dayNum,
        isCurrentMonth: true,
        isToday: dateStr === todayStr,
        orders: dayOrders,
        pendingCount: pending.length,
        completedCount: completed.length,
        hasUrgent: dayOrders.some((o) => o.isUrgent && o.orderStatus !== 'delivered'),
        deliveryCategory: categorize(dayOrders, dateStr),
      });
    }

    // 3. Next month leading days to complete 35 or 42 grid cells
    const remainingCells = 42 - days.length;
    // If we only need 35 cells to cover the month, stop at 35; otherwise 42
    const totalGridSize = days.length <= 35 ? 35 : 42;
    const cellsToAdd = totalGridSize - days.length;

    for (let dayNum = 1; dayNum <= cellsToAdd; dayNum++) {
      const nextMonthIdx = currentMonth === 11 ? 0 : currentMonth + 1;
      const nextYear = currentMonth === 11 ? currentYear + 1 : currentYear;
      const dateStr = formatDate(nextYear, nextMonthIdx, dayNum);
      const cellDate = new Date(nextYear, nextMonthIdx, dayNum);
      const dayOrders = ordersByDate.get(dateStr) || [];
      const pending = dayOrders.filter((o) => o.orderStatus !== 'delivered');
      const completed = dayOrders.filter((o) => o.orderStatus === 'delivered');

      days.push({
        date: cellDate,
        dateStr,
        dayNum,
        isCurrentMonth: false,
        isToday: dateStr === todayStr,
        orders: dayOrders,
        pendingCount: pending.length,
        completedCount: completed.length,
        hasUrgent: dayOrders.some((o) => o.isUrgent && o.orderStatus !== 'delivered'),
        deliveryCategory: categorize(dayOrders, dateStr),
      });
    }

    return days;
  }, [currentYear, currentMonth, ordersByDate, today, todayStr]);

  // Orders on the selected date
  const selectedDateOrders = useMemo(() => {
    const list = ordersByDate.get(selectedDateStr) || [];
    if (statusFilter === 'pending') {
      return list.filter((o) => o.orderStatus !== 'delivered');
    }
    if (statusFilter === 'urgent') {
      return list.filter((o) => o.isUrgent && o.orderStatus !== 'delivered');
    }
    return list;
  }, [ordersByDate, selectedDateStr, statusFilter]);

  // Friendly Bengali date label for the selected date
  const selectedDateLabel = useMemo(() => {
    if (!selectedDateStr) return '';
    const [y, m, d] = selectedDateStr.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    const dayOfWeek = BENGALI_DAYS_FULL[dateObj.getDay()];
    const monthName = BENGALI_MONTHS[m - 1];
    return `${d} ${monthName} ${y}, ${dayOfWeek}`;
  }, [selectedDateStr]);

  // Overall delivery counts for the currently displayed month
  const monthStats = useMemo(() => {
    let pendingInMonth = 0;
    let completedInMonth = 0;
    let urgentInMonth = 0;

    calendarDays.forEach((cell) => {
      if (cell.isCurrentMonth) {
        pendingInMonth += cell.pendingCount;
        completedInMonth += cell.completedCount;
        if (cell.hasUrgent) urgentInMonth += 1;
      }
    });

    return { pendingInMonth, completedInMonth, urgentInMonth };
  }, [calendarDays]);

  const getStatusBadge = (status: Order['orderStatus']) => {
    switch (status) {
      case 'received':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">অর্ডার গ্রহণ</span>;
      case 'cutting':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200">কাটিং রানিং</span>;
      case 'sewing':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">সেলাই রানিং</span>;
      case 'ready':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-teal-50 text-teal-700 border border-teal-300">রেডি (প্রস্তুত)</span>;
      case 'delivered':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-300">ডেলিভারি সম্পন্ন</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-50 text-rose-600 border border-rose-200">বাতিল</span>;
    }
  };

  return (
    <div className="bg-white border border-slate-200/90 rounded-3xl shadow-sm overflow-hidden hover:shadow-md transition-shadow">
      {/* Calendar Top Header */}
      <div className="p-4 sm:p-5 border-b border-slate-200 bg-gradient-to-r from-emerald-950 via-teal-900 to-slate-900 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-amber-400 to-emerald-400 text-slate-950 shadow-md">
            <CalendarDays className="w-5 h-5 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-white font-['Hind_Siliguri',sans-serif]">
                ডেলিভারি শিডিউল ক্যালেন্ডার
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-400 text-slate-950 shadow-2xs">
                লাইভ ট্র্যাকার
              </span>
            </div>
            <p className="text-xs text-emerald-100/90 mt-0.5">
              তারিখ অনুযায়ী নির্ধারিত পোশাকের ডেলিভারি সময়সূচি ও কাজের অগ্রাধিকার
            </p>
          </div>
        </div>

        {/* Month Navigation & Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Filter options */}
          <div className="flex items-center p-1 bg-white/10 backdrop-blur-xs rounded-xl border border-white/20 text-xs font-semibold">
            <button
              id="cal-filter-pending"
              onClick={() => setStatusFilter('pending')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'pending'
                  ? 'bg-amber-400 text-slate-950 font-black shadow-xs'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              বাকি ডেলিভারি
            </button>
            <button
              id="cal-filter-urgent"
              onClick={() => setStatusFilter('urgent')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                statusFilter === 'urgent'
                  ? 'bg-rose-500 text-white font-black shadow-xs'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              <Flame className="w-3.5 h-3.5 text-rose-200" />
              <span>জরুরি</span>
            </button>
            <button
              id="cal-filter-all"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'all'
                  ? 'bg-white text-slate-900 font-black shadow-xs'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              সব অর্ডার
            </button>
          </div>

          {/* Month Switcher */}
          <div className="flex items-center gap-1 bg-white/10 backdrop-blur-xs border border-white/20 rounded-xl p-1">
            <button
              id="btn-cal-prev-month"
              onClick={handlePrevMonth}
              title="পূর্ববর্তী মাস"
              className="p-1.5 hover:bg-white/20 rounded-lg text-white transition cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="text-xs sm:text-sm font-black text-amber-200 px-2 min-w-[130px] text-center font-['Hind_Siliguri',sans-serif]">
              {BENGALI_MONTHS[currentMonth]} {currentYear}
            </span>

            <button
              id="btn-cal-next-month"
              onClick={handleNextMonth}
              title="পরবর্তী মাস"
              className="p-1.5 hover:bg-white/20 rounded-lg text-white transition cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Jump to Today Button */}
          <button
            id="btn-cal-today"
            onClick={handleGoToToday}
            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white border border-emerald-400/50 text-xs font-black shadow-xs transition cursor-pointer"
          >
            আজকে
          </button>
        </div>
      </div>

      {/* Main Grid: Calendar on Left, Selected Date Order Details on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        {/* Left: Interactive Calendar Grid (7 cols on lg) */}
        <div className="lg:col-span-7 p-4 sm:p-5 space-y-3">
          {/* Month summary chips */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs pb-1">
            <span className="font-semibold text-slate-600">
              {BENGALI_MONTHS[currentMonth]} মাসের ডেলিভারি তথ্য:
            </span>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 font-bold border border-amber-200 text-[11px]">
                বাকি: {monthStats.pendingInMonth} টি
              </span>
              <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 font-bold border border-emerald-200 text-[11px]">
                সম্পন্ন: {monthStats.completedInMonth} টি
              </span>
              {monthStats.urgentInMonth > 0 && (
                <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 font-bold border border-rose-200 text-[11px] flex items-center gap-1">
                  <Flame className="w-3 h-3 text-rose-600" /> জরুরি: {monthStats.urgentInMonth} দিনে
                </span>
              )}
            </div>
          </div>

          {/* Days of Week Header */}
          <div className="grid grid-cols-7 gap-1 text-center font-bold text-xs text-slate-500 pb-1 border-b border-slate-100">
            {BENGALI_DAYS_SHORT.map((day, idx) => (
              <div
                key={day}
                className={`py-1 ${idx === 5 ? 'text-emerald-700' : ''}`}
                title={BENGALI_DAYS_FULL[idx]}
              >
                {day}
              </div>
            ))}
          </div>

          {/* Month Grid Cells */}
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {calendarDays.map((cell) => {
              const isSelected = cell.dateStr === selectedDateStr;

              // Cell Background & Border based on Category
              let categoryClasses = 'bg-white hover:bg-slate-50 border-slate-200/80 text-slate-800';
              let badgeColor = '';

              if (!cell.isCurrentMonth) {
                categoryClasses = 'bg-slate-50/60 border-slate-100 text-slate-400 opacity-60';
              } else if (cell.deliveryCategory === 'overdue') {
                categoryClasses = 'bg-rose-50/70 border-rose-200/90 text-rose-950 hover:bg-rose-100/70';
                badgeColor = 'bg-rose-600 text-white';
              } else if (cell.deliveryCategory === 'today') {
                categoryClasses = 'bg-emerald-50/80 border-emerald-300 text-emerald-950 hover:bg-emerald-100/70 shadow-xs';
                badgeColor = 'bg-emerald-600 text-white animate-pulse';
              } else if (cell.deliveryCategory === 'upcoming3') {
                categoryClasses = 'bg-amber-50/70 border-amber-200/90 text-amber-950 hover:bg-amber-100/70';
                badgeColor = 'bg-amber-500 text-white';
              } else if (cell.deliveryCategory === 'future') {
                categoryClasses = 'bg-blue-50/50 border-blue-200/80 text-blue-950 hover:bg-blue-100/50';
                badgeColor = 'bg-blue-600 text-white';
              } else if (cell.deliveryCategory === 'allCompleted') {
                categoryClasses = 'bg-slate-50 border-slate-200 text-slate-600';
                badgeColor = 'bg-slate-400 text-white';
              }

              return (
                <button
                  key={cell.dateStr}
                  onClick={() => setSelectedDateStr(cell.dateStr)}
                  className={`min-h-[58px] sm:min-h-[68px] p-1.5 sm:p-2 rounded-xl border text-left flex flex-col justify-between transition relative cursor-pointer ${categoryClasses} ${
                    isSelected
                      ? 'ring-2 ring-blue-600 ring-offset-1 border-blue-500 shadow-sm z-10'
                      : ''
                  }`}
                >
                  {/* Top Bar: Date Number & Indicators */}
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs sm:text-sm font-bold font-mono ${
                        cell.isToday
                          ? 'w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-blue-600 text-white flex items-center justify-center -ml-0.5 -mt-0.5 shadow-xs'
                          : ''
                      }`}
                    >
                      {cell.dayNum}
                    </span>

                    {/* Urgent Indicator */}
                    {cell.hasUrgent && (
                      <span title="জরুরি ডেলিভারি অর্ডার রয়েছে">
                        <Flame className="w-3.5 h-3.5 text-rose-600 fill-rose-500 animate-bounce" />
                      </span>
                    )}
                  </div>

                  {/* Bottom: Delivery Order Pill */}
                  <div className="w-full mt-1">
                    {cell.pendingCount > 0 ? (
                      <div
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold truncate flex items-center justify-between ${badgeColor}`}
                        title={`${cell.pendingCount} টি ডেলিভারি বাকি`}
                      >
                        <span className="truncate">{cell.pendingCount} টি</span>
                        {cell.deliveryCategory === 'today' && <span className="hidden sm:inline">আজ</span>}
                      </div>
                    ) : cell.completedCount > 0 ? (
                      <div
                        className="px-1 py-0.5 rounded text-[9px] font-semibold bg-slate-200/80 text-slate-700 truncate flex items-center gap-0.5"
                        title={`${cell.completedCount} টি ডেলিভারি সম্পন্ন`}
                      >
                        <Check className="w-2.5 h-2.5 text-emerald-600" />
                        <span className="truncate">{cell.completedCount} সম্পন্ন</span>
                      </div>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Color Legend Bar */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-3 border-t border-slate-100 text-xs text-slate-600">
            <span className="font-semibold text-slate-700">সংকেত:</span>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
              <span>দেরি / অতিক্রান্ত</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
              <span>আজকেই ডেলিভারি</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              <span>১-৩ দিন বাকি</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
              <span>ভবিষ্যৎ ডেলিভারি</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
              <span>সম্পন্ন</span>
            </div>
          </div>
        </div>

        {/* Right: Selected Date Delivery Order Details (5 cols on lg) */}
        <div className="lg:col-span-5 p-4 sm:p-5 bg-slate-50/40 flex flex-col justify-between">
          <div>
            {/* Header for selected date */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
              <div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Clock className="w-3.5 h-3.5 text-blue-600" />
                  <span>নির্বাচিত তারিখের ডেলিভারি শিডিউল:</span>
                </div>
                <h3 className="text-base font-bold text-slate-900 font-['Hind_Siliguri',sans-serif] mt-0.5">
                  {selectedDateLabel} <span className="text-xs text-blue-700 font-mono font-bold">({formatDisplayDate(selectedDateStr)})</span>
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <div className="inline-flex items-center p-0.5 bg-slate-200/80 rounded-lg border border-slate-300 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setDetailViewMode('cards')}
                    className={`flex items-center gap-1 px-2 py-1 rounded-md transition cursor-pointer ${
                      detailViewMode === 'cards'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <LayoutList className="w-3 h-3" />
                    <span>কার্ড</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailViewMode('table')}
                    className={`flex items-center gap-1 px-2 py-1 rounded-md transition cursor-pointer ${
                      detailViewMode === 'table'
                        ? 'bg-white text-blue-800 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Table2 className="w-3 h-3" />
                    <span>তালিকা</span>
                  </button>
                </div>

                {onOpenDateListPrint && (
                  <button
                    type="button"
                    id="btn-cal-date-a5-print"
                    onClick={() => onOpenDateListPrint(selectedDateStr)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition cursor-pointer"
                    title="এই তারিখের ডেলিভারি তালিকা A5 সাইজে প্রিন্ট করুন"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>A5 প্রিন্ট</span>
                  </button>
                )}

                <span className="px-2.5 py-1 rounded-xl bg-blue-100 text-blue-900 text-xs font-bold border border-blue-200 font-mono">
                  {selectedDateOrders.length} টি
                </span>
              </div>
            </div>

            {/* Orders list on this selected date */}
            <div className="mt-3 space-y-3 max-h-[440px] overflow-y-auto pr-1">
              {selectedDateOrders.length === 0 ? (
                <div className="p-8 text-center bg-white rounded-xl border border-slate-200/80 text-slate-500 space-y-2">
                  <CheckCircle2 className="w-9 h-9 mx-auto text-slate-300" />
                  <p className="text-sm font-semibold text-slate-700">
                    এই তারিখে কোনো নির্ধারিত ডেলিভারি নেই
                  </p>
                  <p className="text-xs text-slate-400">
                    অন্য কোনো তারিখ নির্বাচন করুন অথবা নতুন অর্ডার এন্ট্রি করুন।
                  </p>
                  {onOpenNewOrder && (
                    <button
                      onClick={onOpenNewOrder}
                      className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>এই তারিখে অর্ডার নিতে নতুন অর্ডার খুলুন</span>
                    </button>
                  )}
                </div>
              ) : detailViewMode === 'table' ? (
                <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-2xs">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-slate-800 border-b border-slate-200 font-bold">
                        <th className="px-2.5 py-2 whitespace-nowrap">অর্ডার নং</th>
                        <th className="px-2.5 py-2">গ্রাহকের নাম</th>
                        <th className="px-2.5 py-2 whitespace-nowrap">মোবাইল নম্বর</th>
                        <th className="px-2.5 py-2">পোশাকের নাম</th>
                        <th className="px-2.5 py-2 text-center whitespace-nowrap">পরিমাণ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedDateOrders.map((order) => {
                        const items = order.items || [];
                        const totalQty = items.reduce((s, it) => s + (Number(it.quantity) || 1), 0);
                        return (
                          <tr key={order.id} className="hover:bg-blue-50/40">
                            <td className="px-2.5 py-2 font-mono font-black text-blue-800 whitespace-nowrap align-top">
                              <button
                                type="button"
                                onClick={() => onOpenPrintMemo(order)}
                                className="hover:underline cursor-pointer"
                                title="মেমো দেখুন"
                              >
                                #{order.tokenNo}
                              </button>
                            </td>
                            <td className="px-2.5 py-2 font-bold text-slate-900 align-top">
                              {order.customerName}
                            </td>
                            <td className="px-2.5 py-2 font-mono text-slate-700 whitespace-nowrap align-top">
                              {order.customerPhone}
                            </td>
                            <td className="px-2.5 py-2 text-slate-700 align-top">
                              {items.map((it, idx) => (
                                <div key={it.id || idx}>
                                  {DRESS_TYPE_LABELS[it.dressType] || it.title}
                                </div>
                              ))}
                            </td>
                            <td className="px-2.5 py-2 text-center font-mono font-bold text-slate-900 whitespace-nowrap align-top">
                              {items.length > 1 ? (
                                <div>
                                  {items.map((it, idx) => (
                                    <div key={it.id || idx}>{Number(it.quantity) || 1} পিস</div>
                                  ))}
                                  <div className="text-[10px] text-slate-500 border-t border-slate-200 mt-0.5 pt-0.5">
                                    মোট {totalQty}
                                  </div>
                                </div>
                              ) : (
                                `${totalQty} পিস`
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                selectedDateOrders.map((order) => {
                  return (
                    <div
                      key={order.id}
                      className="p-3 sm:p-3.5 rounded-xl bg-white border border-slate-200 hover:border-blue-300 shadow-2xs hover:shadow-xs transition space-y-2"
                    >
                      {/* Top: Customer name & token */}
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 font-mono text-xs font-bold border border-blue-200">
                              #{order.tokenNo}
                            </span>
                            <span className="font-bold text-slate-900 text-sm">
                              {order.customerName}
                            </span>
                            {order.isUrgent && (
                              <span className="px-1.5 py-0.2 rounded bg-rose-600 text-white text-[10px] font-bold flex items-center gap-0.5">
                                <Flame className="w-2.5 h-2.5" /> জরুরি
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                            <a
                              href={`tel:${order.customerPhone}`}
                              className="flex items-center gap-1 text-blue-700 font-semibold hover:underline"
                            >
                              <Phone className="w-3 h-3 text-blue-600" />
                              <span>{order.customerPhone}</span>
                            </a>
                            {order.assignedKarigorName && (
                              <>
                                <span>•</span>
                                <span className="text-indigo-700 font-medium">
                                  কারিগর: {order.assignedKarigorName}
                                </span>
                              </>
                            )}
                            <span>•</span>
                            <span className="text-slate-600">
                              অর্ডার: {formatDisplayDate(order.orderDate)}
                            </span>
                          </div>
                        </div>

                        {/* Status badge */}
                        <div className="shrink-0">{getStatusBadge(order.orderStatus)}</div>
                      </div>

                      {/* Items and Amounts */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1 border-t border-slate-100">
                        <div className="flex flex-wrap gap-1">
                          {order.items?.map((item, i) => (
                            <span
                              key={item.id || i}
                              className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 text-[11px]"
                            >
                              {DRESS_TYPE_LABELS[item.dressType] || item.title} ({item.quantity} পিস)
                            </span>
                          ))}
                        </div>
                        <div className="text-right">
                          <span className="text-[11px] text-slate-500 mr-1">বকেয়া:</span>
                          <span
                            className={`font-mono font-bold ${
                              order.dueAmount > 0 ? 'text-rose-600' : 'text-emerald-600'
                            }`}
                          >
                            ৳{order.dueAmount}
                          </span>
                        </div>
                      </div>

                      {/* Quick Action Buttons */}
                      <div className="flex items-center justify-end gap-1.5 pt-1.5 border-t border-slate-100">
                        {order.orderStatus !== 'ready' && order.orderStatus !== 'delivered' && (
                          <button
                            title="পরবর্তী ধাপে উন্নীত করুন"
                            onClick={() => {
                              const nextStatus =
                                order.orderStatus === 'received'
                                  ? 'cutting'
                                  : order.orderStatus === 'cutting'
                                  ? 'sewing'
                                  : 'ready';
                              onUpdateOrderStatus(order.id, nextStatus);
                            }}
                            className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-700 border border-slate-300 transition cursor-pointer"
                          >
                            পরবর্তী ধাপ
                          </button>
                        )}

                        {order.orderStatus === 'ready' && (
                          <button
                            title="ডেলিভারি সম্পন্ন"
                            onClick={() => onUpdateOrderStatus(order.id, 'delivered')}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold shadow-xs transition cursor-pointer flex items-center gap-1"
                          >
                            <Check className="w-3 h-3" />
                            <span>ডেলিভারি দিন</span>
                          </button>
                        )}

                        {onOpenSmsModal && (
                          <button
                            title="কাস্টমারকে SMS / হোয়াটসঅ্যাপ পাঠান"
                            onClick={() =>
                              onOpenSmsModal(
                                order,
                                order.orderStatus === 'ready'
                                  ? 'ready'
                                  : order.orderStatus === 'delivered'
                                  ? 'delivered'
                                  : 'delivery_reminder'
                              )
                            }
                            className="p-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 shadow-2xs cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <button
                          title="মেমো প্রিন্ট করুন"
                          onClick={() => onOpenPrintMemo(order)}
                          className="p-1 rounded-lg bg-white hover:bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-300 shadow-2xs cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Quick summary footer */}
          <div className="pt-3 mt-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span>ক্যালেন্ডার ও ডেটাবেস সিঙ্ক সক্রিয়</span>
            <span className="font-semibold text-slate-700">আই.ভি টেইলার্স ডেলিভারি ডেস্ক</span>
          </div>
        </div>
      </div>
    </div>
  );
};
