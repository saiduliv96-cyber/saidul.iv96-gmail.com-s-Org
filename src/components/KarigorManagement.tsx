import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Karigor, Order, KarigorPayment, AppSettings } from '../types';
import { formatDisplayDate } from '../utils/dateFormatter';
import { 
  Scissors, 
  Phone, 
  Plus, 
  DollarSign, 
  CheckCircle, 
  Clock, 
  UserPlus, 
  Briefcase, 
  Wallet, 
  AlertCircle,
  X,
  FileCheck,
  Printer,
  Calendar,
  Search,
  Filter,
  History,
  TrendingUp,
  Receipt,
  Eye,
  CheckCircle2,
  ChevronDown,
  Pencil,
  Lock,
  Unlock,
  Archive,
  ShieldCheck,
  AlertTriangle,
  Info,
  Trash2,
  CheckSquare
} from 'lucide-react';
import { KarigorBillPrintModal, KarigorWorkItem } from './KarigorBillPrintModal';
import { getLocalKarigorPayments, saveLocalKarigorPayments } from '../utils/storage';
import { SearchFieldType, normalizeSearchDigits } from '../utils/searchHelper';
import { calculateKarigorWage, getDressLabelWithCustom, toBanglaNum } from '../utils/karigorWageCalculator';

interface KarigorManagementProps {
  karigors: Karigor[];
  orders: Order[];
  payments?: KarigorPayment[];
  settings?: AppSettings;
  onSaveKarigors: (karigors: Karigor[]) => void;
  onSavePayments?: (payments: KarigorPayment[]) => void;
  onAssignOrderItemsToKarigor?: (orderId: string, itemIds: string[], karigorId: string, workDate: string) => void;
  onUpdateOrderStatus: (orderId: string, status: Order['orderStatus']) => void;
}

const getBalanceInfo = (earned: number, paid: number) => {
  const net = earned - paid;
  return {
    net,
    absAmount: Math.abs(net),
    direction: net > 0 ? ('karigor_pabe' as const) : net < 0 ? ('mahajan_pabe' as const) : ('equal' as const),
    label: net > 0 ? 'কারিগর পাবে' : net < 0 ? 'মহাজন পাবে' : 'হিসাব সমান',
  };
};

export const KarigorManagement: React.FC<KarigorManagementProps> = ({
  karigors,
  orders,
  payments: propPayments,
  settings,
  onSaveKarigors,
  onSavePayments,
  onAssignOrderItemsToKarigor,
  onUpdateOrderStatus,
}) => {
  const [internalPayments, setInternalPayments] = useState<KarigorPayment[]>(() => getLocalKarigorPayments());
  const payments = propPayments !== undefined ? propPayments : internalPayments;

  const updatePayments = (next: KarigorPayment[]) => {
    setInternalPayments(next);
    if (onSavePayments) {
      onSavePayments(next);
    }
    saveLocalKarigorPayments(next);
  };

  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printInitialPeriod, setPrintInitialPeriod] = useState<string>('week');
  const [showCloseLedgerModal, setShowCloseLedgerModal] = useState(false);
  const [showSettlementSummaryModal, setShowSettlementSummaryModal] = useState(false);
  const [selectedKarigor, setSelectedKarigor] = useState<Karigor | null>(null);

  // Quick Order Assignment & Inline Payment states inside Karigor List
  const [activeOrderEntryKarigorId, setActiveOrderEntryKarigorId] = useState<string | null>(null);
  const [quickOrderTokenByKarigor, setQuickOrderTokenByKarigor] = useState<Record<string, string>>({});
  const [quickWorkDate, setQuickWorkDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [quickSelectedItemIds, setQuickSelectedItemIds] = useState<string[]>([]);
  const [quickAssignFeedback, setQuickAssignFeedback] = useState<{
    karigorId: string;
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Filter states for Work History & Billing
  const [selectedFilterKarigorId, setSelectedFilterKarigorId] = useState<string>('all');
  const [periodFilter, setPeriodFilter] = useState<string>('all'); // all, week, month, last_month, year, custom
  const [customStartDate, setCustomStartDate] = useState<string>('');
  const [customEndDate, setCustomEndDate] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchField, setSearchField] = useState<SearchFieldType | 'karigor'>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all'); // all, pending, completed

  // Karigor Profile Cards Status Filter
  const [cardStatusFilter, setCardStatusFilter] = useState<'all' | 'active' | 'closed'>('all');

  // Active view tab in Karigor management
  const [managementTab, setManagementTab] = useState<'work_history' | 'cards' | 'payments' | 'running_production'>('work_history');

  // New Karigor Form State
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('পাঞ্জাবি কারিগর');
  const [ratePerPiece, setRatePerPiece] = useState<number>(250);
  const [notes, setNotes] = useState('');

  // Edit Karigor Form State
  const [editId, setEditId] = useState('');
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editRole, setEditRole] = useState('পাঞ্জাবি কারিগর');
  const [editRatePerPiece, setEditRatePerPiece] = useState<number>(250);
  const [editNotes, setEditNotes] = useState('');

  // Close Ledger & Settlement Form State
  const [closureDate, setClosureDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [closureReason, setClosureReason] = useState<string>('কাজ ছেড়ে চলে গেছেন');
  const [closureCustomReason, setClosureCustomReason] = useState<string>('');
  const [settleRemainingBalanceOnClose, setSettleRemainingBalanceOnClose] = useState<boolean>(true);
  const [closurePaymentMethod, setClosurePaymentMethod] = useState<'cash' | 'bkash' | 'nagad' | 'bank'>('cash');
  const [closureNotes, setClosureNotes] = useState('');

  // Payment Form State
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentDate, setPaymentDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'bkash' | 'nagad' | 'bank'>('cash');
  const [paymentPeriod, setPaymentPeriod] = useState<string>('সাপ্তাহিক মজুরি হিসাব');
  const [paymentNote, setPaymentNote] = useState('');
  const [paymentFormError, setPaymentFormError] = useState<string | null>(null);

  // Extract all individual work items from all orders with assigned Karigor + Condition Wages
  const allWorkItems = useMemo(() => {
    const list: (KarigorWorkItem & { karigorId: string; karigorName: string })[] = [];

    orders.forEach((order) => {
      order.items?.forEach((item) => {
        const kId = item.assignedKarigorId || order.assignedKarigorId;
        const kName = item.assignedKarigorName || order.assignedKarigorName || 'অনির্ধারিত কারিগর';

        if (kId) {
          const conditionCalc = calculateKarigorWage(item.dressType, item.styleDetails, settings);
          const rate =
            item.karigorWage && item.karigorWage > 0
              ? item.karigorWage
              : conditionCalc.totalWage > 0
              ? conditionCalc.totalWage
              : 185;
          const qty = item.quantity || 1;
          const dressLabel = getDressLabelWithCustom(item.dressType, settings);
          const workDate = item.karigorWorkDate || order.orderDate;
          const conditionDesigns = conditionCalc.designBreakdown;
          const conditionDesignsText = conditionDesigns
            .map((d) => `${d.label} (+৳${toBanglaNum(d.amount)})`)
            .join(', ');

          list.push({
            orderId: order.id,
            tokenNo: order.tokenNo,
            orderDate: order.orderDate,
            workDate,
            deliveryDate: order.deliveryDate,
            customerName: order.customerName,
            customerPhone: order.customerPhone,
            itemId: item.id,
            title: item.title,
            dressType: item.dressType,
            dressLabel,
            conditionDesigns,
            conditionDesignsText,
            quantity: qty,
            karigorWage: rate,
            totalWage: rate * qty,
            status: order.orderStatus,
            karigorId: kId,
            karigorName: kName,
          });
        }
      });
    });

    return list;
  }, [orders, settings]);

  // Compute live dynamic stats for each karigor (supports positive "কারিগর পাবে" & negative "মহাজন পাবে")
  const karigorStatsMap = useMemo(() => {
    const stats: Record<string, {
      activePieces: number;
      completedPieces: number;
      totalEarned: number;
      totalPaid: number;
      dueBalance: number;
      netBalance: number;
      balanceLabel: string;
      absBalance: number;
    }> = {};

    karigors.forEach((k) => {
      stats[k.id] = {
        activePieces: 0,
        completedPieces: 0,
        totalEarned: 0,
        totalPaid: 0,
        dueBalance: 0,
        netBalance: 0,
        balanceLabel: 'হিসাব সমান',
        absBalance: 0,
      };
    });

    // Sum earnings and piece counts from workItems
    allWorkItems.forEach((w) => {
      if (!stats[w.karigorId]) {
        stats[w.karigorId] = {
          activePieces: 0,
          completedPieces: 0,
          totalEarned: 0,
          totalPaid: 0,
          dueBalance: 0,
          netBalance: 0,
          balanceLabel: 'হিসাব সমান',
          absBalance: 0,
        };
      }
      stats[w.karigorId].totalEarned += w.totalWage;
      if (w.status === 'ready' || w.status === 'delivered') {
        stats[w.karigorId].completedPieces += w.quantity;
      } else {
        stats[w.karigorId].activePieces += w.quantity;
      }
    });

    // Sum payments
    payments.forEach((p) => {
      if (stats[p.karigorId]) {
        stats[p.karigorId].totalPaid += p.amount;
      }
    });

    // Calculate signed balance & direction
    Object.keys(stats).forEach((kid) => {
      const info = getBalanceInfo(stats[kid].totalEarned, stats[kid].totalPaid);
      stats[kid].dueBalance = Math.max(0, info.net);
      stats[kid].netBalance = info.net;
      stats[kid].balanceLabel = info.label;
      stats[kid].absBalance = info.absAmount;
    });

    return stats;
  }, [karigors, allWorkItems, payments]);

  // Date period helper
  const isDateInPeriod = (dateStr: string, period: string, start?: string, end?: string): boolean => {
    if (period === 'all') return true;
    if (!dateStr) return false;
    const clean = dateStr.slice(0, 10);
    const itemDate = new Date(`${clean}T00:00:00`);
    if (Number.isNaN(itemDate.getTime())) return false;
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (period === 'week') {
      const weekAgo = new Date(todayStart);
      weekAgo.setDate(weekAgo.getDate() - 6);
      return itemDate >= weekAgo && itemDate <= todayStart;
    }
    if (period === 'month') {
      return itemDate.getFullYear() === now.getFullYear() && itemDate.getMonth() === now.getMonth();
    }
    if (period === 'last_month') {
      const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      return itemDate.getFullYear() === lastMonthDate.getFullYear() && itemDate.getMonth() === lastMonthDate.getMonth();
    }
    if (period === 'year') {
      return itemDate.getFullYear() === now.getFullYear();
    }
    if (period === 'custom') {
      if (start && clean < start) return false;
      if (end && clean > end) return false;
      return true;
    }
    return true;
  };

  // Filtered work history items for reporting (filtered by workDate || orderDate)
  const filteredWorkItems = useMemo(() => {
    return allWorkItems.filter((item) => {
      if (selectedFilterKarigorId !== 'all' && item.karigorId !== selectedFilterKarigorId) {
        return false;
      }

      if (!isDateInPeriod(item.workDate || item.orderDate, periodFilter, customStartDate, customEndDate)) {
        return false;
      }

      if (statusFilter === 'pending' && (item.status === 'ready' || item.status === 'delivered')) {
        return false;
      }
      if (statusFilter === 'completed' && (item.status === 'cutting' || item.status === 'sewing')) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const qNorm = normalizeSearchDigits(q);
        const cleanOrder = qNorm.replace(/^[#№\s]+/, '');
        const phoneNorm = normalizeSearchDigits(item.customerPhone || '').replace(/[\s\-+]/g, '');
        const qPhone = qNorm.replace(/[\s\-+]/g, '');

        const matchToken = !!cleanOrder && item.tokenNo.toString().includes(cleanOrder);
        const matchCustomer = item.customerName.toLowerCase().includes(q);
        const matchPhone = !!qPhone && phoneNorm.includes(qPhone);
        const matchTitle = (item.dressLabel || item.title).toLowerCase().includes(q) || item.title.toLowerCase().includes(q);
        const matchKarigor = item.karigorName.toLowerCase().includes(q);

        if (searchField === 'phone') return matchPhone;
        if (searchField === 'name') return matchCustomer;
        if (searchField === 'orderNo') return matchToken;
        if (searchField === 'karigor') return matchKarigor;
        return matchToken || matchCustomer || matchPhone || matchTitle || matchKarigor;
      }

      return true;
    });
  }, [allWorkItems, selectedFilterKarigorId, periodFilter, customStartDate, customEndDate, statusFilter, searchQuery, searchField]);

  // Filtered payments for reporting
  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      if (selectedFilterKarigorId !== 'all' && p.karigorId !== selectedFilterKarigorId) {
        return false;
      }
      if (!isDateInPeriod(p.paymentDate, periodFilter, customStartDate, customEndDate)) {
        return false;
      }
      return true;
    });
  }, [payments, selectedFilterKarigorId, periodFilter, customStartDate, customEndDate]);

  // Aggregate totals for the current filtered view
  const aggregateReport = useMemo(() => {
    const totalPieces = filteredWorkItems.reduce((sum, item) => sum + item.quantity, 0);
    const totalEarned = filteredWorkItems.reduce((sum, item) => sum + item.totalWage, 0);
    const totalPaid = filteredPayments.reduce((sum, p) => sum + p.amount, 0);
    const bal = getBalanceInfo(totalEarned, totalPaid);

    return {
      totalPieces,
      totalEarned,
      totalPaid,
      due: Math.max(0, bal.net),
      net: bal.net,
      absBalance: bal.absAmount,
      balanceLabel: bal.label,
      balanceDirection: bal.direction,
    };
  }, [filteredWorkItems, filteredPayments]);

  // Add Karigor
  const handleAddKarigor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      alert('অনুগ্রহ করে কারিগরের নাম ও ফোন নম্বর লিখুন।');
      return;
    }

    const newKarigor: Karigor = {
      id: `KG-${Date.now().toString().slice(-4)}`,
      name: name.trim(),
      phone: phone.trim(),
      role: role.trim(),
      ratePerPiece: Number(ratePerPiece) || 250,
      activePieces: 0,
      completedPieces: 0,
      totalEarned: 0,
      totalPaid: 0,
      dueBalance: 0,
      notes: notes.trim() || undefined,
      isActive: true,
      status: 'active',
    };

    const updated = [...karigors, newKarigor];
    onSaveKarigors(updated);
    setShowAddModal(false);
    setName('');
    setPhone('');
    setNotes('');
  };

  // Open Edit Karigor Modal
  const handleOpenEditKarigor = (karigor: Karigor) => {
    setEditId(karigor.id);
    setEditName(karigor.name);
    setEditPhone(karigor.phone);
    setEditRole(karigor.role);
    setEditRatePerPiece(karigor.ratePerPiece);
    setEditNotes(karigor.notes || '');
    setShowEditModal(true);
  };

  // Save Edited Karigor
  const handleSaveEditKarigor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim() || !editPhone.trim()) {
      alert('অনুগ্রহ করে কারিগরের নাম ও ফোন নম্বর লিখুন।');
      return;
    }

    const updatedKarigors = karigors.map((k) => {
      if (k.id === editId) {
        return {
          ...k,
          name: editName.trim(),
          phone: editPhone.trim(),
          role: editRole.trim(),
          ratePerPiece: Number(editRatePerPiece) || 0,
          notes: editNotes.trim() || undefined,
        };
      }
      return k;
    });

    onSaveKarigors(updatedKarigors);
    setShowEditModal(false);
    setEditId('');
  };

  // Delete Karigor
  const handleDeleteKarigor = (id: string, karigorName: string) => {
    const curStats = karigorStatsMap[id];
    if (curStats && curStats.activePieces > 0) {
      alert(`সতর্কতা: "${karigorName}"-এর টেবিলে এখনো ${curStats.activePieces} টি রানিং কাজ রয়েছে! প্রথমে কাজগুলো সম্পন্ন করুন অথবা অন্য কারিগরে স্থানান্তর করুন।`);
      return;
    }
    if (!window.confirm(`আপনি কি নিশ্চিতভাবে "${karigorName}" কারিগরের নাম ও প্রোফাইল মুছে ফেলতে চান?\n\nপরামর্শ: যদি উনি কাজ ছেড়ে গিয়ে থাকেন তবে 'খাতা বন্ধ' (Close Ledger) রাখা শ্রেয়, যাতে আগের কাজের হিসাব অটুট থাকে। মুছে ফেললে প্রোফাইল স্থায়ীভাবে চলে যাবে।`)) {
      return;
    }
    const updated = karigors.filter((k) => k.id !== id);
    onSaveKarigors(updated);
    setShowEditModal(false);
    setEditId('');
  };

  // Open Close Ledger / Settlement Modal
  const handleOpenCloseLedger = (karigor: Karigor) => {
    setSelectedKarigor(karigor);
    setClosureDate(new Date().toISOString().split('T')[0]);
    setClosureReason('কাজ ছেড়ে চলে গেছেন');
    setClosureCustomReason('');
    const curStats = karigorStatsMap[karigor.id] || { dueBalance: 0 };
    setSettleRemainingBalanceOnClose(curStats.dueBalance > 0);
    setClosurePaymentMethod('cash');
    setClosureNotes('');
    setShowCloseLedgerModal(true);
  };

  // Confirm Closing Karigor Ledger
  const handleConfirmCloseLedger = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedKarigor) return;

    const curStats = karigorStatsMap[selectedKarigor.id] || { totalEarned: 0, totalPaid: 0, dueBalance: 0 };
    const effectiveReason = closureReason === 'অন্যান্য' ? (closureCustomReason.trim() || 'অন্যান্য কারণ') : closureReason;

    let newPayments = [...payments];
    let newTotalPaid = curStats.totalPaid;
    let newDueBalance = curStats.dueBalance;

    // If settling remaining balance now:
    if (settleRemainingBalanceOnClose && curStats.dueBalance > 0) {
      const finalPayment: KarigorPayment = {
        id: `KP-SETTLE-${Date.now()}`,
        karigorId: selectedKarigor.id,
        karigorName: selectedKarigor.name,
        amount: curStats.dueBalance,
        paymentDate: closureDate || new Date().toISOString().split('T')[0],
        paymentMethod: closurePaymentMethod,
        billPeriod: 'খাতা বন্ধের চূড়ান্ত নিষ্পত্তি হিসাব (Final Settlement)',
        notes: `খাতা বন্ধের সময় সম্পূর্ণ বকেয়া নিষ্পত্তি। কারণ: ${effectiveReason}${closureNotes ? ` | ${closureNotes}` : ''}`,
        createdAt: new Date().toISOString(),
      };
      newPayments = [finalPayment, ...payments];
      updatePayments(newPayments);
      newTotalPaid += curStats.dueBalance;
      newDueBalance = 0;
    }

    const updatedKarigors = karigors.map((k) => {
      if (k.id === selectedKarigor.id) {
        return {
          ...k,
          isActive: false,
          status: 'closed' as const,
          closedAt: closureDate || new Date().toISOString().split('T')[0],
          closureReason: effectiveReason,
          notes: closureNotes.trim()
            ? (k.notes ? `${k.notes} | খাতা বন্ধের নোট: ${closureNotes.trim()}` : `খাতা বন্ধের নোট: ${closureNotes.trim()}`)
            : k.notes,
          totalPaid: newTotalPaid,
          dueBalance: newDueBalance,
        };
      }
      return k;
    });

    onSaveKarigors(updatedKarigors);
    setShowCloseLedgerModal(false);
  };

  // Reopen / Reactivate Karigor Ledger
  const handleReopenLedger = (karigor: Karigor) => {
    if (!window.confirm(`আপনি কি "${karigor.name}"-এর খাতা পুনরায় চালু করতে চান? চালু করলে নতুন অর্ডারে উনাকে আবার কাজ দেওয়া যাবে।`)) {
      return;
    }

    const updatedKarigors = karigors.map((k) => {
      if (k.id === karigor.id) {
        return {
          ...k,
          isActive: true,
          status: 'active' as const,
          closedAt: undefined,
          closureReason: undefined,
        };
      }
      return k;
    });

    onSaveKarigors(updatedKarigors);
  };

  // Open Settlement Summary Modal
  const handleOpenSettlementSummary = (karigor: Karigor) => {
    setSelectedKarigor(karigor);
    setShowSettlementSummaryModal(true);
  };

  // Quick Order Lookup Helper for Inline Karigor Work Assignment
  const findOrderByTokenInput = (rawToken: string): Order | undefined => {
    const clean = normalizeSearchDigits(rawToken || '').replace(/^[#№\s]+/, '').trim();
    if (!clean) return undefined;
    return orders.find(
      (o) => String(o.tokenNo) === clean || o.id === clean
    );
  };

  const handleOpenQuickOrderEntry = (karigorId: string, overrideToken?: string) => {
    setQuickAssignFeedback(null);
    if (activeOrderEntryKarigorId === karigorId && overrideToken === undefined) {
      setActiveOrderEntryKarigorId(null);
      return;
    }
    const tokenVal =
      overrideToken !== undefined
        ? overrideToken
        : quickOrderTokenByKarigor[karigorId] || '';
    const matched = findOrderByTokenInput(tokenVal);
    setActiveOrderEntryKarigorId(karigorId);
    setQuickWorkDate(
      matched?.orderDate || new Date().toISOString().split('T')[0]
    );
    if (matched?.items && matched.items.length > 0) {
      const preAssigned = matched.items.filter((it) => it.assignedKarigorId === karigorId);
      if (preAssigned.length > 0) {
        setQuickSelectedItemIds(preAssigned.map((it) => it.id));
      } else if (matched.items.length === 1) {
        setQuickSelectedItemIds([matched.items[0].id]);
      } else {
        setQuickSelectedItemIds([]);
      }
    } else {
      setQuickSelectedItemIds([]);
    }
  };

  const handleQuickTokenChange = (karigorId: string, tokenStr: string) => {
    setQuickOrderTokenByKarigor((prev) => ({ ...prev, [karigorId]: tokenStr }));
    setQuickAssignFeedback(null);
    const matched = findOrderByTokenInput(tokenStr);
    if (matched) {
      setQuickWorkDate(matched.orderDate || new Date().toISOString().split('T')[0]);
      if (matched.items?.length === 1) {
        setQuickSelectedItemIds([matched.items[0].id]);
      } else {
        const already = matched.items
          ?.filter((it) => it.assignedKarigorId === karigorId)
          .map((it) => it.id);
        setQuickSelectedItemIds(already && already.length > 0 ? already : []);
      }
    } else {
      setQuickSelectedItemIds([]);
    }
  };

  const handleSubmitQuickOrderItems = (karigor: Karigor) => {
    const tokenVal = quickOrderTokenByKarigor[karigor.id] || '';
    const matched = findOrderByTokenInput(tokenVal);
    if (!matched) {
      setQuickAssignFeedback({
        karigorId: karigor.id,
        type: 'error',
        text: 'সঠিক অর্ডার নম্বর লিখুন বা তালিকা থেকে অর্ডার নির্বাচন করুন।',
      });
      return;
    }
    if (quickSelectedItemIds.length === 0) {
      setQuickAssignFeedback({
        karigorId: karigor.id,
        type: 'error',
        text: 'অনুগ্রহ করে অন্তত একটি পোশাক টিক মার্ক দিয়ে নির্বাচন করুন।',
      });
      return;
    }
    if (onAssignOrderItemsToKarigor) {
      onAssignOrderItemsToKarigor(matched.id, quickSelectedItemIds, karigor.id, quickWorkDate);
      setQuickAssignFeedback({
        karigorId: karigor.id,
        type: 'success',
        text: `অর্ডার #${matched.tokenNo}-এর ${toBanglaNum(quickSelectedItemIds.length)}টি পোশাক (${formatDisplayDate(quickWorkDate)}) খাতায় যুক্ত হয়েছে।`,
      });
    }
  };

  // Record Wage Payment
  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedKarigor || paymentAmount <= 0) {
      setPaymentFormError('সঠিক টাকার পরিমাণ (০ এর বেশি) লিখুন।');
      return;
    }
    setPaymentFormError(null);

    const newPayment: KarigorPayment = {
      id: `KP-${Date.now()}`,
      karigorId: selectedKarigor.id,
      karigorName: selectedKarigor.name,
      amount: Number(paymentAmount),
      paymentDate: paymentDate || new Date().toISOString().split('T')[0],
      paymentMethod,
      billPeriod: paymentPeriod || 'সাপ্তাহিক/মাসিক মজুরি হিসাব',
      notes: paymentNote.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    const updatedPayments = [newPayment, ...payments];
    updatePayments(updatedPayments);

    // Update karigors in parent state
    const updatedKarigors = karigors.map((k) => {
      if (k.id !== selectedKarigor.id) return k;
      const curStats = karigorStatsMap[k.id] || { totalEarned: 0, totalPaid: 0 };
      const newPaid = curStats.totalPaid + Number(paymentAmount);
      const newDue = Math.max(0, curStats.totalEarned - newPaid);
      return {
        ...k,
        totalPaid: newPaid,
        dueBalance: newDue,
      };
    });

    onSaveKarigors(updatedKarigors);
    setShowPaymentModal(false);
    setSelectedKarigor(null);
    setPaymentAmount(0);
    setPaymentNote('');
  };

  // Trigger Print Modal for a specific Karigor or current filtered report
  const handleOpenPrintForKarigor = (karigor: Karigor, periodOverride?: string) => {
    setSelectedKarigor(karigor);
    setSelectedFilterKarigorId(karigor.id);
    setPrintInitialPeriod(
      periodOverride || (periodFilter === 'all' ? 'week' : periodFilter)
    );
    setShowPrintModal(true);
  };

  const getPeriodLabelText = () => {
    if (periodFilter === 'all') return 'শুরু থেকে আজ পর্যন্ত (সকল কাজ)';
    if (periodFilter === 'week') return 'চলতি সপ্তাহ (গত ৭ দিন)';
    if (periodFilter === 'month') return 'চলতি মাস';
    if (periodFilter === 'last_month') return 'গত মাস';
    if (periodFilter === 'year') return 'চলতি বছর';
    if (periodFilter === 'custom') return `${customStartDate || 'শুরু'} থেকে ${customEndDate || 'আজ'}`;
    return 'নির্ধারিত সময়কাল';
  };

  // Collect running orders
  const runningOrders = orders.filter(
    (o) => o.orderStatus === 'cutting' || o.orderStatus === 'sewing'
  );

  return (
    <div className="space-y-6 pb-16">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 p-5 rounded-2xl shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600 border border-blue-200">
              <Scissors className="w-5 h-5" />
            </span>
            <span className="text-xs font-bold text-blue-700 uppercase tracking-wider">
              কারিগরি দল ও উৎপাদন হিসাব
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 font-['Hind_Siliguri',sans-serif]">
            কারিগর খাতা ও কাজের ইতিহাস
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            কোন কারিগর কোন সিরিয়ালের কাপড় সেলাই করেছে, তার মজুরি এবং সপ্তাহ/মাস/বছর ভিত্তিক বিল হিসাব খাতা
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-xs transition cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>নতুন কারিগর যুক্ত করুন</span>
          </button>
        </div>
      </div>

      {/* Primary Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setManagementTab('work_history')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition cursor-pointer ${
            managementTab === 'work_history'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <History className="w-4 h-4" />
          <span>সেলাই খাতা ও বিল হিসাব (ইতিহাস)</span>
          <span className={`text-xs px-2 py-0.5 rounded-full font-mono ${
            managementTab === 'work_history' ? 'bg-blue-500 text-white' : 'bg-slate-100 text-slate-700'
          }`}>
            {allWorkItems.length}
          </span>
        </button>

        <button
          onClick={() => setManagementTab('cards')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition cursor-pointer ${
            managementTab === 'cards'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Scissors className="w-4 h-4" />
          <span>কারিগর প্রোফাইল কার্ড ({karigors.length})</span>
        </button>

        <button
          onClick={() => setManagementTab('payments')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition cursor-pointer ${
            managementTab === 'payments'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Receipt className="w-4 h-4" />
          <span>মজুরি পরিশোধ খাতা ({payments.length})</span>
        </button>

        <button
          onClick={() => setManagementTab('running_production')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition cursor-pointer ${
            managementTab === 'running_production'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          <span>চলমান কাটিং ও সেলাই ({runningOrders.length})</span>
        </button>
      </div>

      {/* Top Statistical Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <span className="text-xs font-bold text-slate-500">মোট কারিগর</span>
          <div className="text-2xl font-black text-slate-900 mt-1">{karigors.length} জন</div>
          <p className="text-[11px] text-slate-500 mt-0.5">কাটিং ও সেলাই স্টাফ</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-blue-200 shadow-xs">
          <span className="text-xs font-bold text-blue-900">মোট সেলাইকৃত পোশাক</span>
          <div className="text-2xl font-black text-blue-700 mt-1">
            {allWorkItems.reduce((acc, it) => acc + it.quantity, 0)} পিস
          </div>
          <p className="text-[11px] text-blue-600 mt-0.5 font-medium">রেকর্ডকৃত কাজের পরিমাণ</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-emerald-200 shadow-xs">
          <span className="text-xs font-bold text-emerald-900">মোট অর্জিত মজুরি</span>
          <div className="text-2xl font-black text-emerald-700 mt-1">
            ৳{allWorkItems.reduce((acc, it) => acc + it.totalWage, 0)}
          </div>
          <p className="text-[11px] text-emerald-600 mt-0.5 font-medium">সর্বমোট কাজের মূল্য</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-teal-200 shadow-xs">
          <span className="text-xs font-bold text-teal-900">মোট পরিশোধিত বিল</span>
          <div className="text-2xl font-black text-teal-700 mt-1">
            ৳{payments.reduce((acc, p) => acc + p.amount, 0)}
          </div>
          <p className="text-[11px] text-teal-600 mt-0.5 font-medium">কারিগরদের প্রদত্ত টাকা</p>
        </div>

        {(() => {
          const allEarned = allWorkItems.reduce((acc, it) => acc + it.totalWage, 0);
          const allPaid = payments.reduce((acc, p) => acc + p.amount, 0);
          const overallBal = getBalanceInfo(allEarned, allPaid);
          return (
            <div
              className={`p-4 rounded-xl bg-white border shadow-xs col-span-2 lg:col-span-1 ${
                overallBal.direction === 'mahajan_pabe'
                  ? 'border-rose-300'
                  : overallBal.direction === 'karigor_pabe'
                  ? 'border-amber-300'
                  : 'border-emerald-200'
              }`}
            >
              <span className="text-xs font-bold text-slate-700">চূড়ান্ত হিসাব ({overallBal.label})</span>
              <div
                className={`text-2xl font-black mt-1 ${
                  overallBal.direction === 'mahajan_pabe'
                    ? 'text-rose-600'
                    : overallBal.direction === 'karigor_pabe'
                    ? 'text-amber-700'
                    : 'text-emerald-700'
                }`}
              >
                ৳{overallBal.absAmount}
              </div>
              <p className="text-[11px] text-slate-600 mt-0.5 font-semibold">
                {overallBal.direction === 'karigor_pabe'
                  ? 'কারিগররা মোট পাবেন'
                  : overallBal.direction === 'mahajan_pabe'
                  ? 'মহাজন অতিরিক্ত অগ্রিম দিয়েছেন'
                  : 'হিসাব সম্পূর্ণ সমান'}
              </p>
            </div>
          );
        })()}
      </div>

      {/* TAB 1: WORK HISTORY & BILLING LEDGER (USER PRIORITY REQUEST) */}
      {managementTab === 'work_history' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-5">
          {/* Header with Weekly / Monthly A5 Print Options */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <History className="w-5 h-5 text-blue-600" />
                <span>কারিগর সেলাই খাতা ও সময়ভিত্তিক কাজের রিপোর্ট</span>
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                কারিগরের তালিকার পাশে অর্ডার নং, একাধিক পোশাক নির্ধারণ, অটোমেটিক কন্ডিশন মজুরি, টাকা জমা এবং সাপ্তাহিক/মাসিক A5 প্রিন্ট
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const targetKarigor =
                    karigors.find((k) => k.id === selectedFilterKarigorId) || karigors[0];
                  if (!targetKarigor) return;
                  handleOpenPrintForKarigor(targetKarigor, 'week');
                }}
                disabled={karigors.length === 0}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs shadow-xs transition cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>সাপ্তাহিক A5 প্রিন্ট</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const targetKarigor =
                    karigors.find((k) => k.id === selectedFilterKarigorId) || karigors[0];
                  if (!targetKarigor) return;
                  handleOpenPrintForKarigor(targetKarigor, 'month');
                }}
                disabled={karigors.length === 0}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs shadow-xs transition cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>মাসিক A5 প্রিন্ট</span>
              </button>
            </div>
          </div>

          {/* KARIGOR LIST WITH INLINE ORDER NO & PAYMENT CONTROLS */}
          <div className="border border-blue-200 rounded-2xl overflow-hidden bg-blue-50/25">
            <div className="px-4 py-3 bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-blue-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Scissors className="w-4 h-4 text-blue-700" />
                <h3 className="text-sm font-extrabold text-slate-900">
                  কারিগরের তালিকা (অর্ডার কাজ যোগ ও টাকা জমা)
                </h3>
              </div>
              <span className="text-[11px] font-semibold text-blue-800">
                অর্ডার নং লিখলে ওই অর্ডারের সকল পোশাক ও কন্ডিশন মজুরি অটোমেটিক দেখাবে
              </span>
            </div>

            {karigors.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-600">
                এখনো কোনো কারিগর যুক্ত করা হয়নি। উপরে "নতুন কারিগর যুক্ত করুন" বোতামে চাপুন।
              </div>
            ) : (
              <div className="divide-y divide-slate-200 bg-white">
                {karigors.map((karigor) => {
                  const isClosed = karigor.isActive === false || karigor.status === 'closed';
                  const stats = karigorStatsMap[karigor.id] || {
                    activePieces: 0,
                    completedPieces: 0,
                    totalEarned: 0,
                    totalPaid: 0,
                    dueBalance: 0,
                    netBalance: 0,
                    balanceLabel: 'হিসাব সমান',
                    absBalance: 0,
                  };
                  const isExpanded = activeOrderEntryKarigorId === karigor.id;
                  const tokenInput = quickOrderTokenByKarigor[karigor.id] || '';
                  const matchedOrder = findOrderByTokenInput(tokenInput);

                  return (
                    <div key={karigor.id} className="p-3 sm:px-4 hover:bg-slate-50/60 transition">
                      {/* Karigor Row with Controls Beside It */}
                      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                        {/* Left: Name & Balance Summary */}
                        <div className="flex flex-wrap items-center gap-3 min-w-0">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedFilterKarigorId(karigor.id)}
                                className="font-extrabold text-sm text-slate-900 hover:text-blue-700 cursor-pointer text-left"
                                title="এই কারিগরের কাজের বিবরণ ফিল্টার করুন"
                              >
                                {karigor.name}
                              </button>
                              {isClosed && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                                  খাতা বন্ধ
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {karigor.role} • {karigor.phone}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="px-2 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
                              কাজ: ৳{toBanglaNum(stats.totalEarned)}
                            </span>
                            <span className="px-2 py-0.5 rounded-lg bg-teal-50 border border-teal-200 text-teal-800 font-bold">
                              জমা: ৳{toBanglaNum(stats.totalPaid)}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-lg border font-extrabold ${
                                stats.netBalance > 0
                                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                                  : stats.netBalance < 0
                                  ? 'bg-rose-50 border-rose-300 text-rose-800'
                                  : 'bg-slate-100 border-slate-300 text-slate-700'
                              }`}
                            >
                              {stats.balanceLabel}: ৳{toBanglaNum(stats.absBalance)}
                            </span>
                          </div>
                        </div>

                        {/* Right: Order Number Entry, Cash Deposit, and Karigor Print Buttons */}
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {!isClosed && (
                            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-300 rounded-xl p-1">
                              <input
                                type="text"
                                value={tokenInput}
                                onChange={(e) => handleQuickTokenChange(karigor.id, e.target.value)}
                                onFocus={() => {
                                  if (!isExpanded) {
                                    handleOpenQuickOrderEntry(karigor.id, tokenInput);
                                  }
                                }}
                                placeholder="অর্ডার নং..."
                                className="w-24 sm:w-28 bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-mono font-bold text-slate-900 focus:border-blue-500 outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => handleOpenQuickOrderEntry(karigor.id)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1 ${
                                  isExpanded
                                    ? 'bg-slate-800 text-white'
                                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                                }`}
                              >
                                <CheckSquare className="w-3.5 h-3.5" />
                                <span>{isExpanded ? 'বন্ধ' : 'পোশাক বাছুন'}</span>
                              </button>
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setSelectedKarigor(karigor);
                              setPaymentFormError(null);
                              setPaymentAmount(stats.netBalance > 0 ? stats.netBalance : 0);
                              setPaymentDate(new Date().toISOString().split('T')[0]);
                              setShowPaymentModal(true);
                            }}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-2xs transition cursor-pointer"
                          >
                            <Wallet className="w-3.5 h-3.5" />
                            <span>টাকা জমা</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenPrintForKarigor(karigor)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs transition cursor-pointer"
                            title={`${karigor.name}-এর কাজের বিবরণ ও টাকা জমার হিসাব A5 প্রিন্ট করুন`}
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>A5 প্রিন্ট</span>
                          </button>
                        </div>
                      </div>

                      {/* Expanded Multi-Garment & Date Selector Panel */}
                      {isExpanded && (
                        <div className="mt-3 p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 space-y-3 text-xs">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <div>
                              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                অর্ডার নির্বাচন বা নম্বর লিখুন:
                              </label>
                              <select
                                value={matchedOrder?.id || ''}
                                onChange={(e) => {
                                  const ord = orders.find((o) => o.id === e.target.value);
                                  if (ord) {
                                    handleQuickTokenChange(karigor.id, String(ord.tokenNo));
                                  }
                                }}
                                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-blue-500 outline-none"
                              >
                                <option value="">-- তালিকা থেকে অর্ডার বাছুন --</option>
                                {orders.slice(0, 60).map((ord) => (
                                  <option key={ord.id} value={ord.id}>
                                    #{ord.tokenNo} • {ord.customerName} ({toBanglaNum(ord.items?.length || 0)} পোশাক • {formatDisplayDate(ord.orderDate)})
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                কাজ জমার তারিখ:
                              </label>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="date"
                                  value={quickWorkDate}
                                  onChange={(e) => setQuickWorkDate(e.target.value)}
                                  className="flex-1 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-blue-500 outline-none"
                                />
                                {matchedOrder && matchedOrder.orderDate && (
                                  <button
                                    type="button"
                                    onClick={() => setQuickWorkDate(matchedOrder.orderDate)}
                                    className="px-2 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-[10px] font-bold text-slate-700 cursor-pointer shrink-0"
                                  >
                                    অর্ডারের তারিখ
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="flex items-end">
                              <div className="w-full p-2 rounded-lg bg-white border border-slate-200 text-[11px] text-slate-700">
                                {matchedOrder ? (
                                  <>
                                    <span className="font-bold text-slate-900">
                                      অর্ডার #{matchedOrder.tokenNo}
                                    </span>{' '}
                                    • {matchedOrder.customerName} ({toBanglaNum(matchedOrder.items?.length || 0)}টি পোশাক)
                                  </>
                                ) : (
                                  <span className="text-slate-500">
                                    উপরে অর্ডার নং লিখুন অথবা ড্রপডাউন থেকে অর্ডার বাছুন
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Garments List for Matched Order (Disambiguate multiple garments by dress type + auto condition wage) */}
                          {matchedOrder && matchedOrder.items && matchedOrder.items.length > 0 && (
                            <div className="space-y-2">
                              <div className="flex items-center justify-between text-[11px] font-bold text-slate-800">
                                <span>
                                  এই অর্ডারের পোশাকসমূহ (একাধিক পোশাক থাকলে নির্দিষ্ট পোশাক টিক মার্ক দিন):
                                </span>
                                <span className="text-blue-700">
                                  কন্ডিশন অনুযায়ী অটোমেটিক সেলাই মূল্য
                                </span>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                {matchedOrder.items.map((item) => {
                                  const checked = quickSelectedItemIds.includes(item.id);
                                  const dressLabel = getDressLabelWithCustom(item.dressType, settings);
                                  const wageCalc = calculateKarigorWage(
                                    item.dressType,
                                    item.styleDetails,
                                    settings
                                  );
                                  const unitWage = wageCalc.totalWage || item.karigorWage || 185;
                                  const qty = item.quantity || 1;
                                  const lineTotal = unitWage * qty;

                                  return (
                                    <label
                                      key={item.id}
                                      className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition ${
                                        checked
                                          ? 'bg-white border-blue-500 ring-2 ring-blue-500/20'
                                          : 'bg-white/80 border-slate-200 hover:border-blue-300'
                                      }`}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={(e) => {
                                          if (e.target.checked) {
                                            setQuickSelectedItemIds((prev) =>
                                              prev.includes(item.id) ? prev : [...prev, item.id]
                                            );
                                          } else {
                                            setQuickSelectedItemIds((prev) =>
                                              prev.filter((id) => id !== item.id)
                                            );
                                          }
                                        }}
                                        className="mt-0.5 w-4 h-4 text-blue-600 rounded border-slate-300 cursor-pointer shrink-0"
                                      />
                                      <div className="flex-1 min-w-0 space-y-1">
                                        <div className="flex items-center justify-between gap-2">
                                          <span className="font-extrabold text-slate-900 text-xs">
                                            {dressLabel}{' '}
                                            {qty > 1 && (
                                              <span className="text-blue-700">
                                                (×{toBanglaNum(qty)} পিস)
                                              </span>
                                            )}
                                          </span>
                                          <span className="font-mono font-extrabold text-emerald-700 text-xs whitespace-nowrap">
                                            ৳{toBanglaNum(lineTotal)}
                                          </span>
                                        </div>

                                        {item.title && item.title !== dressLabel && (
                                          <div className="text-[11px] text-slate-600 truncate">
                                            বিবরণ: {item.title}
                                          </div>
                                        )}

                                        {/* Condition Design Breakdown */}
                                        <div className="flex flex-wrap items-center gap-1">
                                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold">
                                            মূল: ৳{toBanglaNum(wageCalc.baseWage)}
                                          </span>
                                          {wageCalc.designBreakdown.map((d, idx) => (
                                            <span
                                              key={idx}
                                              className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 text-[10px] font-bold"
                                            >
                                              {d.label} (+৳{toBanglaNum(d.amount)})
                                            </span>
                                          ))}
                                          {wageCalc.designBreakdown.length === 0 && (
                                            <span className="text-[10px] text-slate-500">
                                              (সাধারণ সেলাই)
                                            </span>
                                          )}
                                        </div>

                                        <div className="flex items-center justify-between text-[10px] text-slate-500">
                                          <span>হিসাব: ৳{wageCalc.formulaText}</span>
                                          {item.assignedKarigorName && (
                                            <span className="text-amber-700 font-bold">
                                              বর্তমান কারিগর: {item.assignedKarigorName}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    </label>
                                  );
                                })}
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                <div className="text-xs font-bold text-slate-800">
                                  নির্বাচিত পোশাক: {toBanglaNum(quickSelectedItemIds.length)}টি • মোট সেলাই মূল্য:{' '}
                                  <span className="text-emerald-700 font-mono">
                                    ৳
                                    {toBanglaNum(
                                      matchedOrder.items
                                        .filter((it) => quickSelectedItemIds.includes(it.id))
                                        .reduce((sum, it) => {
                                          const c = calculateKarigorWage(
                                            it.dressType,
                                            it.styleDetails,
                                            settings
                                          );
                                          return (
                                            sum +
                                            (c.totalWage || it.karigorWage || 185) *
                                              (it.quantity || 1)
                                          );
                                        }, 0)
                                    )}
                                  </span>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleSubmitQuickOrderItems(karigor)}
                                  className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition cursor-pointer"
                                >
                                  কারিগরের খাতায় যোগ করুন
                                </button>
                              </div>
                            </div>
                          )}

                          {quickAssignFeedback &&
                            quickAssignFeedback.karigorId === karigor.id && (
                              <div
                                className={`p-2 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
                                  quickAssignFeedback.type === 'success'
                                    ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                    : 'bg-rose-100 text-rose-900 border border-rose-300'
                                }`}
                              >
                                <CheckCircle2 className="w-4 h-4 shrink-0" />
                                <span>{quickAssignFeedback.text}</span>
                              </div>
                            )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Filter Toolbar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
            {/* Karigor Selector */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">কারিগর নির্বাচন:</label>
              <select
                value={selectedFilterKarigorId}
                onChange={(e) => setSelectedFilterKarigorId(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 font-semibold focus:border-blue-500 shadow-2xs"
              >
                <option value="all">সকল কারিগর ({karigors.length} জন)</option>
                {karigors.map((k) => {
                  const isClosed = k.isActive === false || k.status === 'closed';
                  return (
                    <option key={k.id} value={k.id}>
                      {k.name} ({k.role}) {isClosed ? '— [খাতা বন্ধ]' : ''}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Timeframe Filter */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">সময়কাল নির্বাচন:</label>
              <select
                value={periodFilter}
                onChange={(e) => setPeriodFilter(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 font-semibold focus:border-blue-500 shadow-2xs"
              >
                <option value="all">সব সময়ের কাজ (All Time)</option>
                <option value="week">চলতি সপ্তাহ (গত ৭ দিন)</option>
                <option value="month">চলতি মাস (This Month)</option>
                <option value="last_month">গত মাস (Last Month)</option>
                <option value="year">চলতি বছর (This Year)</option>
                <option value="custom">কাস্টম তারিখ রেঞ্জ</option>
              </select>
            </div>

            {/* Work Status Filter */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">কাজের অবস্থা:</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 font-semibold focus:border-blue-500 shadow-2xs"
              >
                <option value="all">সকল অবস্থা (All)</option>
                <option value="completed">সম্পন্ন কাজ (Ready/Delivered)</option>
                <option value="pending">চলমান কাজ (Cutting/Sewing)</option>
              </select>
            </div>

            {/* Search Box */}
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">বিষয় সিলেক্ট করে খুঁজুন (মোবাইল/নাম/অর্ডার নং):</label>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!searchQuery.trim()) {
                    document.getElementById('karigor-search-input')?.focus();
                  }
                }}
                className="flex flex-wrap sm:flex-nowrap items-center gap-1.5"
              >
                <div className="relative flex-1 min-w-[140px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2" />
                  <input
                    id="karigor-search-input"
                    type="text"
                    placeholder={
                      searchField === 'phone'
                        ? 'মোবাইল নম্বর লিখুন...'
                        : searchField === 'name'
                        ? 'কাস্টমারের নাম লিখুন...'
                        : searchField === 'orderNo'
                        ? 'অর্ডার / টোকেন নং লিখুন...'
                        : searchField === 'karigor'
                        ? 'কারিগরের নাম লিখুন...'
                        : 'অর্ডার নং / নাম / মোবাইল...'
                    }
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-7 py-1.5 text-xs text-slate-900 focus:border-blue-500 shadow-2xs"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <select
                  value={searchField}
                  onChange={(e) => setSearchField(e.target.value as SearchFieldType | 'karigor')}
                  title="কোন বিষয় দিয়ে সার্চ করবেন তা নির্বাচন করুন"
                  className="bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-bold text-slate-700 focus:border-blue-500 shadow-2xs cursor-pointer"
                >
                  <option value="all">সব বিষয়</option>
                  <option value="phone">মোবাইল নম্বর</option>
                  <option value="name">নাম</option>
                  <option value="orderNo">অর্ডার নম্বর</option>
                  <option value="karigor">কারিগর</option>
                </select>
                <button
                  type="submit"
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-2xs transition cursor-pointer shrink-0"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>সার্চ</span>
                </button>
              </form>
            </div>

            {/* Custom Date Pickers (if custom selected) */}
            {periodFilter === 'custom' && (
              <div className="sm:col-span-2 lg:col-span-5 grid grid-cols-2 gap-3 pt-1 border-t border-slate-200">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">শুরুর তারিখ:</label>
                  <input
                    type="date"
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-900 shadow-2xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">শেষের তারিখ:</label>
                  <input
                    type="date"
                    value={customEndDate}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-900 shadow-2xs"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Filtered Period Billing Summary Ribbon */}
          <div className="bg-gradient-to-r from-blue-50 via-indigo-50/50 to-blue-50 border border-blue-200/80 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-blue-600 text-white">
                <FileCheck className="w-4 h-4" />
              </span>
              <div>
                <span className="font-bold text-slate-900">
                  নির্বাচিত সময়ের হিসাব সারসংক্ষেপ ({getPeriodLabelText()})
                </span>
                <p className="text-[11px] text-slate-500">
                  {selectedFilterKarigorId === 'all' 
                    ? 'সকল কারিগরের সমন্বিত রিপোর্ট' 
                    : `কারিগর: ${karigors.find(k => k.id === selectedFilterKarigorId)?.name}`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div>
                <span className="text-slate-500 font-medium">মোট সেলাই: </span>
                <strong className="text-blue-900 font-bold">{toBanglaNum(aggregateReport.totalPieces)} পিস</strong>
              </div>
              <div>
                <span className="text-slate-500 font-medium">মোট কাজের মূল্য: </span>
                <strong className="text-emerald-700 font-bold">৳{toBanglaNum(aggregateReport.totalEarned)}</strong>
              </div>
              <div>
                <span className="text-slate-500 font-medium">মোট টাকা জমা: </span>
                <strong className="text-teal-700 font-bold">৳{toBanglaNum(aggregateReport.totalPaid)}</strong>
              </div>
              <div
                className={`px-2.5 py-1 rounded-lg border shadow-2xs font-bold ${
                  aggregateReport.balanceDirection === 'karigor_pabe'
                    ? 'bg-amber-50 border-amber-300 text-amber-900'
                    : aggregateReport.balanceDirection === 'mahajan_pabe'
                    ? 'bg-rose-50 border-rose-300 text-rose-800'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                }`}
              >
                <span>{aggregateReport.balanceLabel}: </span>
                <strong className="font-extrabold">৳{toBanglaNum(aggregateReport.absBalance)}</strong>
              </div>
            </div>
          </div>

          {/* Main Work History Table (তারিখ অনুযায়ী কাজ জমা) */}
          {filteredWorkItems.length === 0 ? (
            <div className="py-10 text-center text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-300">
              <Scissors className="w-10 h-10 mx-auto mb-2 text-slate-400" />
              <p className="text-sm font-bold text-slate-700">এই ফিল্টারে কোনো সেলাই কাজ পাওয়া যায়নি</p>
              <p className="text-xs text-slate-500 mt-1">উপরের কারিগরের তালিকার পাশে অর্ডার নং লিখে কাজ যোগ করুন অথবা সময়কাল পরিবর্তন করুন।</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 font-semibold">
                    <th className="py-2.5 px-3">তারিখ</th>
                    <th className="py-2.5 px-3">অর্ডার নং</th>
                    <th className="py-2.5 px-3">কারিগর</th>
                    <th className="py-2.5 px-3">পোশাকের নাম</th>
                    <th className="py-2.5 px-3">ডিজাইন (যেগুলোতে কন্ডিশন আছে)</th>
                    <th className="py-2.5 px-3 text-center">পরিমাণ</th>
                    <th className="py-2.5 px-3 text-right">দর</th>
                    <th className="py-2.5 px-3 text-right">টাকা</th>
                    <th className="py-2.5 px-3 text-center">অবস্থা</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-800">
                  {filteredWorkItems.map((item, index) => (
                    <tr key={`${item.orderId}-${item.itemId}-${index}`} className="hover:bg-blue-50/40 transition">
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="font-semibold text-slate-900">
                          {formatDisplayDate(item.workDate || item.orderDate)}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          ডেলিভারি: {formatDisplayDate(item.deliveryDate)}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-blue-700 whitespace-nowrap">
                        #{item.tokenNo}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                        {item.karigorName}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-blue-950">{item.dressLabel || item.title}</div>
                        <div className="text-[10px] text-slate-500">{item.customerName}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        {item.conditionDesigns && item.conditionDesigns.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {item.conditionDesigns.map((d, dIdx) => (
                              <span
                                key={dIdx}
                                className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 text-[10px] font-bold"
                              >
                                {d.label} (+৳{toBanglaNum(d.amount)})
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">সাধারণ (কন্ডিশন নেই)</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold text-slate-900 whitespace-nowrap">
                        {toBanglaNum(item.quantity)} পিস
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-700 font-mono font-semibold whitespace-nowrap">
                        ৳{toBanglaNum(item.karigorWage)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-700 whitespace-nowrap">
                        ৳{toBanglaNum(item.totalWage)}
                      </td>
                      <td className="py-2.5 px-3 text-center whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                          item.status === 'ready' || item.status === 'delivered'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-blue-50 text-blue-700 border border-blue-200'
                        }`}>
                          {item.status === 'delivered' 
                            ? 'ডেলিভার্ড' 
                            : item.status === 'ready' 
                            ? 'রেডি' 
                            : item.status === 'sewing' 
                            ? 'সেলাই চলছে' 
                            : 'কাটিং চলছে'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Filtered Period Deposits Table (টাকা জমার বিবরণ) */}
          <div className="border border-teal-200 rounded-xl overflow-hidden bg-white">
            <div className="px-4 py-2.5 bg-teal-50/70 border-b border-teal-200 flex items-center justify-between">
              <h3 className="text-xs sm:text-sm font-extrabold text-teal-950 flex items-center gap-1.5">
                <Wallet className="w-4 h-4 text-teal-700" />
                <span>নির্বাচিত সময়ের টাকা জমার বিবরণ ({toBanglaNum(filteredPayments.length)} টি এন্ট্রি)</span>
              </h3>
              <strong className="text-xs font-mono font-extrabold text-teal-800">
                মোট জমা: ৳{toBanglaNum(aggregateReport.totalPaid)}
              </strong>
            </div>

            {filteredPayments.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500">
                নির্বাচিত সময়ে কোনো টাকা জমার রেকর্ড নেই।
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-700 border-b border-slate-200 font-semibold">
                      <th className="py-2 px-3">তারিখ</th>
                      <th className="py-2 px-3">কারিগর</th>
                      <th className="py-2 px-3">বিবরণ ও মাধ্যম</th>
                      <th className="py-2 px-3 text-right">টাকা</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredPayments.map((pm) => (
                      <tr key={pm.id} className="hover:bg-teal-50/30">
                        <td className="py-2 px-3 font-mono font-semibold text-slate-900">
                          {formatDisplayDate(pm.paymentDate)}
                        </td>
                        <td className="py-2 px-3 font-bold text-slate-900">{pm.karigorName}</td>
                        <td className="py-2 px-3 text-slate-700">
                          {pm.billPeriod || 'মজুরি পরিশোধ'} ({pm.paymentMethod === 'cash' ? 'নগদ' : pm.paymentMethod === 'bkash' ? 'বিকাশ' : pm.paymentMethod === 'nagad' ? 'নগদ (Nagad)' : 'ব্যাংক'})
                          {pm.notes ? ` — ${pm.notes}` : ''}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-teal-700">
                          ৳{toBanglaNum(pm.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: KARIGOR PROFILES GRID */}
      {managementTab === 'cards' && (
        <div className="space-y-4">
          {/* Status Filter Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setCardStatusFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  cardStatusFilter === 'all'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                সকল কারিগর ({karigors.length})
              </button>
              <button
                type="button"
                onClick={() => setCardStatusFilter('active')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                  cardStatusFilter === 'active'
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                }`}
              >
                <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                <span>সক্রিয় কারিগর ({karigors.filter((k) => k.isActive !== false && k.status !== 'closed').length})</span>
              </button>
              <button
                type="button"
                onClick={() => setCardStatusFilter('closed')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                  cardStatusFilter === 'closed'
                    ? 'bg-rose-600 text-white shadow-2xs'
                    : 'bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200'
                }`}
              >
                <Lock className="w-3.5 h-3.5 text-rose-500" />
                <span>বন্ধ খাতা / প্রাক্তন ({karigors.filter((k) => k.isActive === false || k.status === 'closed').length})</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-slate-600 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
              <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
              <span>হিসাবের সুরক্ষায় কারিগর ডিলিট নিষিদ্ধ, "খাতা বন্ধ" রাখা হয়</span>
            </div>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {karigors
              .filter((k) => {
                const isClosed = k.isActive === false || k.status === 'closed';
                if (cardStatusFilter === 'active') return !isClosed;
                if (cardStatusFilter === 'closed') return isClosed;
                return true;
              })
              .map((karigor) => {
                const isClosed = karigor.isActive === false || karigor.status === 'closed';
                const stats = karigorStatsMap[karigor.id] || {
                  activePieces: 0,
                  completedPieces: 0,
                  totalEarned: 0,
                  totalPaid: 0,
                  dueBalance: 0,
                  netBalance: 0,
                  balanceLabel: 'হিসাব সমান',
                  absBalance: 0,
                };

                return (
                  <div
                    key={karigor.id}
                    className={`bg-white border rounded-2xl p-4 flex flex-col justify-between shadow-xs transition ${
                      isClosed
                        ? 'border-rose-200 bg-slate-50/50 hover:border-rose-300'
                        : 'border-slate-200 hover:border-blue-300 hover:shadow-sm'
                    }`}
                  >
                    <div>
                      {/* Card Header: Name, Status & Edit Button */}
                      <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="font-bold text-slate-900 text-base">{karigor.name}</h3>
                            {isClosed ? (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200 flex items-center gap-1">
                                <Lock className="w-2.5 h-2.5" />
                                <span>খাতা বন্ধ</span>
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                                <CheckCircle className="w-2.5 h-2.5" />
                                <span>সক্রিয়</span>
                              </span>
                            )}
                          </div>
                          <span className="inline-block text-xs font-bold text-blue-700">
                            {karigor.role}
                          </span>
                        </div>

                        {/* Action Buttons: Edit & Delete */}
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleOpenEditKarigor(karigor)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-blue-100 text-slate-600 hover:text-blue-700 transition cursor-pointer"
                            title="কারিগরের নাম, ফোন ও তথ্য এডিট করুন"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteKarigor(karigor.id, karigor.name)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-100 text-slate-500 hover:text-rose-700 transition cursor-pointer"
                            title="কারিগরের নাম ও প্রোফাইল মুছুন"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* If Ledger is Closed: Display Notice Banner */}
                      {isClosed && (
                        <div className="mt-3 p-2.5 rounded-xl bg-rose-50/80 border border-rose-200 text-xs text-rose-900 space-y-1">
                          <div className="flex items-center justify-between font-bold">
                            <span className="flex items-center gap-1">
                              <Lock className="w-3.5 h-3.5 text-rose-600" />
                              <span>খাতা বন্ধ:</span>
                            </span>
                            <span className="font-mono">{karigor.closedAt ? formatDisplayDate(karigor.closedAt) : 'তারিখ অপ্রাপ্য'}</span>
                          </div>
                          {karigor.closureReason && (
                            <p className="text-[11px] text-rose-800 leading-tight">
                              <strong>কারণ:</strong> {karigor.closureReason}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Karigor Stats & Details */}
                      <div className="space-y-2 py-3 text-xs">
                        <a
                          href={`tel:${karigor.phone}`}
                          className="flex items-center gap-1.5 text-blue-700 font-semibold hover:underline"
                        >
                          <Phone className="w-3.5 h-3.5 text-blue-600" />
                          <span>{karigor.phone}</span>
                        </a>

                        <div className="flex items-center justify-between text-slate-600">
                          <span>গড় মজুরি রেট:</span>
                          <strong className="text-slate-900">৳{karigor.ratePerPiece} / পিস</strong>
                        </div>

                        <div className="flex items-center justify-between text-slate-600">
                          <span>রানিং কাজ:</span>
                          <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-bold border border-blue-200">
                            {stats.activePieces} পিস
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-slate-600">
                          <span>সম্পন্ন কাজ:</span>
                          <span className="text-slate-800 font-semibold">{stats.completedPieces} পিস</span>
                        </div>

                        <div className="flex items-center justify-between text-slate-600">
                          <span>মোট অর্জিত বিল:</span>
                          <span className="font-bold text-emerald-700">৳{stats.totalEarned}</span>
                        </div>

                        <div className="flex items-center justify-between text-slate-600">
                          <span>পরিশোধিত মজুরি:</span>
                          <span className="font-semibold text-slate-700">৳{stats.totalPaid}</span>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                          <span className="text-slate-700 font-bold">{stats.balanceLabel}:</span>
                          <span
                            className={`text-sm font-bold ${
                              stats.netBalance > 0
                                ? 'text-amber-700'
                                : stats.netBalance < 0
                                ? 'text-rose-600'
                                : 'text-emerald-700'
                            }`}
                          >
                            ৳{stats.absBalance}
                          </span>
                        </div>

                        {karigor.notes && (
                          <div className="text-[11px] text-slate-500 bg-slate-50 p-1.5 rounded-lg border border-slate-200/60">
                            <strong>নোট:</strong> {karigor.notes}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Actions Area */}
                    <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
                      <div className="grid grid-cols-2 gap-2">
                        {isClosed ? (
                          <button
                            type="button"
                            onClick={() => handleOpenSettlementSummary(karigor)}
                            className="py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1"
                          >
                            <History className="w-3.5 h-3.5" />
                            <span>হিসাব সামারি</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedFilterKarigorId(karigor.id);
                              setManagementTab('work_history');
                            }}
                            className="py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>কাজের খাতা</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleOpenPrintForKarigor(karigor)}
                          className="py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold border border-emerald-200 transition cursor-pointer flex items-center justify-center gap-1"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>বিল স্লিপ</span>
                        </button>
                      </div>

                      {/* Pay Wage Button */}
                      {!isClosed && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedKarigor(karigor);
                            setPaymentAmount(stats.dueBalance);
                            setShowPaymentModal(true);
                          }}
                          className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs"
                        >
                          <Wallet className="w-3.5 h-3.5" />
                          <span>মজুরি বিল প্রদান করুন</span>
                        </button>
                      )}

                      {/* Pay Due if Closed & Due Exists */}
                      {isClosed && stats.dueBalance > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedKarigor(karigor);
                            setPaymentAmount(stats.dueBalance);
                            setShowPaymentModal(true);
                          }}
                          className="w-full py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs"
                        >
                          <Wallet className="w-3.5 h-3.5" />
                          <span>বকেয়া ৳{stats.dueBalance} পরিশোধ করুন</span>
                        </button>
                      )}

                      {/* Close Ledger Button (for Active) */}
                      {!isClosed ? (
                        <button
                          type="button"
                          onClick={() => handleOpenCloseLedger(karigor)}
                          className="w-full py-1.5 rounded-xl border border-rose-300 hover:bg-rose-50 text-rose-700 text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5"
                          title="কারিগর কাজ ছেড়ে চলে গেলে হিসাব সামারি দেখে খাতা বন্ধ করুন"
                        >
                          <Lock className="w-3.5 h-3.5 text-rose-600" />
                          <span>কাজ ছেড়ে গেলে খাতা বন্ধ করুন</span>
                        </button>
                      ) : (
                        /* Reopen Ledger Button (for Closed) */
                        <button
                          type="button"
                          onClick={() => handleReopenLedger(karigor)}
                          className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs"
                          title="কারিগর পুনরায় কাজে ফিরলে খাতা চালু করুন"
                        >
                          <Unlock className="w-3.5 h-3.5" />
                          <span>খাতা পুনরায় চালু করুন (কাজে ফিরলে)</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* TAB 3: PAYMENT TRANSACTIONS LEDGER */}
      {managementTab === 'payments' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Receipt className="w-5 h-5 text-teal-600" />
                <span>কারিগর মজুরি পরিশোধ খাতা</span>
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                কোন তারিখে কোন কারিগরকে কত টাকা পরিশোধ করা হয়েছে তার সম্পূর্ণ বিবরণ
              </p>
            </div>

            <button
              onClick={() => {
                if (karigors.length > 0) {
                  setSelectedKarigor(karigors[0]);
                  setPaymentAmount(karigorStatsMap[karigors[0].id]?.dueBalance || 0);
                  setShowPaymentModal(true);
                }
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs sm:text-sm shadow-xs transition cursor-pointer shrink-0"
            >
              <Wallet className="w-4 h-4" />
              <span>নতুন মজুরি প্রদান এন্ট্রি</span>
            </button>
          </div>

          {payments.length === 0 ? (
            <div className="py-10 text-center text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-300">
              <Receipt className="w-10 h-10 mx-auto mb-2 text-slate-400" />
              <p className="text-sm font-bold text-slate-700">কোনো মজুরি পেমেন্টের রেকর্ড নেই</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 font-semibold">
                    <th className="py-2.5 px-3">তারিখ</th>
                    <th className="py-2.5 px-3">কারিগরের নাম</th>
                    <th className="py-2.5 px-3 text-right">পরিশোধের পরিমাণ</th>
                    <th className="py-2.5 px-3">পেমেন্ট মাধ্যম</th>
                    <th className="py-2.5 px-3">বিল পিরিয়ড / বিবরণ</th>
                    <th className="py-2.5 px-3">মন্তব্য / নোট</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-800">
                  {payments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50 transition">
                      <td className="py-2.5 px-3 font-semibold text-slate-900">{formatDisplayDate(p.paymentDate)}</td>
                      <td className="py-2.5 px-3 font-bold text-blue-900">{p.karigorName}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-700 text-sm">
                        ৳{p.amount}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                          {p.paymentMethod === 'bkash' ? 'বিকাশ' : p.paymentMethod === 'cash' ? 'ক্যাশ নগদ' : 'ব্যাংক'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 font-medium">{p.billPeriod || 'সাপ্তাহিক মজুরি'}</td>
                      <td className="py-2.5 px-3 text-slate-500">{p.notes || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: PRODUCTION DESK (চলমান কাজ ও কারিগরি প্রডাকশন টেবিল) */}
      {managementTab === 'running_production' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="p-4 sm:p-5 border-b border-slate-200 bg-gradient-to-r from-blue-50/60 to-indigo-50/60 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-blue-600 text-white shadow-xs">
                <Briefcase className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  চলমান কাজ ও কারিগরি প্রডাকশন টেবিল
                </h2>
                <p className="text-xs text-slate-600">
                  কোন অর্ডারের পোশাক বর্তমানে কোন কারিগরের টেবিলে কাটিং ও সেলাই হচ্ছে
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">
              {runningOrders.length} টি অর্ডার রানিং
            </span>
          </div>

          {runningOrders.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              <CheckCircle className="w-10 h-10 mx-auto mb-2 text-emerald-500" />
              <p className="text-sm text-slate-700 font-medium">বর্তমানে কোনো পোশাক কাটিং বা সেলাই টেবিলে পেন্ডিং নেই।</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {runningOrders.map((order) => (
                <div
                  key={order.id}
                  className="p-4 hover:bg-blue-50/40 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 bg-blue-50 text-blue-800 font-mono text-xs font-bold rounded border border-blue-200">
                        অর্ডার নং #{order.tokenNo}
                      </span>
                      <span className="font-bold text-slate-900 text-sm">{order.customerName}</span>
                      <span className="text-xs text-slate-500 font-medium">({order.customerPhone})</span>
                      <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                        {order.orderStatus === 'cutting' ? 'কাটিং চলমান' : 'সেলাই চলমান'}
                      </span>
                    </div>

                    <div className="text-xs text-slate-700 flex flex-wrap gap-1.5">
                      {order.items?.map((item, idx) => (
                        <span key={item.id || idx} className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200 font-medium">
                          {item.title} ({item.quantity} পিস - মজুরি ৳{item.karigorWage ?? 250})
                        </span>
                      ))}
                    </div>

                    <div className="text-xs text-slate-500 flex items-center gap-2">
                      <span>ডেলিভারি তারিখ: <strong className="text-slate-800">{formatDisplayDate(order.deliveryDate)}</strong></span>
                      {order.assignedKarigorName && (
                        <>
                          <span>•</span>
                          <span className="text-blue-700 font-bold">
                            নির্ধারিত কারিগর: {order.assignedKarigorName}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => {
                        const next = order.orderStatus === 'cutting' ? 'sewing' : 'ready';
                        onUpdateOrderStatus(order.id, next);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-xs transition cursor-pointer"
                    >
                      {order.orderStatus === 'cutting' ? 'সেলাইতে পাঠান' : 'রেডি সম্পন্ন করুন'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal: Add New Karigor */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowAddModal(false);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl p-5 text-slate-900 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Scissors className="w-5 h-5 text-blue-600" />
                  <h3 className="font-bold text-lg text-slate-900">নতুন কারিগর যুক্ত করুন</h3>
                </div>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleAddKarigor} className="space-y-3.5">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    কারিগরের পুরো নাম *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="যেমন: মো: আল-আমিন"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm focus:border-blue-600 focus:bg-white outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    মোবাইল নম্বর *
                  </label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="017XX-XXXXXX"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm focus:border-blue-600 focus:bg-white outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    দক্ষতা / পদবি
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm focus:border-blue-600 focus:bg-white outline-none"
                  >
                    <option value="কাটিং মাস্টার">কাটিং মাস্টার</option>
                    <option value="পাঞ্জাবি কারিগর">পাঞ্জাবি কারিগর</option>
                    <option value="জুব্বা ও মাদানী কারিগর">জুব্বা ও মাদানী কারিগর</option>
                    <option value="পায়জামা ও সেলোয়ার কারিগর">পায়জামা ও সেলোয়ার কারিগর</option>
                    <option value="শার্ট ও প্যান্ট কারিগর">শার্ট ও প্যান্ট কারিগর</option>
                    <option value="অলরাউন্ডার কারিগর">অলরাউন্ডার কারিগর</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    প্রতি পিস গড় বেসিক মজুরি (৳)
                  </label>
                  <input
                    type="number"
                    value={ratePerPiece}
                    onChange={(e) => setRatePerPiece(Number(e.target.value) || 0)}
                    placeholder="250"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm focus:border-blue-600 focus:bg-white outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    বিশেষ নোট বা মন্তব্য
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="যেমন: শুক্রবার ছুটির দিন"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm focus:border-blue-600 focus:bg-white outline-none"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold cursor-pointer"
                  >
                    বাতিল
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-xs cursor-pointer"
                  >
                    সংরক্ষণ করুন
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal: Record Payment */}
      <AnimatePresence>
        {showPaymentModal && selectedKarigor && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowPaymentModal(false);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl p-5 text-slate-900 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Wallet className="w-5 h-5 text-emerald-600" />
                  <h3 className="font-bold text-lg text-slate-900">কারিগরের মজুরি পরিশোধ</h3>
                </div>
                <button
                  onClick={() => setShowPaymentModal(false)}
                  className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-xs">
                <div className="flex justify-between text-slate-700">
                  <span>কারিগরের নাম:</span>
                  <strong className="text-slate-900">{selectedKarigor.name}</strong>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>বর্তমান হিসাব ({karigorStatsMap[selectedKarigor.id]?.balanceLabel || 'কারিগর পাবে'}):</span>
                  <strong
                    className={`font-bold ${
                      (karigorStatsMap[selectedKarigor.id]?.netBalance ?? 0) < 0
                        ? 'text-rose-600'
                        : 'text-amber-700'
                    }`}
                  >
                    ৳{karigorStatsMap[selectedKarigor.id]?.absBalance ?? selectedKarigor.dueBalance ?? 0}
                  </strong>
                </div>
              </div>

              {paymentFormError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800">
                  {paymentFormError}
                </div>
              )}

              <form onSubmit={handleRecordPayment} className="space-y-3.5">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    পরিশোধের পরিমাণ (৳) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-sm font-bold text-right font-mono focus:border-blue-600 outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    পরিশোধের তারিখ
                  </label>
                  <input
                    type="date"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs focus:border-blue-600 outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    পেমেন্ট মাধ্যম
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs focus:border-blue-600 outline-none"
                  >
                    <option value="cash">নগদ ক্যাশ</option>
                    <option value="bkash">বিকাশ (bKash)</option>
                    <option value="nagad">নগদ (Nagad)</option>
                    <option value="bank">ব্যাংক ট্রান্সফার</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    বিল পিরিয়ড / কাজের বিবরণ
                  </label>
                  <input
                    type="text"
                    value={paymentPeriod}
                    onChange={(e) => setPaymentPeriod(e.target.value)}
                    placeholder="যেমন: চলতি সপ্তাহের পাঞ্জাবি সেলাই বিল"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs focus:border-blue-600 outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    অতিরিক্ত নোট
                  </label>
                  <input
                    type="text"
                    value={paymentNote}
                    onChange={(e) => setPaymentNote(e.target.value)}
                    placeholder="যেমন: অগ্রিম প্রদান / ফাইনাল বিল ক্লিয়ারেন্স"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs focus:border-blue-600 outline-none"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPaymentModal(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold cursor-pointer"
                  >
                    বাতিল
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-xs cursor-pointer"
                  >
                    পরিশোধ নিশ্চিত করুন
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal: Karigor Bill Slip Print (A5 Portrait with Weekly/Monthly Filter & Signed Balance) */}
      <AnimatePresence>
        {showPrintModal && selectedKarigor && (
          <KarigorBillPrintModal
            karigor={selectedKarigor}
            karigors={karigors}
            allWorkItems={allWorkItems}
            allPayments={payments}
            initialPeriodFilter={printInitialPeriod}
            initialStartDate={customStartDate}
            initialEndDate={customEndDate}
            settings={settings}
            onClose={() => setShowPrintModal(false)}
          />
        )}
      </AnimatePresence>

      {/* Modal: Edit Karigor Details */}
      <AnimatePresence>
        {showEditModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowEditModal(false);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl p-5 text-slate-900 space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Pencil className="w-5 h-5 text-blue-600" />
                  <h3 className="font-bold text-lg text-slate-900">কারিগরের তথ্য এডিট করুন</h3>
                </div>
                <button
                  onClick={() => setShowEditModal(false)}
                  className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveEditKarigor} className="space-y-3.5">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    কারিগরের পুরো নাম *
                  </label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm focus:border-blue-600 focus:bg-white outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    মোবাইল নম্বর *
                  </label>
                  <input
                    type="text"
                    required
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm focus:border-blue-600 focus:bg-white outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    পদবি / কাজের দক্ষতা
                  </label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm focus:border-blue-600 focus:bg-white outline-none"
                  >
                    <option value="কাটিং মাস্টার">কাটিং মাস্টার</option>
                    <option value="পাঞ্জাবি কারিগর">পাঞ্জাবি কারিগর</option>
                    <option value="জুব্বা ও মাদানী কারিগর">জুব্বা ও মাদানী কারিগর</option>
                    <option value="পায়জামা ও সেলোয়ার কারিগর">পায়জামা ও সেলোয়ার কারিগর</option>
                    <option value="শার্ট ও প্যান্ট কারিগর">শার্ট ও প্যান্ট কারিগর</option>
                    <option value="অলরাউন্ডার কারিগর">অলরাউন্ডার কারিগর</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    প্রতি পিস গড় বেসিক মজুরি (৳)
                  </label>
                  <input
                    type="number"
                    value={editRatePerPiece}
                    onChange={(e) => setEditRatePerPiece(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm focus:border-blue-600 focus:bg-white outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    মন্তব্য / নোট
                  </label>
                  <input
                    type="text"
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="অতিরিক্ত কোনো তথ্য"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm focus:border-blue-600 focus:bg-white outline-none"
                  />
                </div>

                {/* Information Callout */}
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold">
                    <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0" />
                    <span>হিসাব অডিট ও ডিলিট পলিসি:</span>
                  </div>
                  <p className="text-[11px] text-blue-800 leading-relaxed">
                    নামের কোনো বানান বা ফোন নম্বর ভুল থাকলে এখান থেকে এডিট করুন। কোনো কারিগর কাজ ছেড়ে গেলে তাকে ডিলিট করবেন না; হিসাবের স্বচ্ছতা রাখতে প্রোফাইল কার্ডের <strong>"কাজ ছেড়ে গেলে খাতা বন্ধ করুন"</strong> অপশন ব্যবহার করুন।
                  </p>
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleDeleteKarigor(editId, editName)}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition cursor-pointer"
                    title="এই কারিগরের নাম মুছে ফেলুন"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                    <span>কারিগর মুছুন</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowEditModal(false)}
                      className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold cursor-pointer"
                    >
                      বাতিল
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-xs cursor-pointer"
                    >
                      সংশোধন সংরক্ষণ করুন
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal: Close Ledger & Work Settlement Summary */}
      <AnimatePresence>
        {showCloseLedgerModal && selectedKarigor && (() => {
          const stats = karigorStatsMap[selectedKarigor.id] || {
            activePieces: 0,
            completedPieces: 0,
            totalEarned: 0,
            totalPaid: 0,
            dueBalance: 0,
            netBalance: 0,
            balanceLabel: 'হিসাব সমান',
            absBalance: 0,
          };

          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => {
                if (e.target === e.currentTarget) setShowCloseLedgerModal(false);
              }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 16 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 12 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-2xl p-5 text-slate-900 space-y-4 max-h-[92vh] overflow-y-auto"
              >
                {/* Modal Header */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-rose-50 text-rose-600 border border-rose-200">
                      <Lock className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg text-slate-900">
                        কারিগরের কাজের হিসাব সামারি ও খাতা বন্ধ
                      </h3>
                      <p className="text-xs text-slate-500">
                        {selectedKarigor.name} ({selectedKarigor.role}) • {selectedKarigor.phone}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowCloseLedgerModal(false)}
                    className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Notice: Why not hard delete */}
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    <strong>হিসাব সুরক্ষা নিয়ম:</strong> কারিগর কাজ ছেড়ে গেলেও দোকানের সকল কাটিং স্লিপ, অর্ডারের মেমো এবং ব্যালেন্স অডিটের স্বার্থে তাকে <strong>সম্পূর্ণ ডিলিট করা নিষিদ্ধ</strong>। এর পরিবর্তে উনার খাতাটি বন্ধ রাখা হবে। ভবিষ্যতে চাইলে যেকোনো সময় পুনরায় চালু করতে পারবেন।
                  </p>
                </div>

                {/* Accounting & Work Summary Card */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="font-bold text-slate-700 text-sm">কাজের হিসাব-নিকাশ সামারি</span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowCloseLedgerModal(false);
                        handleOpenPrintForKarigor(selectedKarigor);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center gap-1 shadow-2xs cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>পূর্ণাঙ্গ বিল স্লিপ দেখুন</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                    <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                      <span className="text-slate-500 block text-[11px]">মোট সম্পন্ন কাজ</span>
                      <strong className="text-slate-900 text-sm">{stats.completedPieces} পিস</strong>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                      <span className="text-slate-500 block text-[11px]">চলমান কাজ</span>
                      <strong className={`text-sm ${stats.activePieces > 0 ? 'text-amber-600' : 'text-slate-700'}`}>
                        {stats.activePieces} পিস
                      </strong>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                      <span className="text-slate-500 block text-[11px]">মোট অর্জিত মজুরি</span>
                      <strong className="text-emerald-700 text-sm font-bold">৳{stats.totalEarned}</strong>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                      <span className="text-slate-500 block text-[11px]">মোট পরিশোধিত</span>
                      <strong className="text-slate-800 text-sm font-semibold">৳{stats.totalPaid}</strong>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-rose-200 col-span-2 sm:col-span-2">
                      <span className="text-slate-600 block text-[11px] font-medium">বর্তমান হিসাব ({stats.balanceLabel})</span>
                      <strong className={`text-base font-bold ${stats.netBalance < 0 ? 'text-rose-600' : 'text-amber-700'}`}>
                        ৳{stats.absBalance}
                      </strong>
                    </div>
                  </div>

                  {stats.activePieces > 0 && (
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-[11px] flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>
                        সতর্কতা: এই কারিগরের নামে এখনো <strong>{stats.activePieces}টি কাজ চলমান</strong> রয়েছে! খাতা বন্ধ করার পরে নতুন কোনো পোশাকে উনাকে দেওয়া যাবে না।
                      </span>
                    </div>
                  )}
                </div>

                <form onSubmit={handleConfirmCloseLedger} className="space-y-3.5">
                  {/* Settle Due Balance Toggle if > 0 */}
                  {stats.dueBalance > 0 && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                      <label className="flex items-start gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settleRemainingBalanceOnClose}
                          onChange={(e) => setSettleRemainingBalanceOnClose(e.target.checked)}
                          className="mt-0.5 w-4 h-4 text-emerald-600 rounded border-slate-300 cursor-pointer"
                        />
                        <div className="text-xs">
                          <strong className="text-emerald-950 font-bold block">
                            চূড়ান্ত বকেয়া ৳{stats.dueBalance} পরিশোধ করে খাতা বন্ধ করুন
                          </strong>
                          <span className="text-emerald-800 text-[11px]">
                            এটি স্বয়ংক্রিয়ভাবে একটি ফাইনাল সেটেলমেন্ট পেমেন্ট এন্ট্রি যোগ করবে এবং বকেয়া ৳০ তে নামিয়ে আনবে।
                          </span>
                        </div>
                      </label>

                      {settleRemainingBalanceOnClose && (
                        <div className="pt-2 border-t border-emerald-200/60 flex items-center gap-2">
                          <label className="text-[11px] font-bold text-emerald-950">পরিশোধের মাধ্যম:</label>
                          <select
                            value={closurePaymentMethod}
                            onChange={(e) => setClosurePaymentMethod(e.target.value as any)}
                            className="bg-white border border-emerald-300 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-900 focus:outline-none"
                          >
                            <option value="cash">নগদ ক্যাশ</option>
                            <option value="bkash">বিকাশ (bKash)</option>
                            <option value="nagad">নগদ (Nagad)</option>
                            <option value="bank">ব্যাংক ট্রান্সফার</option>
                          </select>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Closure Form Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        খাতা বন্ধের তারিখ *
                      </label>
                      <input
                        type="date"
                        required
                        value={closureDate}
                        onChange={(e) => setClosureDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:border-blue-600 outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        খাতা বন্ধের কারণ *
                      </label>
                      <select
                        value={closureReason}
                        onChange={(e) => setClosureReason(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:border-blue-600 outline-none"
                      >
                        <option value="কাজ ছেড়ে চলে গেছেন">কাজ ছেড়ে চলে গেছেন</option>
                        <option value="গ্রামের বাড়িতে স্থায়ী স্থানান্তর">গ্রামের বাড়িতে স্থায়ী স্থানান্তর</option>
                        <option value="ব্যক্তিগত ছুটি বা অবসর">ব্যক্তিগত ছুটি বা অবসর</option>
                        <option value="অন্য কারখানায় যোগদান">অন্য কারখানায় যোগদান</option>
                        <option value="ভুল এন্ট্রি ছিল / হিসাব সমাপ্ত">ভুল এন্ট্রি ছিল / হিসাব সমাপ্ত</option>
                        <option value="অন্যান্য">অন্যান্য কারণ (নিচে লিখুন)</option>
                      </select>
                    </div>
                  </div>

                  {closureReason === 'অন্যান্য' && (
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        সুনির্দিষ্ট কারণ লিখুন *
                      </label>
                      <input
                        type="text"
                        required
                        value={closureCustomReason}
                        onChange={(e) => setClosureCustomReason(e.target.value)}
                        placeholder="যেমন: পড়াশোনার জন্য ঢাকা ছেড়েছেন"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:border-blue-600 outline-none"
                      />
                    </div>
                  )}

                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      অতিরিক্ত নোট বা মন্তব্য (ঐচ্ছিক)
                    </label>
                    <input
                      type="text"
                      value={closureNotes}
                      onChange={(e) => setClosureNotes(e.target.value)}
                      placeholder="যেমন: সকল পাওনা ও হিসাব বুঝিয়ে দেওয়া হয়েছে"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:border-blue-600 outline-none"
                    />
                  </div>

                  {/* Buttons */}
                  <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setShowCloseLedgerModal(false)}
                      className="w-full sm:w-auto px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                    >
                      বাতিল
                    </button>
                    <button
                      type="submit"
                      className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs transition cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>খাতা বন্ধ ও হিসাব নিষ্পত্তি নিশ্চিত করুন</span>
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* Modal: Full Settlement Summary View (for anytime review) */}
      <AnimatePresence>
        {showSettlementSummaryModal && selectedKarigor && (() => {
          const isClosed = selectedKarigor.isActive === false || selectedKarigor.status === 'closed';
          const stats = karigorStatsMap[selectedKarigor.id] || {
            activePieces: 0,
            completedPieces: 0,
            totalEarned: 0,
            totalPaid: 0,
            dueBalance: 0,
            netBalance: 0,
            balanceLabel: 'হিসাব সমান',
            absBalance: 0,
          };

          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => {
                if (e.target === e.currentTarget) setShowSettlementSummaryModal(false);
              }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 16 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 12 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl p-5 text-slate-900 space-y-4 max-h-[90vh] overflow-y-auto"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <History className="w-5 h-5 text-blue-600" />
                    <div>
                      <h3 className="font-bold text-lg text-slate-900">কাজের হিসাব সামারি</h3>
                      <p className="text-xs text-slate-500">{selectedKarigor.name} ({selectedKarigor.role})</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowSettlementSummaryModal(false)}
                    className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Status Badge */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <span className="font-bold text-slate-700">খাতার স্ট্যাটাস:</span>
                  {isClosed ? (
                    <span className="px-2.5 py-1 rounded-lg font-bold text-xs bg-rose-100 text-rose-800 border border-rose-200 flex items-center gap-1">
                      <Lock className="w-3 h-3" />
                      <span>খাতা বন্ধ / নিষ্ক্রিয়</span>
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-lg font-bold text-xs bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" />
                      <span>সক্রিয় কারিগর</span>
                    </span>
                  )}
                </div>

                {/* If closed, show closure details */}
                {isClosed && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-950 space-y-1">
                    <div className="flex justify-between">
                      <span className="font-bold">খাতা বন্ধের তারিখ:</span>
                      <span className="font-mono font-bold">{selectedKarigor.closedAt ? formatDisplayDate(selectedKarigor.closedAt) : 'পূর্ববর্তী'}</span>
                    </div>
                    {selectedKarigor.closureReason && (
                      <div>
                        <span className="font-bold">কারণ:</span> {selectedKarigor.closureReason}
                      </div>
                    )}
                  </div>
                )}

                {/* Financial Summary Table */}
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 text-xs">
                  <div className="p-2.5 flex justify-between">
                    <span className="text-slate-600">গড় মজুরি রেট:</span>
                    <strong className="text-slate-900">৳{selectedKarigor.ratePerPiece} / পিস</strong>
                  </div>
                  <div className="p-2.5 flex justify-between">
                    <span className="text-slate-600">মোট সম্পন্ন কাজ:</span>
                    <strong className="text-slate-900">{stats.completedPieces} পিস</strong>
                  </div>
                  <div className="p-2.5 flex justify-between">
                    <span className="text-slate-600">চলমান পেন্ডিং কাজ:</span>
                    <strong className="text-blue-700">{stats.activePieces} পিস</strong>
                  </div>
                  <div className="p-2.5 flex justify-between bg-emerald-50/50">
                    <span className="text-emerald-900 font-bold">সর্বমোট উপার্জিত মজুরি:</span>
                    <strong className="text-emerald-700 font-bold text-sm">৳{stats.totalEarned}</strong>
                  </div>
                  <div className="p-2.5 flex justify-between">
                    <span className="text-slate-700 font-medium">সর্বমোট পরিশোধিত মজুরি:</span>
                    <strong className="text-slate-900 font-bold">৳{stats.totalPaid}</strong>
                  </div>
                  <div className="p-2.5 flex justify-between bg-rose-50/50">
                    <span className="text-rose-900 font-bold">বর্তমান হিসাব ({stats.balanceLabel}):</span>
                    <strong className={`font-bold text-sm ${stats.netBalance < 0 ? 'text-rose-600' : 'text-amber-700'}`}>
                      ৳{stats.absBalance}
                    </strong>
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-2 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowSettlementSummaryModal(false);
                      handleOpenPrintForKarigor(selectedKarigor);
                    }}
                    className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>পূর্ণাঙ্গ কাজের বিল স্লিপ প্রিন্ট করুন</span>
                  </button>

                  {isClosed ? (
                    <button
                      type="button"
                      onClick={() => {
                        setShowSettlementSummaryModal(false);
                        handleReopenLedger(selectedKarigor);
                      }}
                      className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs"
                    >
                      <Unlock className="w-3.5 h-3.5" />
                      <span>খাতা পুনরায় চালু করুন</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setShowSettlementSummaryModal(false);
                        handleOpenCloseLedger(selectedKarigor);
                      }}
                      className="w-full py-2 rounded-xl border border-rose-300 hover:bg-rose-50 text-rose-700 text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Lock className="w-3.5 h-3.5 text-rose-600" />
                      <span>কাজ ছেড়ে গেলে খাতা বন্ধ করুন</span>
                    </button>
                  )}
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
};
