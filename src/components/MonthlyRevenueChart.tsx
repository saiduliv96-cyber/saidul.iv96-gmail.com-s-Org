import React, { useState, useMemo } from 'react';
import { Order } from '../types';
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Calendar, 
  Coins, 
  Sparkles, 
  ArrowUpRight, 
  ArrowDownRight,
  ChevronDown,
  ChevronUp,
  Layers,
  CheckCircle2
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  Cell
} from 'recharts';

interface MonthlyRevenueChartProps {
  orders: Order[];
  onOpenNewOrder?: () => void;
}

const BENGALI_MONTHS = [
  'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'
];

const BENGALI_MONTHS_SHORT = [
  'জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'
];

const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

function toBengaliNumber(num: number | string): string {
  return String(num).replace(/[0-9]/g, (d) => BENGALI_DIGITS[Number(d)] || d);
}

function formatBengaliCurrency(amount: number): string {
  const formatted = amount.toLocaleString('en-IN');
  return `৳${toBengaliNumber(formatted)}`;
}

// Helper to extract year and month (1-12) from any date string
function parseYearMonth(dateStr?: string | null): { year: number; month: number } | null {
  if (!dateStr) return null;
  const str = String(dateStr).trim();
  
  // YYYY-MM-DD
  const ymd = str.match(/^(\d{4})[-/.](\d{1,2})/);
  if (ymd) {
    return { year: parseInt(ymd[1], 10), month: parseInt(ymd[2], 10) };
  }
  
  // DD-MM-YYYY
  const dmy = str.match(/^\d{1,2}[-/.](\d{1,2})[-/.](\d{4})/);
  if (dmy) {
    return { year: parseInt(dmy[2], 10), month: parseInt(dmy[1], 10) };
  }
  
  const d = new Date(str);
  if (!isNaN(d.getTime())) {
    return { year: d.getFullYear(), month: d.getMonth() + 1 };
  }
  return null;
}

export const MonthlyRevenueChart: React.FC<MonthlyRevenueChartProps> = ({
  orders,
  onOpenNewOrder
}) => {
  const [timeRange, setTimeRange] = useState<3 | 6 | 12>(6);
  const [metricView, setMetricView] = useState<'both' | 'revenue' | 'cash'>('both');
  const [showDataTable, setShowDataTable] = useState<boolean>(false);

  // Compute monthly data for the selected range (past N months ending at current month)
  const monthlyData = useMemo(() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1; // 1-12

    // Build array of month slots in chronological order
    const slots: { year: number; month: number; label: string; fullLabel: string; isCurrent: boolean }[] = [];
    for (let i = timeRange - 1; i >= 0; i--) {
      let m = currentMonth - i;
      let y = currentYear;
      while (m <= 0) {
        m += 12;
        y -= 1;
      }
      const monthName = BENGALI_MONTHS[m - 1];
      const shortName = BENGALI_MONTHS_SHORT[m - 1];
      const yearBengali = toBengaliNumber(y);
      slots.push({
        year: y,
        month: m,
        label: `${shortName} '${toBengaliNumber(String(y).slice(-2))}`,
        fullLabel: `${monthName} ${yearBengali}`,
        isCurrent: y === currentYear && m === currentMonth
      });
    }

    // Filter non-cancelled orders
    const activeOrders = orders.filter((o) => o.orderStatus !== 'cancelled');

    // Group orders into month slots
    let previousMonthRevenue = 0;

    const data = slots.map((slot, index) => {
      const ordersInMonth = activeOrders.filter((o) => {
        const ym = parseYearMonth(o.orderDate || o.createdAt);
        return ym && ym.year === slot.year && ym.month === slot.month;
      });

      const totalRevenue = ordersInMonth.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
      const advanceCollected = ordersInMonth.reduce((sum, o) => sum + (Number(o.advancePaid) || 0), 0);
      // For delivered orders, remaining due is also collected
      const deliveredDues = ordersInMonth
        .filter((o) => o.orderStatus === 'delivered')
        .reduce((sum, o) => sum + (Number(o.dueAmount) || 0), 0);
      const cashCollected = advanceCollected + deliveredDues;

      // Pending due remaining for this month's orders
      const pendingDue = ordersInMonth
        .filter((o) => o.orderStatus !== 'delivered')
        .reduce((sum, o) => sum + (Number(o.dueAmount) || 0), 0);

      // Growth rate compared to previous month in array
      let growthPercent: number | null = null;
      if (index > 0) {
        if (previousMonthRevenue > 0) {
          growthPercent = Math.round(((totalRevenue - previousMonthRevenue) / previousMonthRevenue) * 100);
        } else if (totalRevenue > 0) {
          growthPercent = 100;
        } else {
          growthPercent = 0;
        }
      }
      previousMonthRevenue = totalRevenue;

      return {
        key: `${slot.year}-${String(slot.month).padStart(2, '0')}`,
        year: slot.year,
        month: slot.month,
        label: slot.label,
        fullLabel: slot.fullLabel,
        isCurrent: slot.isCurrent,
        orderCount: ordersInMonth.length,
        totalRevenue,
        cashCollected,
        pendingDue,
        growthPercent
      };
    });

    return data;
  }, [orders, timeRange]);

  // Summary Metrics
  const summary = useMemo(() => {
    const totalRevenue = monthlyData.reduce((sum, m) => sum + m.totalRevenue, 0);
    const totalCash = monthlyData.reduce((sum, m) => sum + m.cashCollected, 0);
    const totalOrders = monthlyData.reduce((sum, m) => sum + m.orderCount, 0);
    const averageRevenue = monthlyData.length > 0 ? Math.round(totalRevenue / monthlyData.length) : 0;

    // Current month (last slot)
    const currentMonthSlot = monthlyData[monthlyData.length - 1];
    // Previous month (second to last slot)
    const prevMonthSlot = monthlyData.length > 1 ? monthlyData[monthlyData.length - 2] : null;

    // Peak month
    let peakMonth = monthlyData[0];
    monthlyData.forEach((m) => {
      if (m.totalRevenue > (peakMonth?.totalRevenue || 0)) {
        peakMonth = m;
      }
    });

    // Current month growth vs prev month
    let currentMonthGrowth: number | null = null;
    if (currentMonthSlot && prevMonthSlot) {
      if (prevMonthSlot.totalRevenue > 0) {
        currentMonthGrowth = Math.round(
          ((currentMonthSlot.totalRevenue - prevMonthSlot.totalRevenue) / prevMonthSlot.totalRevenue) * 100
        );
      } else if (currentMonthSlot.totalRevenue > 0) {
        currentMonthGrowth = 100;
      }
    }

    // Cash collection efficiency %
    const collectionEfficiency = totalRevenue > 0 ? Math.round((totalCash / totalRevenue) * 100) : 0;

    return {
      totalRevenue,
      totalCash,
      totalOrders,
      averageRevenue,
      currentMonthRevenue: currentMonthSlot?.totalRevenue || 0,
      currentMonthGrowth,
      peakMonth: peakMonth && peakMonth.totalRevenue > 0 ? peakMonth : null,
      collectionEfficiency
    };
  }, [monthlyData]);

  // Custom Interactive Tooltip
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-900/95 backdrop-blur-md text-white p-3.5 rounded-2xl shadow-xl border border-slate-700 text-xs min-w-[210px] pointer-events-none z-50">
          <div className="flex items-center justify-between border-b border-slate-700/80 pb-2 mb-2">
            <span className="font-bold text-amber-300 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              <span>{data.fullLabel}</span>
            </span>
            {data.isCurrent && (
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold">
                চলতি মাস
              </span>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-slate-300">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
                <span>মোট আয় (অর্ডার বিল):</span>
              </span>
              <strong className="text-emerald-400 font-mono text-sm">{formatBengaliCurrency(data.totalRevenue)}</strong>
            </div>

            <div className="flex items-center justify-between text-slate-300">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-blue-500 inline-block" />
                <span>নগদ আদায়:</span>
              </span>
              <strong className="text-blue-300 font-mono">{formatBengaliCurrency(data.cashCollected)}</strong>
            </div>

            {data.pendingDue > 0 && (
              <div className="flex items-center justify-between text-slate-300">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-rose-500 inline-block" />
                  <span>বকেয়া পাওনা:</span>
                </span>
                <strong className="text-rose-400 font-mono">{formatBengaliCurrency(data.pendingDue)}</strong>
              </div>
            )}

            <div className="flex items-center justify-between text-slate-400 pt-1 border-t border-slate-800 text-[11px]">
              <span>অর্ডার সম্পন্ন:</span>
              <strong className="text-white font-mono">{toBengaliNumber(data.orderCount)} টি</strong>
            </div>

            {data.growthPercent !== null && (
              <div className="flex items-center justify-between pt-1 border-t border-slate-800 text-[11px]">
                <span className="text-slate-400">গত মাসের চেয়ে প্রবৃদ্ধি:</span>
                <span className={`font-bold flex items-center gap-0.5 ${
                  data.growthPercent > 0 
                    ? 'text-emerald-400' 
                    : data.growthPercent < 0 
                    ? 'text-rose-400' 
                    : 'text-slate-400'
                }`}>
                  {data.growthPercent > 0 && <ArrowUpRight className="w-3 h-3" />}
                  {data.growthPercent < 0 && <ArrowDownRight className="w-3 h-3" />}
                  <span>{data.growthPercent > 0 ? '+' : ''}{toBengaliNumber(data.growthPercent)}%</span>
                </span>
              </div>
            )}
          </div>
        </div>
      );
    }
    return null;
  };

  const hasAnyRevenue = summary.totalRevenue > 0;

  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-sm space-y-5">
      {/* 1. Header Section with Title, Range Switcher & Mode Toggles */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-md shadow-emerald-600/20 shrink-0">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 font-['Hind_Siliguri',sans-serif]">
                মাসিক আয় ও দোকানের প্রবৃদ্ধি চার্ট
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                <span>ব্যবসা প্রবৃদ্ধি</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              গত {toBengaliNumber(timeRange)} মাসের মোট আয়, ক্যাশ আদায় ও ব্যবসায়িক অগ্রগতির ভিজ্যুয়াল চিত্র
            </p>
          </div>
        </div>

        {/* Action Controls: Range Selector & Metric Toggle */}
        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          {/* Time Range Selector */}
          <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200 text-xs font-semibold shadow-2xs">
            <button
              type="button"
              onClick={() => setTimeRange(3)}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                timeRange === 3
                  ? 'bg-white text-emerald-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ৩ মাস
            </button>
            <button
              type="button"
              onClick={() => setTimeRange(6)}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                timeRange === 6
                  ? 'bg-white text-emerald-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ৬ মাস
            </button>
            <button
              type="button"
              onClick={() => setTimeRange(12)}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                timeRange === 12
                  ? 'bg-white text-emerald-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ১ বছর
            </button>
          </div>

          {/* Metric View Switcher */}
          <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200 text-xs font-semibold shadow-2xs">
            <button
              type="button"
              onClick={() => setMetricView('both')}
              className={`px-2.5 py-1.5 rounded-lg transition cursor-pointer ${
                metricView === 'both'
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="মোট আয় ও নগদ আদায় উভয় বার দেখুন"
            >
              উভয়ই
            </button>
            <button
              type="button"
              onClick={() => setMetricView('revenue')}
              className={`px-2.5 py-1.5 rounded-lg transition cursor-pointer ${
                metricView === 'revenue'
                  ? 'bg-white text-emerald-800 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="শুধু মোট অর্ডার আয় দেখুন"
            >
              মোট আয়
            </button>
            <button
              type="button"
              onClick={() => setMetricView('cash')}
              className={`px-2.5 py-1.5 rounded-lg transition cursor-pointer ${
                metricView === 'cash'
                  ? 'bg-white text-blue-800 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="শুধু সংগৃহীত ক্যাশ আদায় দেখুন"
            >
              নগদ আদায়
            </button>
          </div>
        </div>
      </div>

      {/* 2. Key Growth Insight Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        {/* Card 1: Current Month Revenue */}
        <div className="bg-gradient-to-br from-emerald-500/10 via-white to-teal-500/5 border border-emerald-300/80 rounded-2xl p-3.5 flex flex-col justify-between shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-xs font-bold text-emerald-950">চলতি মাসের আয়</span>
            <div className="p-1.5 rounded-lg bg-emerald-600 text-white shadow-2xs">
              <DollarSign className="w-3.5 h-3.5" />
            </div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-black text-emerald-800 font-mono">
              {formatBengaliCurrency(summary.currentMonthRevenue)}
            </div>
            <div className="flex items-center gap-1 mt-1 text-[11px]">
              {summary.currentMonthGrowth !== null ? (
                summary.currentMonthGrowth >= 0 ? (
                  <span className="text-emerald-700 font-bold flex items-center">
                    <ArrowUpRight className="w-3 h-3" />
                    <span>+{toBengaliNumber(summary.currentMonthGrowth)}% প্রবৃদ্ধি</span>
                  </span>
                ) : (
                  <span className="text-rose-700 font-bold flex items-center">
                    <ArrowDownRight className="w-3 h-3" />
                    <span>{toBengaliNumber(summary.currentMonthGrowth)}% হ্রাস</span>
                  </span>
                )
              ) : (
                <span className="text-slate-500">চলতি হিসাব</span>
              )}
            </div>
          </div>
        </div>

        {/* Card 2: Total Period Revenue */}
        <div className="bg-gradient-to-br from-blue-500/10 via-white to-indigo-500/5 border border-blue-300/80 rounded-2xl p-3.5 flex flex-col justify-between shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-xs font-bold text-blue-950">সর্বমোট আয় ({toBengaliNumber(timeRange)} মাস)</span>
            <div className="p-1.5 rounded-lg bg-blue-600 text-white shadow-2xs">
              <Coins className="w-3.5 h-3.5" />
            </div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-black text-blue-900 font-mono">
              {formatBengaliCurrency(summary.totalRevenue)}
            </div>
            <p className="text-[11px] text-blue-700 font-medium mt-1">
              মোট {toBengaliNumber(summary.totalOrders)} টি সফল অর্ডার
            </p>
          </div>
        </div>

        {/* Card 3: Monthly Average Revenue */}
        <div className="bg-gradient-to-br from-amber-500/10 via-white to-yellow-500/5 border border-amber-300/80 rounded-2xl p-3.5 flex flex-col justify-between shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-xs font-bold text-amber-950">মাসিক গড় আয়</span>
            <div className="p-1.5 rounded-lg bg-amber-500 text-slate-950 shadow-2xs">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-black text-amber-900 font-mono">
              {formatBengaliCurrency(summary.averageRevenue)}
            </div>
            <p className="text-[11px] text-amber-800 font-medium mt-1">
              গড় আয় প্রতি মাসে
            </p>
          </div>
        </div>

        {/* Card 4: Peak Revenue Month */}
        <div className="bg-gradient-to-br from-purple-500/10 via-white to-indigo-500/5 border border-purple-300/80 rounded-2xl p-3.5 flex flex-col justify-between shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-xs font-bold text-purple-950">শীর্ষ আয়ের মাস</span>
            <div className="p-1.5 rounded-lg bg-purple-600 text-white shadow-2xs">
              <TrendingUp className="w-3.5 h-3.5" />
            </div>
          </div>
          <div>
            <div className="text-base sm:text-lg font-black text-purple-900 truncate">
              {summary.peakMonth ? summary.peakMonth.fullLabel : 'কোনো ডেটা নেই'}
            </div>
            <p className="text-[11px] text-purple-700 font-bold font-mono mt-1">
              {summary.peakMonth ? formatBengaliCurrency(summary.peakMonth.totalRevenue) : '৳০'}
            </p>
          </div>
        </div>
      </div>

      {/* 3. Recharts Bar Chart Area */}
      <div className="w-full bg-slate-50/70 border border-slate-200/80 rounded-2xl p-3 sm:p-4 relative">
        <div className="h-64 sm:h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={monthlyData}
              margin={{ top: 20, right: 15, left: -10, bottom: 25 }}
            >
              <defs>
                {/* Emerald Gradient for Total Revenue */}
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#059669" stopOpacity={0.95} />
                  <stop offset="100%" stopColor="#10b981" stopOpacity={0.75} />
                </linearGradient>

                {/* Blue Gradient for Cash Collected */}
                <linearGradient id="colorCash" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563eb" stopOpacity={0.95} />
                  <stop offset="100%" stopColor="#60a5fa" stopOpacity={0.75} />
                </linearGradient>

                {/* Active Current Month Highlight */}
                <linearGradient id="colorCurrentRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#047857" stopOpacity={1} />
                  <stop offset="100%" stopColor="#059669" stopOpacity={0.9} />
                </linearGradient>
              </defs>

              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              
              <XAxis
                dataKey="label"
                tick={{ fill: '#334155', fontSize: 11, fontWeight: 600 }}
                tickLine={false}
                axisLine={{ stroke: '#cbd5e1' }}
                interval={0}
              />
              
              <YAxis
                tick={{ fill: '#64748b', fontSize: 10 }}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
                tickFormatter={(val) => {
                  if (val >= 100000) return `৳${toBengaliNumber((val / 100000).toFixed(1))}L`;
                  if (val >= 1000) return `৳${toBengaliNumber((val / 1000).toFixed(0))}k`;
                  return `৳${toBengaliNumber(val)}`;
                }}
              />
              
              <RechartsTooltip content={<CustomTooltip />} />

              {/* Bar 1: Total Revenue (মোট আয়) */}
              {(metricView === 'both' || metricView === 'revenue') && (
                <Bar
                  dataKey="totalRevenue"
                  name="মোট আয় (বিল)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={48}
                >
                  {monthlyData.map((entry, index) => (
                    <Cell
                      key={`cell-rev-${index}`}
                      fill={entry.isCurrent ? 'url(#colorCurrentRevenue)' : 'url(#colorRevenue)'}
                    />
                  ))}
                </Bar>
              )}

              {/* Bar 2: Cash Collected (নগদ আদায়) */}
              {(metricView === 'both' || metricView === 'cash') && (
                <Bar
                  dataKey="cashCollected"
                  name="নগদ আদায়"
                  fill="url(#colorCash)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={48}
                />
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Legend & Summary Row underneath Chart */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 mt-2 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            {(metricView === 'both' || metricView === 'revenue') && (
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-gradient-to-tr from-emerald-600 to-emerald-400 inline-block" />
                <span className="text-slate-700 font-semibold">মোট আয় (অর্ডার মূল্য)</span>
              </div>
            )}
            {(metricView === 'both' || metricView === 'cash') && (
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-gradient-to-tr from-blue-600 to-blue-400 inline-block" />
                <span className="text-slate-700 font-semibold">সংগৃহীত নগদ ক্যাশ</span>
              </div>
            )}
            <div className="flex items-center gap-1.5 text-slate-500 font-medium">
              <span>• ক্যাশ আদায়ের হার:</span>
              <strong className="text-emerald-700 font-bold font-mono">
                {toBengaliNumber(summary.collectionEfficiency)}%
              </strong>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowDataTable(!showDataTable)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-semibold text-xs transition cursor-pointer shadow-2xs"
          >
            <Layers className="w-3.5 h-3.5 text-emerald-600" />
            <span>মাসিক হিসাব বিবরণী</span>
            {showDataTable ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* 4. Expandable Month-by-Month Detailed Growth Table */}
      {showDataTable && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-[11px] font-bold text-slate-600 uppercase border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">মাস</th>
                <th className="py-2.5 px-3 text-center">অর্ডার সংখ্যা</th>
                <th className="py-2.5 px-3 text-right">মোট আয়</th>
                <th className="py-2.5 px-3 text-right">নগদ আদায়</th>
                <th className="py-2.5 px-3 text-right">বকেয়া পাওনা</th>
                <th className="py-2.5 px-3 text-center">মাসিক প্রবৃদ্ধি</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {monthlyData.map((m) => (
                <tr key={m.key} className={`hover:bg-slate-50/80 transition ${m.isCurrent ? 'bg-emerald-50/30' : ''}`}>
                  <td className="py-2.5 px-3 font-bold text-slate-900 flex items-center gap-1.5">
                    <span>{m.fullLabel}</span>
                    {m.isCurrent && (
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 font-bold border border-emerald-200">
                        চলতি
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-800">
                    {toBengaliNumber(m.orderCount)} টি
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-black text-emerald-700">
                    {formatBengaliCurrency(m.totalRevenue)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-blue-700">
                    {formatBengaliCurrency(m.cashCollected)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-rose-600">
                    {m.pendingDue > 0 ? formatBengaliCurrency(m.pendingDue) : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    {m.growthPercent !== null ? (
                      <span className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        m.growthPercent > 0
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : m.growthPercent < 0
                          ? 'bg-rose-100 text-rose-800 border border-rose-200'
                          : 'bg-slate-100 text-slate-600'
                      }`}>
                        {m.growthPercent > 0 && <ArrowUpRight className="w-3 h-3" />}
                        {m.growthPercent < 0 && <ArrowDownRight className="w-3 h-3" />}
                        <span>{m.growthPercent > 0 ? '+' : ''}{toBengaliNumber(m.growthPercent)}%</span>
                      </span>
                    ) : (
                      <span className="text-slate-400 font-mono">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 5. Business Growth Insight Callout Banner */}
      <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-blue-50 border border-emerald-200/80 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-emerald-600 text-white shadow-2xs shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div>
            <p className="font-bold text-slate-900">
              দোকানের প্রবৃদ্ধি পর্যবেক্ষণ রিপোর্ট:
            </p>
            <p className="text-slate-600 mt-0.5">
              {hasAnyRevenue ? (
                <>
                  বিগত {toBengaliNumber(timeRange)} মাসে মোট <strong>{toBengaliNumber(summary.totalOrders)}টি অর্ডারে</strong> {formatBengaliCurrency(summary.totalRevenue)} মূল্যের কাজ সম্পন্ন হয়েছে। নগদ আদায়ের হার <strong>{toBengaliNumber(summary.collectionEfficiency)}%</strong>।
                </>
              ) : (
                <>
                  নতুন কাস্টমার ও পোশাক অর্ডার যুক্ত করলে স্বয়ংক্রিয়ভাবে বিগত মাসসমূহের আয়ের বার চার্ট ও প্রবৃদ্ধি আপডেট হবে।
                </>
              )}
            </p>
          </div>
        </div>

        {onOpenNewOrder && (
          <button
            onClick={onOpenNewOrder}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition shadow-xs cursor-pointer text-xs whitespace-nowrap self-start sm:self-auto flex items-center gap-1.5"
          >
            <span>নতুন অর্ডার গ্রহণ করুন</span>
          </button>
        )}
      </div>
    </div>
  );
};
