import React, { useMemo, useState } from 'react';
import { Order } from '../types';
import { 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  Tooltip, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid 
} from 'recharts';
import { 
  CheckCircle2, 
  Clock, 
  PackageCheck, 
  AlertCircle, 
  ArrowRight, 
  PieChart as PieIcon, 
  BarChart2, 
  Database,
  RefreshCw,
  TrendingUp,
  Scissors
} from 'lucide-react';

interface OrderProgressSummaryProps {
  orders: Order[];
  onNavigateToTab?: (tab: 'dashboard' | 'orders' | 'karigor' | 'pricing' | 'backup') => void;
}

type ChartViewMode = 'ratio_donut' | 'workflow_bar';

export const OrderProgressSummary: React.FC<OrderProgressSummaryProps> = ({
  orders,
  onNavigateToTab,
}) => {
  const [viewMode, setViewMode] = useState<ChartViewMode>('ratio_donut');

  // Dynamic statistics calculated directly from the orders array (sourced from IndexedDB)
  const stats = useMemo(() => {
    const totalOrders = orders.length;
    const cancelled = orders.filter((o) => o.orderStatus === 'cancelled');
    const validOrders = orders.filter((o) => o.orderStatus !== 'cancelled');
    const activeTotal = validOrders.length;

    const completed = validOrders.filter((o) => o.orderStatus === 'delivered');
    const pending = validOrders.filter((o) => o.orderStatus !== 'delivered');

    // Sub-stages of pending
    const ready = validOrders.filter((o) => o.orderStatus === 'ready');
    const sewing = validOrders.filter((o) => o.orderStatus === 'sewing');
    const cutting = validOrders.filter((o) => o.orderStatus === 'cutting');
    const received = validOrders.filter((o) => o.orderStatus === 'received');

    const completedCount = completed.length;
    const pendingCount = pending.length;

    const completedPct = activeTotal > 0 ? Math.round((completedCount / activeTotal) * 100) : 0;
    const pendingPct = activeTotal > 0 ? 100 - completedPct : 0;

    const readyPct = activeTotal > 0 ? (ready.length / activeTotal) * 100 : 0;
    const inProductionCount = sewing.length + cutting.length;
    const inProductionPct = activeTotal > 0 ? (inProductionCount / activeTotal) * 100 : 0;
    const receivedPct = activeTotal > 0 ? (received.length / activeTotal) * 100 : 0;

    // Ratio calculation (e.g. 3 : 1)
    let ratioText = '০ : ০';
    if (activeTotal > 0) {
      if (pendingCount === 0) {
        ratioText = 'সম্পূর্ণ সম্পন্ন (১০০%)';
      } else if (completedCount === 0) {
        ratioText = 'সবগুলো পেন্ডিং (০%)';
      } else {
        const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
        const divisor = gcd(completedCount, pendingCount);
        ratioText = `${completedCount / divisor} : ${pendingCount / divisor}`;
      }
    }

    return {
      totalOrders,
      activeTotal,
      cancelledCount: cancelled.length,
      completedCount,
      pendingCount,
      completedPct,
      pendingPct,
      readyCount: ready.length,
      readyPct,
      sewingCount: sewing.length,
      cuttingCount: cutting.length,
      inProductionCount,
      inProductionPct,
      receivedCount: received.length,
      receivedPct,
      ratioText,
    };
  }, [orders]);

  // Data for Recharts Donut Ratio Chart
  const ratioChartData = useMemo(() => {
    if (stats.activeTotal === 0) {
      return [
        { name: 'কোনো সক্রিয় অর্ডার নেই', value: 1, color: '#e2e8f0', percentage: 0, desc: 'নতুন অর্ডার তৈরি করুন' }
      ];
    }
    return [
      {
        name: 'ডেলিভারি সম্পন্ন (Completed)',
        value: stats.completedCount,
        color: '#10b981', // Emerald 500
        percentage: stats.completedPct,
        desc: 'কাস্টমারকে পোশাক সফলভাবে ডেলিভারি ও হিসাব শেষ',
      },
      {
        name: 'পেন্ডিং / চলমান (Pending)',
        value: stats.pendingCount,
        color: '#f59e0b', // Amber 500
        percentage: stats.pendingPct,
        desc: 'দোকানে তৈরি বা ডেলিভারির অপেক্ষাধীন রয়েছে',
      },
    ].filter((item) => item.value > 0);
  }, [stats]);

  // Data for Recharts Workflow Bar Chart
  const workflowBarData = useMemo(() => {
    return [
      {
        stage: 'সম্পন্ন',
        fullName: 'ডেলিভারি সম্পন্ন',
        count: stats.completedCount,
        color: '#10b981',
        pct: stats.completedPct,
        desc: 'কাস্টমারকে ডেলিভারি সম্পন্ন'
      },
      {
        stage: 'রেডি',
        fullName: 'ডেলিভারি প্রস্তুত',
        count: stats.readyCount,
        color: '#0d9488',
        pct: stats.activeTotal > 0 ? Math.round((stats.readyCount / stats.activeTotal) * 100) : 0,
        desc: 'পোশাক রেডি, কাস্টমার নেওয়ার অপেক্ষায়'
      },
      {
        stage: 'সেলাই',
        fullName: 'সেলাই রানিং',
        count: stats.sewingCount,
        color: '#6366f1',
        pct: stats.activeTotal > 0 ? Math.round((stats.sewingCount / stats.activeTotal) * 100) : 0,
        desc: 'কারিগরদের সেলাই মেশিনে চলমান'
      },
      {
        stage: 'কাটিং',
        fullName: 'কাটিং রানিং',
        count: stats.cuttingCount,
        color: '#8b5cf6',
        pct: stats.activeTotal > 0 ? Math.round((stats.cuttingCount / stats.activeTotal) * 100) : 0,
        desc: 'মাস্টার কাটিং করছেন'
      },
      {
        stage: 'নতুন গ্রহণ',
        fullName: 'নতুন অর্ডার গ্রহণ',
        count: stats.receivedCount,
        color: '#3b82f6',
        pct: stats.activeTotal > 0 ? Math.round((stats.receivedCount / stats.activeTotal) * 100) : 0,
        desc: 'অর্ডার এন্ট্রি সম্পন্ন, কাটিং অপেক্ষায়'
      },
    ];
  }, [stats]);

  // Custom Tooltip for Recharts
  const CustomPieTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-900 text-white text-xs px-3 py-2.5 rounded-xl shadow-xl border border-slate-700/80 pointer-events-none z-50 min-w-[200px]">
          <div className="font-bold flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: data.color }} />
            <span className="text-slate-100">{data.name}</span>
          </div>
          <div className="flex items-center justify-between text-slate-300 py-0.5 border-t border-slate-800 mt-1 pt-1">
            <span>অর্ডার সংখ্যা:</span>
            <strong className="text-white font-mono font-bold text-sm">{data.value} টি</strong>
          </div>
          {stats.activeTotal > 0 && (
            <div className="flex items-center justify-between text-slate-300 py-0.5">
              <span>অনুপাত হার:</span>
              <strong className="text-amber-400 font-mono font-bold">{data.percentage}%</strong>
            </div>
          )}
          {data.desc && (
            <div className="text-[11px] text-slate-400 mt-1 leading-relaxed border-t border-slate-800/80 pt-1">
              {data.desc}
            </div>
          )}
        </div>
      );
    }
    return null;
  };

  const CustomBarTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-900 text-white text-xs px-3 py-2.5 rounded-xl shadow-xl border border-slate-700/80 pointer-events-none z-50 min-w-[210px]">
          <div className="font-bold flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: data.color }} />
            <span className="text-slate-100">{data.fullName}</span>
          </div>
          <div className="flex items-center justify-between text-slate-300 py-0.5 border-t border-slate-800 mt-1 pt-1">
            <span>পোশাক সংখ্যা:</span>
            <strong className="text-white font-mono font-bold text-sm">{data.count} টি</strong>
          </div>
          <div className="flex items-center justify-between text-slate-300 py-0.5">
            <span>মোটের ওপর অংশ:</span>
            <strong className="text-emerald-400 font-mono font-bold">{data.pct}%</strong>
          </div>
          <div className="text-[11px] text-slate-400 mt-1 leading-relaxed border-t border-slate-800/80 pt-1">
            {data.desc}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-gradient-to-b from-white via-white to-teal-50/20 border border-slate-200/90 rounded-3xl p-5 sm:p-6 shadow-sm hover:shadow-md transition-shadow">
      {/* Header with Title, Mode Switcher, and IndexedDB Sync status */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="p-2 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-600 text-white shadow-xs shadow-emerald-600/30">
              <PackageCheck className="w-4 h-4" />
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 font-['Hind_Siliguri',sans-serif]">
              অর্ডার অগ্রগতি ও সম্পন্ন বনাম পেন্ডিং অনুপাত চার্ট
            </h2>
            <span 
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100/80 text-emerald-900 border border-emerald-300/80 text-[11px] font-bold shadow-2xs"
              title="এই চার্টটি ব্রাউজারের IndexedDB ডেটাবেসের সাথে রিয়েলটাইমে সংযুক্ত ও স্বয়ংক্রিয়ভাবে আপডেট হয়"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <Database className="w-3 h-3 text-emerald-600" />
              <span>IndexedDB লাইভ সিঙ্ক</span>
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            দোকানের মোট চলমান ও সম্পন্ন পোশাক অর্ডারের ভিজ্যুয়াল অনুপাত (Completed vs. Pending Ratio)
          </p>
        </div>

        {/* Action Controls & Chart View Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center p-1 bg-slate-100/90 rounded-xl border border-slate-200 text-xs font-semibold shadow-2xs">
            <button
              id="btn-chart-mode-donut"
              onClick={() => setViewMode('ratio_donut')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                viewMode === 'ratio_donut'
                  ? 'bg-white text-emerald-950 shadow-xs font-bold border border-slate-200/60'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <PieIcon className="w-3.5 h-3.5 text-emerald-600" />
              <span>অনুপাত ডোনাট চার্ট</span>
            </button>
            <button
              id="btn-chart-mode-bar"
              onClick={() => setViewMode('workflow_bar')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                viewMode === 'workflow_bar'
                  ? 'bg-white text-blue-950 shadow-xs font-bold border border-slate-200/60'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BarChart2 className="w-3.5 h-3.5 text-blue-600" />
              <span>ধাপভিত্তিক বার চার্ট</span>
            </button>
          </div>

          {onNavigateToTab && (
            <button
              id="btn-progress-view-all-orders"
              onClick={() => onNavigateToTab('orders')}
              className="flex items-center gap-1.5 text-xs font-bold text-teal-800 hover:text-teal-900 bg-teal-50 hover:bg-teal-100/80 px-3.5 py-2 rounded-xl border border-teal-200 transition-all cursor-pointer shadow-2xs hover:shadow-xs"
            >
              <span>সকল অর্ডার শিট</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area: Recharts Chart + Metric Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center pt-5">
        {/* Chart Column (5 cols on lg) */}
        <div className="lg:col-span-5 bg-gradient-to-b from-slate-50/70 to-slate-50/30 p-4 rounded-2xl border border-slate-200/80 flex flex-col items-center justify-center relative min-h-[260px]">
          {viewMode === 'ratio_donut' ? (
            <div className="w-full flex flex-col items-center">
              <div className="relative w-full h-52 flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Tooltip content={<CustomPieTooltip />} />
                    <Pie
                      data={ratioChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={88}
                      paddingAngle={stats.activeTotal > 0 && stats.completedCount > 0 && stats.pendingCount > 0 ? 4 : 0}
                      dataKey="value"
                      stroke="#ffffff"
                      strokeWidth={2}
                      animationDuration={800}
                    >
                      {ratioChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>

                {/* Center Badge inside the Donut */}
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center select-none pointer-events-none">
                  <span className="text-2xl font-black text-slate-900 tracking-tight leading-none font-mono">
                    {stats.completedPct}%
                  </span>
                  <span className="text-[11px] font-bold text-emerald-700 mt-1">
                    সম্পন্ন হার
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    ({stats.completedCount}/{stats.activeTotal})
                  </span>
                </div>
              </div>

              {/* Chart Legend & Ratio Callout */}
              <div className="flex flex-wrap items-center justify-center gap-4 text-xs mt-1 w-full pt-2 border-t border-slate-200/60">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-emerald-500 shrink-0" />
                  <span className="text-slate-700 font-medium">সম্পন্ন ({stats.completedCount} টি • {stats.completedPct}%)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-amber-500 shrink-0" />
                  <span className="text-slate-700 font-medium">পেন্ডিং ({stats.pendingCount} টি • {stats.pendingPct}%)</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="w-full flex flex-col items-center">
              <div className="w-full h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={workflowBarData} margin={{ top: 12, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis 
                      dataKey="stage" 
                      tick={{ fontSize: 11, fill: '#475569', fontWeight: 600 }}
                      axisLine={{ stroke: '#cbd5e1' }}
                      tickLine={false}
                    />
                    <YAxis 
                      allowDecimals={false}
                      tick={{ fontSize: 10, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<CustomBarTooltip />} />
                    <Bar 
                      dataKey="count" 
                      radius={[6, 6, 0, 0]}
                      animationDuration={800}
                    >
                      {workflowBarData.map((entry, index) => (
                        <Cell key={`bar-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="text-[11px] text-slate-500 text-center mt-1 w-full pt-2 border-t border-slate-200/60">
                প্রতিটি ধাপে কতটি পোশাকের কাজ চলছে তার চিত্র (Live Status)
              </div>
            </div>
          )}
        </div>

        {/* Right Info & Summary Breakdown (7 cols on lg) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Key Ratio Cards Row */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {/* Card 1: Ratio Banner */}
            <div className="bg-gradient-to-br from-slate-50 via-white to-slate-100/70 border border-slate-200/90 rounded-2xl p-3.5 shadow-2xs hover:shadow-xs transition">
              <span className="text-[11px] font-bold text-slate-600 block">অনুপাত (Ratio)</span>
              <div className="text-xl font-black text-slate-900 font-mono mt-0.5 tracking-tight">
                {stats.ratioText}
              </div>
              <span className="text-[10px] text-slate-500 font-semibold block mt-1">
                সম্পন্ন : পেন্ডিং অনুপাত
              </span>
            </div>

            {/* Card 2: Completed Orders */}
            <div className="bg-gradient-to-br from-emerald-500/10 via-white to-teal-500/10 border border-emerald-300 rounded-2xl p-3.5 shadow-2xs hover:shadow-xs transition">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-emerald-950 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> সম্পন্ন
                </span>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-500 text-white shadow-2xs">
                  {stats.completedPct}%
                </span>
              </div>
              <div className="text-2xl font-black text-emerald-800 font-mono mt-1">
                {stats.completedCount} <span className="text-xs font-bold text-emerald-600">টি</span>
              </div>
              <span className="text-[10px] text-emerald-700 font-medium block mt-0.5">কাস্টমার ডেলিভারি সম্পন্ন</span>
            </div>

            {/* Card 3: Pending Orders */}
            <div className="bg-gradient-to-br from-amber-500/10 via-white to-yellow-500/10 border border-amber-300 rounded-2xl p-3.5 col-span-2 sm:col-span-1 shadow-2xs hover:shadow-xs transition">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-amber-950 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-600" /> পেন্ডিং
                </span>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 shadow-2xs">
                  {stats.pendingPct}%
                </span>
              </div>
              <div className="text-2xl font-black text-amber-900 font-mono mt-1">
                {stats.pendingCount} <span className="text-xs font-bold text-amber-700">টি</span>
              </div>
              <span className="text-[10px] text-amber-800 font-medium block mt-0.5">দোকানে কাটিং/সেলাই/রেডি</span>
            </div>
          </div>

          {/* Detailed Workflow Lifecycle Progress Bar */}
          <div className="space-y-1.5 bg-slate-50/50 p-3.5 rounded-xl border border-slate-200/70">
            <div className="flex justify-between items-center text-xs font-semibold">
              <span className="text-slate-700 flex items-center gap-1.5 font-['Hind_Siliguri',sans-serif]">
                <TrendingUp className="w-3.5 h-3.5 text-blue-600" />
                অর্ডার লাইফসাইকেল ট্র্যাকিং বার
              </span>
              <span className="text-slate-500 font-mono text-[11px]">
                মোট সক্রিয়: <strong className="text-slate-800">{stats.activeTotal}</strong> টি
              </span>
            </div>

            {/* Segmented Bar */}
            <div className="w-full h-3.5 bg-slate-200/80 rounded-full overflow-hidden flex p-0.5 border border-slate-200 shadow-inner">
              {stats.completedPct > 0 && (
                <div
                  style={{ width: `${stats.completedPct}%` }}
                  className="h-full bg-emerald-500 hover:bg-emerald-600 transition-all duration-500 rounded-l-full relative cursor-pointer"
                  title={`ডেলিভারি সম্পন্ন: ${stats.completedCount} টি (${stats.completedPct}%)`}
                />
              )}
              {stats.readyPct > 0 && (
                <div
                  style={{ width: `${stats.readyPct}%` }}
                  className="h-full bg-teal-400 hover:bg-teal-500 transition-all duration-500 relative cursor-pointer"
                  title={`ডেলিভারি প্রস্তুত (Ready): ${stats.readyCount} টি`}
                />
              )}
              {stats.inProductionPct > 0 && (
                <div
                  style={{ width: `${stats.inProductionPct}%` }}
                  className="h-full bg-indigo-500 hover:bg-indigo-600 transition-all duration-500 relative cursor-pointer"
                  title={`কারিগরদের টেবিলে: ${stats.inProductionCount} টি`}
                />
              )}
              {stats.receivedPct > 0 && (
                <div
                  style={{ width: `${stats.receivedPct}%` }}
                  className="h-full bg-blue-400 hover:bg-blue-500 transition-all duration-500 rounded-r-full relative cursor-pointer"
                  title={`নতুন গ্রহণ: ${stats.receivedCount} টি`}
                />
              )}
            </div>

            {/* Sub-stage Legend Pills */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
              <div className="flex items-center gap-1.5 text-xs text-slate-700 bg-white px-2 py-1.5 rounded-lg border border-slate-200/80">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                <div className="truncate">
                  <span className="text-[10px] text-slate-500 block">সম্পন্ন</span>
                  <strong className="text-xs font-mono">{stats.completedCount}</strong> টি
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-700 bg-white px-2 py-1.5 rounded-lg border border-slate-200/80">
                <span className="w-2.5 h-2.5 rounded-full bg-teal-400 shrink-0" />
                <div className="truncate">
                  <span className="text-[10px] text-slate-500 block">রেডি</span>
                  <strong className="text-xs font-mono">{stats.readyCount}</strong> টি
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-700 bg-white px-2 py-1.5 rounded-lg border border-slate-200/80">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 shrink-0" />
                <div className="truncate">
                  <span className="text-[10px] text-slate-500 block">সেলাই/কাটিং</span>
                  <strong className="text-xs font-mono">{stats.inProductionCount}</strong> টি
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-700 bg-white px-2 py-1.5 rounded-lg border border-slate-200/80">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-400 shrink-0" />
                <div className="truncate">
                  <span className="text-[10px] text-slate-500 block">নতুন গ্রহণ</span>
                  <strong className="text-xs font-mono">{stats.receivedCount}</strong> টি
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
