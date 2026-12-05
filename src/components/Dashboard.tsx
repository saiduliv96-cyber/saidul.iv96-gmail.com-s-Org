import React, { useMemo } from 'react';
import { AnimatePresence } from 'motion/react';
import { Order, Customer, Karigor, DressType, DRESS_TYPE_LABELS, AppSettings } from '../types';
import { 
  Calendar, 
  Clock, 
  AlertTriangle, 
  Scissors, 
  CheckCircle2, 
  Phone, 
  Printer, 
  TrendingUp, 
  ArrowRight, 
  AlertCircle,
  Check,
  UserCheck,
  CreditCard,
  Plus,
  MessageSquare,
  BookOpen,
  BarChart3,
  CalendarDays,
  DollarSign,
  Eye,
  EyeOff,
  FileSpreadsheet,
  ExternalLink,
  Settings,
  ClipboardList
} from 'lucide-react';
import { MainTabType } from './Header';
import { SmsTemplateType } from '../utils/smsHelper';
import { formatDisplayDate } from '../utils/dateFormatter';
import { OrderProgressSummary } from './OrderProgressSummary';
import { DeliveryCalendar } from './DeliveryCalendar';
import { PWAInstallButton } from './PWAInstallButton';
import { MonthlyRevenueChart } from './MonthlyRevenueChart';
import { DateDeliveryListModal } from './DateDeliveryListModal';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  Cell,
  PieChart,
  Pie
} from 'recharts';

interface DashboardProps {
  orders: Order[];
  customers: Customer[];
  karigors: Karigor[];
  settings?: AppSettings;
  onOpenNewOrder: () => void;
  onOpenPrintMemo: (order: Order) => void;
  onUpdateOrderStatus: (orderId: string, status: Order['orderStatus']) => void;
  onNavigateToTab: (tab: MainTabType) => void;
  onOpenSmsModal?: (order: Order, defaultTemplate?: SmsTemplateType) => void;
  onOpenUserGuide?: () => void;
  googleSheetUrl?: string;
  onOpenSheetConfig?: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  orders,
  customers,
  karigors,
  settings,
  onOpenNewOrder,
  onOpenPrintMemo,
  onUpdateOrderStatus,
  onNavigateToTab,
  onOpenSmsModal,
  onOpenUserGuide,
  googleSheetUrl,
  onOpenSheetConfig,
}) => {
  const [compactChartTab, setCompactChartTab] = React.useState<'garments' | 'status'>('garments');
  const [scheduleView, setScheduleView] = React.useState<'calendar' | 'list'>('calendar');
  const [showRevenueChart, setShowRevenueChart] = React.useState<boolean>(false);
  const [deliveryListModalDate, setDeliveryListModalDate] = React.useState<string | null>(null);

  // Current date reference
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

  // Helper to calculate days diff
  const getDaysDiff = (dateStr: string) => {
    if (!dateStr) return 0;
    const target = new Date(dateStr);
    target.setHours(0, 0, 0, 0);
    const diffTime = target.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  // Helper to calculate days elapsed since an order date
  const getDaysElapsed = (dateStr: string) => {
    if (!dateStr) return 0;
    const target = new Date(dateStr);
    target.setHours(0, 0, 0, 0);
    const diffTime = today.getTime() - target.getTime();
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  };

  // 1. তিন দিন পরে বা আগামী ৩ দিনে ডেলিভারি বাকি পোশাকের তালিকা
  const upcomingThreeDaysOrders = useMemo(() => {
    return orders
      .filter((ord) => {
        if (ord.orderStatus === 'delivered' || ord.orderStatus === 'cancelled') return false;
        const diff = getDaysDiff(ord.deliveryDate);
        // Include today (0), within next 3 days (1, 2, 3) or overdue pending (diff < 0)
        return diff <= 3;
      })
      .sort((a, b) => new Date(a.deliveryDate).getTime() - new Date(b.deliveryDate).getTime());
  }, [orders, today]);

  // 2. পোশাক তৈরির ৬০ দিন অতিবাহিত হয়েছে এখনো ডেলিভারি নেয়নি এরকম কাস্টমার তালিকা
  const overdueSixtyDaysOrders = useMemo(() => {
    return orders
      .filter((ord) => {
        if (ord.orderStatus === 'delivered' || ord.orderStatus === 'cancelled') return false;
        const elapsedSinceOrder = getDaysElapsed(ord.orderDate);
        const elapsedSinceDelivery = getDaysElapsed(ord.deliveryDate);
        // Over 60 days from order date OR over 60 days past delivery date
        return elapsedSinceOrder >= 60 || elapsedSinceDelivery >= 60;
      })
      .sort((a, b) => getDaysElapsed(b.orderDate) - getDaysElapsed(a.orderDate));
  }, [orders, today]);

  // 3. জনপ্রিয় অর্ডার (সব পোশাকের পরিসংখ্যান)
  const popularDressStats = useMemo(() => {
    const counts: Record<string, { count: number; revenue: number; orderCount: number }> = {};
    let totalPieces = 0;

    // Supported dress types in requested priority order
    const dressKeys: DressType[] = [
      'jubba',
      'arabian',
      'fara_punjabi',
      'madani',
      'pant_pajama',
      'selwar',
      'pant',
      'shirt',
      'koti',
      'court',
      'kabli_set',
      'fotua'
    ];

    dressKeys.forEach((key) => {
      counts[key] = { count: 0, revenue: 0, orderCount: 0 };
    });

    orders.forEach((order) => {
      if (order.orderStatus === 'cancelled') return;
      order.items?.forEach((item) => {
        const type = item.dressType || 'punjabi';
        const qty = Number(item.quantity) || 1;
        const rate = Number(item.makingRate) || 0;
        if (!counts[type]) {
          counts[type] = { count: 0, revenue: 0, orderCount: 0 };
        }
        counts[type].count += qty;
        counts[type].revenue += qty * rate;
        counts[type].orderCount += 1;
        totalPieces += qty;
      });
    });

    const list = Object.entries(counts).map(([typeKey, data]) => ({
      type: typeKey,
      name: DRESS_TYPE_LABELS[typeKey] || typeKey,
      count: data.count,
      revenue: data.revenue,
      orderCount: data.orderCount,
      percentage: totalPieces > 0 ? Math.round((data.count / totalPieces) * 100) : 0,
    }));

    // Sort descending by count
    return list.sort((a, b) => b.count - a.count);
  }, [orders]);

  // Compact data for Recharts Bar Chart of Garment Demand
  const compactGarmentChartData = useMemo(() => {
    return popularDressStats
      .filter((s) => s.count > 0)
      .slice(0, 5)
      .map((s) => ({
        name: s.name,
        count: s.count,
        revenue: s.revenue,
        percentage: s.percentage,
      }));
  }, [popularDressStats]);

  // Compact data for Recharts Pie/Donut Chart of Order Status
  const compactStatusChartData = useMemo(() => {
    const activeOrders = orders.filter((o) => o.orderStatus !== 'cancelled');
    const delivered = activeOrders.filter((o) => o.orderStatus === 'delivered').length;
    const ready = activeOrders.filter((o) => o.orderStatus === 'ready').length;
    const inProduction = activeOrders.filter((o) => o.orderStatus === 'cutting' || o.orderStatus === 'sewing').length;
    const received = activeOrders.filter((o) => o.orderStatus === 'received').length;

    return [
      { name: 'ডেলিভারি সম্পন্ন', value: delivered, color: '#10b981', short: 'ডেলিভারি' },
      { name: 'রেডি / প্রস্তুত', value: ready, color: '#0d9488', short: 'রেডি' },
      { name: 'কারিগরে চলমান', value: inProduction, color: '#f59e0b', short: 'চলমান' },
      { name: 'নতুন গ্রহণ', value: received, color: '#3b82f6', short: 'নতুন' },
    ].filter((item) => item.value > 0);
  }, [orders]);

  const COMPACT_BAR_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4'];

  const CustomGarmentTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-900 text-white text-xs px-2.5 py-1.5 rounded-xl shadow-lg border border-slate-700 pointer-events-none">
          <p className="font-bold text-amber-300">{data.name}</p>
          <p className="text-[11px] text-slate-200 mt-0.5">মোট: <strong>{data.count} পিস</strong> ({data.percentage}%)</p>
          <p className="text-[10px] text-emerald-400 font-mono">মজুরি: ৳{data.revenue}</p>
        </div>
      );
    }
    return null;
  };

  const CustomStatusTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-900 text-white text-xs px-2.5 py-1.5 rounded-xl shadow-lg border border-slate-700 pointer-events-none">
          <p className="font-bold flex items-center gap-1.5" style={{ color: data.color }}>
            <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: data.color }} />
            {data.name}
          </p>
          <p className="text-[11px] text-slate-200 mt-0.5">অর্ডার সংখ্যা: <strong>{data.value} টি</strong></p>
        </div>
      );
    }
    return null;
  };

  // High-level metrics
  const todayDeliveryCount = upcomingThreeDaysOrders.filter((o) => getDaysDiff(o.deliveryDate) === 0).length;
  const inProductionCount = orders.filter((o) => o.orderStatus === 'cutting' || o.orderStatus === 'sewing').length;
  const totalDueOutstanding = orders
    .filter((o) => o.orderStatus !== 'cancelled' && o.orderStatus !== 'delivered')
    .reduce((sum, o) => sum + (Number(o.dueAmount) || 0), 0);
  const topPopular = popularDressStats[0];

  const getStatusBadge = (status: Order['orderStatus']) => {
    switch (status) {
      case 'received':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">অর্ডার গ্রহণ</span>;
      case 'cutting':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">কাটিং রানিং</span>;
      case 'sewing':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">সেলাই রানিং</span>;
      case 'ready':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-300">রেডি (ডেলিভারি প্রস্তুত)</span>;
      case 'delivered':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200">ডেলিভারি সম্পন্ন</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-50 text-rose-600 border border-rose-200">বাতিল</span>;
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Unified Executive Dashboard Action Bar (Clean, non-repetitive, high clarity) */}
      <div className="flex flex-col gap-4 bg-gradient-to-r from-slate-900 via-slate-800 to-teal-950 text-white p-5 sm:p-6 rounded-3xl border border-slate-700/60 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 
            className="text-xl sm:text-2xl lg:text-3xl font-bold not-italic no-underline text-white tracking-tight font-['Hind_Siliguri',sans-serif] whitespace-nowrap"
            style={{ fontStyle: 'normal', fontWeight: 'bold', textDecorationLine: 'none' }}
          >
            অর্ডার ও ডেলিভারি ড্যাশবোর্ড
          </h1>
          <span className="text-xs text-slate-300 bg-white/10 px-3 py-1 rounded-full border border-white/10 shrink-0">
            {new Date().toLocaleDateString('bn-BD', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            id="btn-quick-new-order"
            onClick={onOpenNewOrder}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-300 to-emerald-400 hover:from-amber-300 hover:to-emerald-300 text-slate-950 font-black text-sm shadow-md shadow-amber-400/20 transition-all cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>নতুন অর্ডার তৈরি</span>
          </button>

          <button
            id="btn-jump-revenue-chart"
            onClick={() => {
              const next = !showRevenueChart;
              setShowRevenueChart(next);
              if (next) {
                setTimeout(() => {
                  const el = document.getElementById('monthly-revenue-chart-section');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }, 60);
              }
            }}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-semibold border border-white/20 transition-all cursor-pointer backdrop-blur-xs hover:border-emerald-300/40"
            title={showRevenueChart ? 'মাসিক আয় ও প্রবৃদ্ধি চার্ট হাইড করুন' : 'হাইড করা মাসিক আয় ও প্রবৃদ্ধি চার্ট দেখুন'}
          >
            {showRevenueChart ? (
              <EyeOff className="w-4 h-4 text-rose-300" />
            ) : (
              <Eye className="w-4 h-4 text-emerald-300" />
            )}
            <span>{showRevenueChart ? 'আয় চার্ট হাইড' : 'আয় চার্ট দেখুন'}</span>
          </button>

          <button
            id="btn-jump-calendar"
            onClick={() => {
              setScheduleView('calendar');
              const el = document.getElementById('delivery-schedule-section');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-semibold border border-white/20 transition-all cursor-pointer backdrop-blur-xs hover:border-amber-300/40"
            title="ডেলিভারি শিডিউল ক্যালেন্ডারে যান"
          >
            <CalendarDays className="w-4 h-4 text-amber-300" />
            <span>ডেলিভারি ক্যালেন্ডার</span>
          </button>

          <button
            id="btn-open-date-delivery-list"
            type="button"
            onClick={() => setDeliveryListModalDate(todayStr)}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-100 text-sm font-bold border border-sky-400/40 transition-all cursor-pointer backdrop-blur-xs"
            title="তারিখ অনুযায়ী ডেলিভারি তালিকা দেখুন ও A5 সাইজে প্রিন্ট করুন"
          >
            <ClipboardList className="w-4 h-4 text-sky-300" />
            <span>তারিখ অনুযায়ী ডেলিভারি তালিকা (A5)</span>
          </button>

          <button
            id="btn-jump-pricing"
            onClick={() => onNavigateToTab('pricing')}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-semibold border border-white/20 transition-all cursor-pointer backdrop-blur-xs hover:border-emerald-300/40"
            title="কারিগর মজুরি ও ডিজাইন কন্ডিশন"
          >
            <DollarSign className="w-4 h-4 text-emerald-300" />
            <span>কারিগর মজুরি</span>
          </button>

          {onOpenUserGuide && (
            <button
              id="btn-dash-guide"
              onClick={onOpenUserGuide}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-sm font-medium border border-white/10 transition-all cursor-pointer"
              title="ব্যবহারবিধি পড়ুন"
            >
              <BookOpen className="w-4 h-4 text-amber-300" />
              <span>ব্যবহারবিধি</span>
            </button>
          )}

          {/* Google Sheet Backup Button */}
          {googleSheetUrl && /^https?:\/\//i.test(googleSheetUrl.trim()) ? (
            <div className="inline-flex items-center gap-1">
              <a
                id="btn-view-google-sheet"
                href={googleSheetUrl.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-100 text-sm font-bold border border-emerald-400/40 transition-all backdrop-blur-xs"
                title="নতুন ট্যাবে আপনার Google Sheet ব্যাকআপ খুলুন"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-300" />
                <span>Google Sheet এ ব্যাকআপ দেখুন</span>
                <ExternalLink className="w-3.5 h-3.5 text-emerald-300" />
              </a>
              {onOpenSheetConfig && (
                <button
                  type="button"
                  onClick={onOpenSheetConfig}
                  className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-emerald-200 border border-white/20 transition cursor-pointer"
                  title="Google Sheet ও Apps Script লিংক পরিবর্তন করুন"
                >
                  <Settings className="w-4 h-4" />
                </button>
              )}
            </div>
          ) : (
            <button
              id="btn-view-google-sheet"
              type="button"
              onClick={onOpenSheetConfig}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-100 text-sm font-bold border border-emerald-400/40 transition-all cursor-pointer backdrop-blur-xs"
              title="আপনার Google Sheet ও Apps Script লিংক সেট করে ব্যাকআপ দেখুন"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-300" />
              <span>Google Sheet এ ব্যাকআপ দেখুন</span>
            </button>
          )}

          {/* Quick PWA App Mode Action */}
          <PWAInstallButton />
        </div>
      </div>

      {/* Metric Cards Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {/* Metric 1: Today's Delivery */}
        <div className="bg-gradient-to-br from-emerald-500/10 via-white to-teal-500/10 border border-emerald-300/90 rounded-2xl p-4 flex flex-col justify-between shadow-xs hover:shadow-md hover:border-emerald-400 transition-all">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold text-emerald-950">আজকের ডেলিভারি</span>
            <div className="p-2 rounded-xl bg-emerald-600 text-white shadow-xs shadow-emerald-600/30">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black text-emerald-800 font-mono">{todayDeliveryCount}</div>
            <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">জরুরি প্রস্তুতি প্রয়োজন</p>
          </div>
        </div>

        {/* Metric 2: 3-Day Delivery */}
        <div className="bg-gradient-to-br from-blue-500/10 via-white to-indigo-500/10 border border-blue-300/90 rounded-2xl p-4 flex flex-col justify-between shadow-xs hover:shadow-md hover:border-blue-400 transition-all">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold text-blue-950">৩ দিনে ডেলিভারি</span>
            <div className="p-2 rounded-xl bg-blue-600 text-white shadow-xs shadow-blue-600/30">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black text-blue-800 font-mono">{upcomingThreeDaysOrders.length}</div>
            <p className="text-[11px] text-blue-700 font-semibold mt-0.5">আসন্ন মোট ডেলিভারি</p>
          </div>
        </div>

        {/* Metric 3: 60+ Days Overdue Alert */}
        <div className="bg-gradient-to-br from-rose-500/10 via-white to-pink-500/10 border border-rose-300/90 rounded-2xl p-4 flex flex-col justify-between shadow-xs hover:shadow-md hover:border-rose-400 transition-all">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold text-rose-950">৬০+ দিন অলস</span>
            <div className="p-2 rounded-xl bg-rose-600 text-white shadow-xs shadow-rose-600/30">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black text-rose-700 font-mono">{overdueSixtyDaysOrders.length}</div>
            <p className="text-[11px] text-rose-700 font-semibold mt-0.5">নেয়নি এমন কাস্টমার</p>
          </div>
        </div>

        {/* Metric 4: Running in Production */}
        <div className="bg-gradient-to-br from-purple-500/10 via-white to-indigo-500/10 border border-purple-300/90 rounded-2xl p-4 flex flex-col justify-between shadow-xs hover:shadow-md hover:border-purple-400 transition-all">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold text-indigo-950">চলমান প্রোডাকশন</span>
            <div className="p-2 rounded-xl bg-indigo-600 text-white shadow-xs shadow-indigo-600/30">
              <Scissors className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black text-indigo-800 font-mono">{inProductionCount}</div>
            <p className="text-[11px] text-indigo-700 font-semibold mt-0.5">কাটিং ও সেলাই কাজ চলমান</p>
          </div>
        </div>

        {/* Metric 5: Total Due Outstanding */}
        <div className="bg-gradient-to-br from-teal-500/10 via-white to-cyan-500/10 border border-teal-300/90 rounded-2xl p-4 flex flex-col justify-between shadow-xs hover:shadow-md hover:border-teal-400 transition-all">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold text-teal-950">বকেয়া পাওনা</span>
            <div className="p-2 rounded-xl bg-teal-600 text-white shadow-xs shadow-teal-600/30">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black text-teal-800 font-mono">৳{totalDueOutstanding}</div>
            <p className="text-[11px] text-teal-700 font-semibold mt-0.5">ডেলিভারির সময় আদায়যোগ্য</p>
          </div>
        </div>

        {/* Metric 6: Top Popular Garment */}
        <div className="bg-gradient-to-br from-amber-500/10 via-white to-yellow-500/10 border border-amber-300/90 rounded-2xl p-4 flex flex-col justify-between shadow-xs hover:shadow-md hover:border-amber-400 transition-all">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold text-amber-950">জনপ্রিয় পোশাক</span>
            <div className="p-2 rounded-xl bg-amber-500 text-slate-950 shadow-xs shadow-amber-500/30">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-black text-amber-900 truncate">
              {topPopular?.name || 'পাঞ্জাবি'}
            </div>
            <p className="text-[11px] text-amber-800 font-semibold mt-0.5">
              {topPopular?.count ? `${topPopular.count} পিস তৈরি হয়েছে` : 'শীর্ষ চাহিদা'}
            </p>
          </div>
        </div>
      </div>

      {/* Visual Progress Bar & Circular Chart: Completed vs. Pending Ratio */}
      <OrderProgressSummary orders={orders} onNavigateToTab={onNavigateToTab} />

      {/* Monthly Revenue & Business Growth Recharts Bar Chart (Hidden by default) */}
      {showRevenueChart && (
        <div id="monthly-revenue-chart-section" className="relative">
          <div className="flex justify-end mb-2">
            <button
              type="button"
              onClick={() => setShowRevenueChart(false)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold border border-slate-300 transition cursor-pointer"
            >
              <EyeOff className="w-3.5 h-3.5 text-slate-600" />
              <span>চার্ট হাইড করুন</span>
            </button>
          </div>
          <MonthlyRevenueChart orders={orders} onOpenNewOrder={onOpenNewOrder} />
        </div>
      )}

      {/* Schedule Section Header with View Mode Switcher */}
      <div id="delivery-schedule-section" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-blue-600 text-white shadow-xs">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 font-['Hind_Siliguri',sans-serif] flex items-center gap-2">
              <span>ডেলিভারি শিডিউল ও কাজের পরিকল্পনা</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-bold border border-blue-200">
                {orders.filter(o => o.orderStatus !== 'delivered' && o.orderStatus !== 'cancelled').length} টি বাকি
              </span>
            </h2>
            <p className="text-xs text-slate-500">
              ক্যালেন্ডার ও তালিকা অনুযায়ী আসন্ন ডেলিভারি ও কাজের অগ্রাধিকার নিয়ন্ত্রণ
            </p>
          </div>
        </div>

        {/* View Switcher: Calendar View vs. List View */}
        <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200 text-xs font-semibold self-start sm:self-auto shadow-2xs">
          <button
            id="btn-schedule-view-calendar"
            onClick={() => setScheduleView('calendar')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition cursor-pointer ${
              scheduleView === 'calendar'
                ? 'bg-white text-blue-900 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5 text-blue-600" />
            <span>ক্যালেন্ডার ভিউ (আসন্ন ডেলিভারি)</span>
          </button>
          <button
            id="btn-schedule-view-list"
            onClick={() => setScheduleView('list')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition cursor-pointer ${
              scheduleView === 'list'
                ? 'bg-white text-blue-900 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-blue-600" />
            <span>জরুরি ৩ দিন তালিকা</span>
          </button>
        </div>
      </div>

      {/* Calendar View Component */}
      {scheduleView === 'calendar' && (
        <DeliveryCalendar
          orders={orders}
          onOpenPrintMemo={onOpenPrintMemo}
          onUpdateOrderStatus={onUpdateOrderStatus}
          onOpenSmsModal={onOpenSmsModal}
          onOpenNewOrder={onOpenNewOrder}
          onOpenDateListPrint={(dateStr) => setDeliveryListModalDate(dateStr)}
        />
      )}

      {/* Main 2-Column or Stack Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Lists */}
        <div className="lg:col-span-2 space-y-6">
          {/* SECTION A: তিন দিন পরে বা আগামী ৩ দিনে ডেলিভারি বাকি পোশাকের তালিকা */}
          {scheduleView === 'list' && (
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <div className="p-4 sm:p-5 border-b border-slate-200 bg-gradient-to-r from-blue-50/70 to-sky-50/70 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-600 text-white shadow-xs">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                    <span>তিন দিন পরে / আগামী ৩ দিনে ডেলিভারি বাকি পোশাক</span>
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">
                      {upcomingThreeDaysOrders.length} টি
                    </span>
                  </h2>
                  <p className="text-xs text-slate-600">
                    আজ এবং পরবর্তী ৩ দিনের মধ্যে নির্ধারিত ডেলিভারি সময়সূচি
                  </p>
                </div>
              </div>

              <button
                onClick={() => onNavigateToTab('orders')}
                className="text-xs text-blue-700 hover:text-blue-900 font-bold flex items-center gap-1 cursor-pointer"
              >
                <span>সকল অর্ডার তালিকা দেখুন</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {upcomingThreeDaysOrders.length === 0 ? (
              <div className="p-8 text-center text-slate-500">
                <CheckCircle2 className="w-10 h-10 mx-auto mb-2 text-emerald-500" />
                <p className="text-sm font-semibold text-slate-700">
                  আগামী ৩ দিনের মধ্যে কোনো জরুরি ডেলিভারি বাকি নেই!
                </p>
                <p className="text-xs mt-1 text-slate-500">সব কাজ সময়মতো সম্পন্ন হয়েছে।</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[460px] overflow-y-auto">
                {upcomingThreeDaysOrders.map((order) => {
                  const diff = getDaysDiff(order.deliveryDate);
                  let timeBadge = null;
                  if (diff < 0) {
                    timeBadge = (
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-700 border border-rose-200">
                        {Math.abs(diff)} দিন অতিক্রান্ত!
                      </span>
                    );
                  } else if (diff === 0) {
                    timeBadge = (
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 animate-pulse">
                        আজকেই ডেলিভারি!
                      </span>
                    );
                  } else if (diff === 1) {
                    timeBadge = (
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                        আগামীকাল (১ দিন বাকি)
                      </span>
                    );
                  } else {
                    timeBadge = (
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
                        {diff} দিন বাকি
                      </span>
                    );
                  }

                  return (
                    <div
                      key={order.id}
                      className="p-4 hover:bg-blue-50/40 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      {/* Customer & Items Info */}
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 bg-blue-50 text-blue-800 font-mono text-xs font-bold rounded border border-blue-200">
                            অর্ডার নং #{order.tokenNo}
                          </span>
                          <span className="font-bold text-slate-900 text-sm sm:text-base">
                            {order.customerName}
                          </span>
                          {timeBadge}
                          {order.isUrgent && (
                            <span className="px-1.5 py-0.5 text-[10px] font-bold bg-rose-600 text-white rounded shadow-2xs">
                              জরুরি
                            </span>
                          )}
                        </div>

                        {/* Dresses */}
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
                          {order.items?.map((item, idx) => (
                            <span
                              key={item.id || idx}
                              className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200 font-medium"
                            >
                              {DRESS_TYPE_LABELS[item.dressType] || item.title} ({item.quantity} পিস)
                            </span>
                          ))}
                        </div>

                        {/* Contacts & Dates */}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                          <a
                            href={`tel:${order.customerPhone}`}
                            className="flex items-center gap-1 text-blue-700 font-semibold hover:underline"
                          >
                            <Phone className="w-3 h-3 text-blue-600" />
                            <span>{order.customerPhone}</span>
                          </a>
                          <span>•</span>
                          <span>ডেলিভারি: <strong className="text-slate-800">{formatDisplayDate(order.deliveryDate)}</strong></span>
                          {order.assignedKarigorName && (
                            <>
                              <span>•</span>
                              <span className="text-indigo-700 font-medium">
                                কারিগর: {order.assignedKarigorName}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Right Status & Actions */}
                      <div className="flex sm:flex-col items-end justify-between gap-2 shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100">
                        <div className="flex items-center gap-2">
                          <div className="text-right">
                            <span className="text-xs text-slate-500 block">বকেয়া</span>
                            <span className={`text-sm font-bold ${order.dueAmount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                              ৳{order.dueAmount}
                            </span>
                          </div>
                          <div>{getStatusBadge(order.orderStatus)}</div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {/* Quick status progress button */}
                          {order.orderStatus !== 'ready' && (
                            <button
                              title="কাজের অবস্থা পরিবর্তন করুন"
                              onClick={() => {
                                const nextStatus =
                                  order.orderStatus === 'received'
                                    ? 'cutting'
                                    : order.orderStatus === 'cutting'
                                    ? 'sewing'
                                    : 'ready';
                                onUpdateOrderStatus(order.id, nextStatus);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 border border-slate-300 transition cursor-pointer"
                            >
                              পরবর্তী ধাপ
                            </button>
                          )}
                          {order.orderStatus === 'ready' && (
                            <button
                              title="ডেলিভারি সম্পন্ন ও বকেয়া গ্রহণ"
                              onClick={() => onUpdateOrderStatus(order.id, 'delivered')}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white shadow-xs transition cursor-pointer flex items-center gap-1"
                            >
                              <Check className="w-3 h-3" />
                              <span>ডেলিভারি দিন</span>
                            </button>
                          )}

                          {onOpenSmsModal && (
                            <button
                              title="কাস্টমারকে SMS বা হোয়াটসঅ্যাপ পাঠান"
                              onClick={() =>
                                onOpenSmsModal(
                                  order,
                                  order.orderStatus === 'ready'
                                    ? 'ready'
                                    : order.orderStatus === 'delivered'
                                    ? 'delivered'
                                    : 'confirmed'
                                )
                              }
                              className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 shadow-2xs cursor-pointer"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <button
                            title="অর্ডার মেমো প্রিন্ট করুন"
                            onClick={() => onOpenPrintMemo(order)}
                            className="p-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-300 shadow-2xs cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          )}

          {/* SECTION B: পোশাক তৈরির ৬০ দিন অতিবাহিত হয়েছে এখনো ডেলিভারি নেয়নি এরকম কাস্টমার তালিকা */}
          <div className="bg-white border border-rose-200 rounded-2xl overflow-hidden shadow-xs">
            <div className="p-4 sm:p-5 border-b border-rose-200 bg-gradient-to-r from-rose-50 via-rose-50/60 to-white flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-rose-600 text-white shadow-xs">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-rose-950 flex items-center gap-2">
                    <span>পোশাক তৈরির ৬০ দিন অতিবাহিত হয়েছে এখনো ডেলিভারি নেয়নি</span>
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-700 border border-rose-200">
                      {overdueSixtyDaysOrders.length} টি অর্ডার
                    </span>
                  </h2>
                  <p className="text-xs text-rose-800">
                    দোকানে দীর্ঘকাল পড়ে থাকা প্রস্তুত পোশাক — কাস্টমারকে যোগাযোগ করে ডেলিভারি ও বকেয়া তোলার তালিকা
                  </p>
                </div>
              </div>
            </div>

            {overdueSixtyDaysOrders.length === 0 ? (
              <div className="p-6 text-center text-slate-500">
                <CheckCircle2 className="w-9 h-9 mx-auto mb-2 text-emerald-500" />
                <p className="text-sm font-semibold text-slate-700">
                  আলহামদুলিল্লাহ! কোনো পোশাক ৬০ দিনের বেশি দোকানে অবিক্রীত বা পড়ে নেই।
                </p>
              </div>
            ) : (
              <div className="divide-y divide-rose-100 max-h-[380px] overflow-y-auto">
                {overdueSixtyDaysOrders.map((order) => {
                  const elapsed = getDaysElapsed(order.orderDate);
                  return (
                    <div
                      key={order.id}
                      className="p-4 hover:bg-rose-50/30 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 bg-rose-50 text-rose-800 font-mono text-xs font-black rounded border border-rose-200">
                            অর্ডার নং #{order.tokenNo}
                          </span>
                          <span className="font-bold text-slate-900 text-sm sm:text-base">
                            {order.customerName}
                          </span>
                          <span className="px-2 py-0.5 rounded text-xs font-bold bg-rose-600 text-white">
                            {elapsed} দিন পার হয়েছে!
                          </span>
                          {order.orderStatus === 'ready' && (
                            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                              তৈরি অবস্থায় রয়েছে
                            </span>
                          )}
                        </div>

                        {/* Dress items */}
                        <div className="text-xs text-slate-700 flex flex-wrap gap-1.5 mt-1">
                          {order.items?.map((item, i) => (
                            <span
                              key={item.id || i}
                              className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200 font-medium"
                            >
                              {DRESS_TYPE_LABELS[item.dressType] || item.title} • {item.quantity} পিস
                            </span>
                          ))}
                        </div>

                        {/* Customer contact & details */}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 pt-0.5">
                          <span className="text-slate-700">
                            অর্ডারের তারিখ: <strong className="text-slate-900">{formatDisplayDate(order.orderDate)}</strong>
                          </span>
                          <span>•</span>
                          <span>
                            নির্ধারিত ছিল: <strong className="text-slate-900">{formatDisplayDate(order.deliveryDate)}</strong>
                          </span>
                          {order.customerAddress && (
                            <>
                              <span>•</span>
                              <span>ঠিকানা: {order.customerAddress}</span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Right Action buttons */}
                      <div className="flex sm:flex-col items-end justify-between gap-2 shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-rose-100">
                        <div className="text-right">
                          <span className="text-xs text-slate-500">মোট বিল ৳{order.totalAmount} • বকেয়া: </span>
                          <span className="text-sm font-bold text-rose-600 ml-1">৳{order.dueAmount}</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={`tel:${order.customerPhone}`}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-xs transition cursor-pointer"
                          >
                            <Phone className="w-3 h-3" />
                            <span>কল দিন</span>
                          </a>

                          {onOpenSmsModal && (
                            <button
                              onClick={() => onOpenSmsModal(order, 'due_reminder')}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 text-xs font-bold shadow-2xs transition cursor-pointer"
                              title="বকেয়া ও পোশাকের তাগাদা SMS বা WhatsApp এ পাঠান"
                            >
                              <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                              <span>SMS / WhatsApp</span>
                            </button>
                          )}

                          <button
                            onClick={() => onUpdateOrderStatus(order.id, 'delivered')}
                            className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold border border-slate-300 shadow-2xs cursor-pointer"
                          >
                            ডেলিভারি সম্পন্ন করুন
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right 1 Column: কম্প্যাক্ট গ্রাফিক্যাল চিত্র (Compact Graphical Chart) */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            {/* Header with Title and Mode Switcher */}
            <div 
              className="p-3.5 pl-[13px] text-center border-b border-slate-200 bg-gradient-to-r from-emerald-50/90 via-teal-50/70 to-blue-50/70 flex items-center justify-between"
              style={{ paddingLeft: '13px', textAlign: 'center' }}
            >
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-emerald-600 text-white shadow-xs">
                  <BarChart3 className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-xs sm:text-sm font-bold text-slate-900 font-['Hind_Siliguri',sans-serif]">
                    গ্রাফিক্যাল চিত্র ও বিশ্লেষণ
                  </h2>
                  <p className="text-[10px] text-slate-500">
                    সংক্ষিপ্ত ভিজ্যুয়াল গ্রাফ চিত্র
                  </p>
                </div>
              </div>

              {/* Compact Tab Switcher */}
              <div className="flex items-center p-0.5 bg-slate-200/80 rounded-lg text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => setCompactChartTab('garments')}
                  className={`px-2 py-1 rounded-md transition cursor-pointer ${
                    compactChartTab === 'garments'
                      ? 'bg-white text-emerald-800 shadow-2xs font-extrabold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  পোশাক চাহিদা
                </button>
                <button
                  type="button"
                  onClick={() => setCompactChartTab('status')}
                  className={`px-2 py-1 rounded-md transition cursor-pointer ${
                    compactChartTab === 'status'
                      ? 'bg-white text-emerald-800 shadow-2xs font-extrabold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  অর্ডার স্থিতি
                </button>
              </div>
            </div>

            {/* Compact Graphical Visual Chart Body */}
            <div className="p-3 bg-white">
              {compactChartTab === 'garments' ? (
                compactGarmentChartData.length > 0 ? (
                  <div className="w-full">
                    <div className="h-44 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={compactGarmentChartData}
                          margin={{ top: 10, right: 8, left: -22, bottom: 22 }}
                        >
                          <XAxis
                            dataKey="name"
                            tick={{ fontSize: 10, fill: '#475569' }}
                            interval={0}
                            angle={-15}
                            textAnchor="end"
                          />
                          <YAxis tick={{ fontSize: 9, fill: '#94a3b8' }} allowDecimals={false} />
                          <RechartsTooltip content={<CustomGarmentTooltip />} />
                          <Bar dataKey="count" radius={[5, 5, 0, 0]}>
                            {compactGarmentChartData.map((_, index) => (
                              <Cell key={`cell-${index}`} fill={COMPACT_BAR_COLORS[index % COMPACT_BAR_COLORS.length]} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100 mt-1">
                      <span>মোট পোশাক: <strong className="text-slate-900 font-bold">{popularDressStats.reduce((sum, s) => sum + s.count, 0)} পিস</strong></span>
                      <span className="text-emerald-700 font-bold">শীর্ষ: {topPopular?.name || '-'}</span>
                    </div>
                  </div>
                ) : (
                  <div className="h-40 flex flex-col items-center justify-center text-slate-400 text-xs">
                    <TrendingUp className="w-6 h-6 mb-1 text-slate-300" />
                    <span>কোনো পোশাকের ডেটা পাওয়া যায়নি</span>
                  </div>
                )
              ) : (
                compactStatusChartData.length > 0 ? (
                  <div className="w-full">
                    <div className="relative h-44 w-full flex items-center justify-center">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <RechartsTooltip content={<CustomStatusTooltip />} />
                          <Pie
                            data={compactStatusChartData}
                            cx="50%"
                            cy="50%"
                            innerRadius={46}
                            outerRadius={68}
                            paddingAngle={4}
                            dataKey="value"
                            stroke="#ffffff"
                            strokeWidth={2}
                          >
                            {compactStatusChartData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                        </PieChart>
                      </ResponsiveContainer>

                      {/* Center Stat */}
                      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className="text-base font-black text-slate-900">
                          {orders.filter((o) => o.orderStatus !== 'cancelled').length}
                        </span>
                        <span className="text-[9px] text-slate-500 font-semibold">সক্রিয় অর্ডার</span>
                      </div>
                    </div>

                    {/* Compact Legend Pills */}
                    <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-100 text-[10.5px]">
                      {compactStatusChartData.map((st) => (
                        <div key={st.name} className="flex items-center gap-1.5 text-slate-600 truncate bg-slate-50 px-2 py-1 rounded-md border border-slate-100">
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: st.color }} />
                          <span className="truncate">{st.short}:</span>
                          <strong className="text-slate-900 font-mono ml-auto">{st.value}</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="h-40 flex flex-col items-center justify-center text-slate-400 text-xs">
                    <span>কোনো সক্রিয় অর্ডার পাওয়া যায়নি</span>
                  </div>
                )
              )}
            </div>

            <div className="p-3 bg-slate-50 border-t border-slate-200 text-center">
              <button
                onClick={onOpenNewOrder}
                className="w-full py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold transition shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>নতুন কাস্টমার ও পোশাক অর্ডার ফরম</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Date-wise Delivery List & A5 Print Modal */}
      <AnimatePresence>
        {deliveryListModalDate !== null && (
          <DateDeliveryListModal
            orders={orders}
            initialDate={deliveryListModalDate}
            settings={settings}
            onOpenPrintMemo={(ord) => {
              setDeliveryListModalDate(null);
              onOpenPrintMemo(ord);
            }}
            onClose={() => setDeliveryListModalDate(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};
