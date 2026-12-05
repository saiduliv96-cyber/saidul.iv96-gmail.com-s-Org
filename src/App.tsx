import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Customer, Order, OrderStatus, Karigor, KarigorPayment, SHOP_INFO, AppSettings, DressType } from './types';
import { 
  loadInitialDataFromIDB,
  saveIDBCustomers,
  saveIDBOrders,
  saveIDBKarigors,
  saveIDBKarigorPayments,
  saveIDBSettings,
  getLocalSettings,
  exportBackupToLocalDrive,
  saveOrdersMirrorSync,
  saveCustomersMirrorSync,
  persistOrderAndCustomerDurable,
  persistOrderDurable,
  persistCustomerDurable,
  deleteOrderDurable,
  deleteCustomerDurable,
  clearTombstonesForRestoreSync,
  loadOrdersReconciledFromLocalSync,
  loadCustomersReconciledFromLocalSync,
  findOrderInLocalStoresSync,
  STORAGE_ORDERS_MIRROR_KEY,
  STORAGE_CUSTOMERS_MIRROR_KEY,
  STORAGE_ORDERS_WAL_KEY,
  STORAGE_CUSTOMERS_WAL_KEY,
} from './utils/storage';
import { sortOrdersSerialLatestTop } from './utils/orderSort';
import { Header, MainTabType } from './components/Header';
import { SearchFieldType } from './utils/searchHelper';
import { Dashboard } from './components/Dashboard';
import { OrderList } from './components/OrderList';
import { KarigorManagement } from './components/KarigorManagement';
import { ProductPricingView } from './components/ProductPricingView';
import { calculateKarigorWage } from './utils/karigorWageCalculator';
import { LocalDriveBackup } from './components/LocalDriveBackup';
import { NewOrderModal } from './components/NewOrderModal';
import { PrintMemoModal } from './components/PrintMemoModal';
import { CustomerHistoryModal } from './components/CustomerHistoryModal';
import { CustomerSmsModal } from './components/CustomerSmsModal';
import { EditCustomerModal } from './components/EditCustomerModal';
import { AddCustomerPaymentModal } from './components/AddCustomerPaymentModal';
import { SettingsModal } from './components/SettingsModal';
import { UserGuideModal } from './components/UserGuideModal';
import { DeliveryDuePaymentModal } from './components/DeliveryDuePaymentModal';
import { DeleteCustomerConfirmationModal } from './components/DeleteCustomerConfirmationModal';
import { DeleteOrderConfirmationModal } from './components/DeleteOrderConfirmationModal';
import { SmsTemplateType } from './utils/smsHelper';
import { CheckCircle, ArrowLeft, Loader2 } from 'lucide-react';
import { PWAInstallButton } from './components/PWAInstallButton';
import { DirectPrintPage } from './components/DirectPrintPage';
import { GoogleSheetSetupModal } from './components/GoogleSheetSetupModal';
import {
  GoogleSheetConfig,
  SheetSyncAction,
  loadGoogleSheetConfig,
  saveGoogleSheetConfig,
  getPendingGoogleSheetQueue,
  syncOrderToGoogleSheet,
  flushPendingGoogleSheetQueue,
} from './utils/googleSheetSync';

export default function App() {
  // Check if opened in direct clean print mode (bypasses Google AI Studio preview frame & Remix button)
  const [directPrintOrder, setDirectPrintOrder] = useState<Order | null>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('directPrint') === 'true' || params.has('printOrder')) {
        const orderId = params.get('orderId') || params.get('printOrder');
        const tokenNo = params.get('tokenNo');
        const fromStores = findOrderInLocalStoresSync(orderId, tokenNo);
        if (fromStores) return fromStores;
        const cached = localStorage.getItem('tailor_direct_print_order');
        if (cached) {
          return JSON.parse(cached);
        }
      }
    } catch {
      // ignore
    }
    return null;
  });

  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [karigors, setKarigors] = useState<Karigor[]>([]);
  const [karigorPayments, setKarigorPayments] = useState<KarigorPayment[]>([]);
  const [settings, setSettings] = useState<AppSettings>(() => getLocalSettings());
  const [activeTab, setActiveTab] = useState<MainTabType>('dashboard');
  const [tabHistory, setTabHistory] = useState<MainTabType[]>(['dashboard']);

  const customersRef = useRef<Customer[]>(customers);
  const ordersRef = useRef<Order[]>(orders);
  customersRef.current = customers;
  ordersRef.current = orders;

  // Load from IndexedDB + reconcile with localStorage mirror/WAL on startup
  useEffect(() => {
    let isMounted = true;
    loadInitialDataFromIDB()
      .then((data) => {
        if (!isMounted) return;
        const sortedOrders = sortOrdersSerialLatestTop(data.orders);
        customersRef.current = data.customers;
        ordersRef.current = sortedOrders;
        setCustomers(data.customers);
        setOrders(sortedOrders);
        setKarigors(data.karigors);
        setKarigorPayments(data.karigorPayments || []);
        setSettings(data.settings);
        setIsLoaded(true);
      })
      .catch((err) => {
        console.error('IndexedDB load error:', err);
        if (isMounted) {
          const fallbackCustomers = loadCustomersReconciledFromLocalSync();
          const fallbackOrders = loadOrdersReconciledFromLocalSync();
          customersRef.current = fallbackCustomers;
          ordersRef.current = fallbackOrders;
          setCustomers(fallbackCustomers);
          setOrders(fallbackOrders);
          setIsLoaded(true);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Cross-tab synchronization listener so open tabs stay synced on Save or Direct Print
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (!isLoaded) return;
      if (e.key === STORAGE_ORDERS_MIRROR_KEY || e.key === STORAGE_ORDERS_WAL_KEY) {
        const reconciled = loadOrdersReconciledFromLocalSync(ordersRef.current);
        ordersRef.current = reconciled;
        setOrders(reconciled);
      } else if (e.key === STORAGE_CUSTOMERS_MIRROR_KEY || e.key === STORAGE_CUSTOMERS_WAL_KEY) {
        const reconciledCust = loadCustomersReconciledFromLocalSync(customersRef.current);
        customersRef.current = reconciledCust;
        setCustomers(reconciledCust);
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [isLoaded]);

  // Modal States
  const [isNewOrderModalOpen, setIsNewOrderModalOpen] = useState<boolean>(false);
  const [selectedCustomerForOrder, setSelectedCustomerForOrder] = useState<Customer | null>(null);
  const [repeatOrderForNewOrder, setRepeatOrderForNewOrder] = useState<Order | null>(null);
  const [viewingCustomerHistory, setViewingCustomerHistory] = useState<Customer | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [customerPayingDue, setCustomerPayingDue] = useState<Customer | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isUserGuideOpen, setIsUserGuideOpen] = useState<boolean>(false);
  const [printingOrder, setPrintingOrder] = useState<Order | null>(null);
  const [smsModalData, setSmsModalData] = useState<{
    order: Order;
    customer?: Customer;
    defaultTemplate?: SmsTemplateType;
  } | null>(null);
  const [deliveryDueOrder, setDeliveryDueOrder] = useState<Order | null>(null);
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);
  const [orderToDelete, setOrderToDelete] = useState<Order | null>(null);
  const [orderListSearchTerm, setOrderListSearchTerm] = useState<string>('');
  const [orderListSearchField, setOrderListSearchField] = useState<SearchFieldType>('all');

  // Google Sheet Dual-Save & Offline Queue States
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [sheetConfig, setSheetConfig] = useState<GoogleSheetConfig>(() => loadGoogleSheetConfig());
  const [pendingSheetCount, setPendingSheetCount] = useState<number>(
    () => getPendingGoogleSheetQueue().length
  );
  const [lastSheetSyncFailed, setLastSheetSyncFailed] = useState<boolean>(false);
  const [isSheetSetupOpen, setIsSheetSetupOpen] = useState<boolean>(false);

  // Pre-selected dress/styles when launching New Order from Catalog or Pricing Simulator
  const [preselectedDressType, setPreselectedDressType] = useState<DressType | undefined>(undefined);
  const [preselectedStyleDetails, setPreselectedStyleDetails] = useState<any>(undefined);
  const [preselectedMakingRate, setPreselectedMakingRate] = useState<number | undefined>(undefined);
  const [preselectedCatalogTitle, setPreselectedCatalogTitle] = useState<string | undefined>(undefined);

  // Tab navigation with history tracking for Back Button
  const handleTabChange = (newTab: MainTabType) => {
    if (newTab !== activeTab) {
      setTabHistory((prev) => [...prev, newTab]);
      setActiveTab(newTab);
    }
  };

  const handleGoBack = () => {
    // If any modal is open, closing it is the first priority
    if (
      isNewOrderModalOpen ||
      viewingCustomerHistory ||
      editingCustomer ||
      editingOrder ||
      customerPayingDue ||
      isSettingsOpen ||
      isUserGuideOpen ||
      printingOrder ||
      smsModalData ||
      deliveryDueOrder ||
      customerToDelete ||
      orderToDelete ||
      isSheetSetupOpen
    ) {
      setIsNewOrderModalOpen(false);
      setSelectedCustomerForOrder(null);
      setRepeatOrderForNewOrder(null);
      setPreselectedDressType(undefined);
      setPreselectedStyleDetails(undefined);
      setPreselectedMakingRate(undefined);
      setPreselectedCatalogTitle(undefined);
      setViewingCustomerHistory(null);
      setEditingCustomer(null);
      setEditingOrder(null);
      setCustomerPayingDue(null);
      setIsSettingsOpen(false);
      setIsUserGuideOpen(false);
      setPrintingOrder(null);
      setSmsModalData(null);
      setDeliveryDueOrder(null);
      setCustomerToDelete(null);
      setOrderToDelete(null);
      setIsSheetSetupOpen(false);
      showToast('আগের অবস্থায় ফিরে আসা হয়েছে');
      return;
    }

    // Otherwise navigate back in tab history
    if (tabHistory.length > 1) {
      const updated = [...tabHistory];
      updated.pop(); // Remove current tab
      const prevTab = updated[updated.length - 1];
      setTabHistory(updated);
      setActiveTab(prevTab);
      showToast('পূর্বের পেজে ফিরে আসা হয়েছে');
    } else if (activeTab !== 'dashboard') {
      setActiveTab('dashboard');
      setTabHistory(['dashboard']);
      showToast('ড্যাশবোর্ডে ফিরে আসা হয়েছে');
    }
  };

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Auto-sync state changes to IndexedDB (only after initial load completes)
  useEffect(() => {
    if (isLoaded) {
      saveIDBCustomers(customers).catch(console.error);
    }
  }, [customers, isLoaded]);

  useEffect(() => {
    if (isLoaded) {
      saveIDBOrders(orders).catch(console.error);
    }
  }, [orders, isLoaded]);

  useEffect(() => {
    if (isLoaded) {
      saveIDBKarigors(karigors).catch(console.error);
    }
  }, [karigors, isLoaded]);

  useEffect(() => {
    if (isLoaded) {
      saveIDBKarigorPayments(karigorPayments).catch(console.error);
    }
  }, [karigorPayments, isLoaded]);

  useEffect(() => {
    if (isLoaded) {
      saveIDBSettings(settings).catch(console.error);
    }
  }, [settings, isLoaded]);

  // Support ?directPrint=true or ?printOrder=ID parameter to directly render pure A5 memo
  useEffect(() => {
    if (orders.length && !directPrintOrder) {
      const params = new URLSearchParams(window.location.search);
      const isDirect = params.get('directPrint') === 'true' || params.has('printOrder');
      if (isDirect) {
        const orderId = params.get('orderId') || params.get('printOrder');
        const tokenNo = params.get('tokenNo');
        const found = orders.find(
          (o) => o.id === orderId || String(o.tokenNo) === orderId || String(o.tokenNo) === tokenNo
        );
        if (found) {
          setDirectPrintOrder(found);
        }
      }
    }
  }, [orders, directPrintOrder]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 4000);
  };

  // Non-blocking Google Sheet sync helper (never blocks UI or Local Storage saves)
  const triggerGoogleSheetSync = (
    order: Order,
    action: SheetSyncAction,
    paidAmountNow = 0
  ) => {
    syncOrderToGoogleSheet(order, action, paidAmountNow)
      .then((res) => {
        setPendingSheetCount(res.pendingCount);
        setLastSheetSyncFailed(!res.synced);
      })
      .catch(() => {
        setPendingSheetCount(getPendingGoogleSheetQueue().length);
        setLastSheetSyncFailed(true);
      });
  };

  const handleFlushPendingSheetQueue = async () => {
    const res = await flushPendingGoogleSheetQueue();
    setPendingSheetCount(res.remainingCount);
    setLastSheetSyncFailed(res.remainingCount > 0);
    if (res.flushedCount > 0) {
      showToast(`Google Sheet-এ ${res.flushedCount} টি পেন্ডিং ডাটা সেভ হয়েছে!`);
    }
    return res;
  };

  const handleSaveGoogleSheetConfig = (nextConfig: GoogleSheetConfig) => {
    const saved = saveGoogleSheetConfig(nextConfig);
    setSheetConfig(saved);
  };

  // Listen to online/offline events & auto-flush queued Google Sheet entries when back online
  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      flushPendingGoogleSheetQueue()
        .then((res) => {
          setPendingSheetCount(res.remainingCount);
          setLastSheetSyncFailed(res.remainingCount > 0);
          if (res.flushedCount > 0) {
            showToast(`ইন্টারনেট সংযোগ ফিরেছে — Google Sheet-এ ${res.flushedCount} টি ডাটা সেভ হয়েছে!`);
          }
        })
        .catch(() => {});
    };
    const onOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    if (typeof navigator !== 'undefined' && navigator.onLine && sheetConfig.webAppUrl) {
      flushPendingGoogleSheetQueue()
        .then((res) => {
          setPendingSheetCount(res.remainingCount);
          setLastSheetSyncFailed(res.remainingCount > 0);
        })
        .catch(() => {});
    }

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [sheetConfig.webAppUrl]);

  const handleOpenSmsModal = (order: Order, defaultTemplate?: SmsTemplateType) => {
    const customer = customers.find((c) => c.id === order.customerId);
    setSmsModalData({ order, customer, defaultTemplate });
  };

  // Save edited customer from Edit / View Modal
  const handleSaveEditedCustomer = (updatedCustomer: Customer) => {
    const nextCustomers = customersRef.current.map((c) =>
      c.id === updatedCustomer.id ? updatedCustomer : c
    );
    customersRef.current = nextCustomers;
    setCustomers(nextCustomers);
    persistCustomerDurable(updatedCustomer, nextCustomers);

    const changedOrders: Order[] = [];
    const nextOrders = ordersRef.current.map((o) => {
      if (o.customerId === updatedCustomer.id) {
        const updated: Order = {
          ...o,
          customerName: updatedCustomer.name,
          customerPhone: updatedCustomer.phone,
          customerAddress: updatedCustomer.address,
          updatedAt: new Date().toISOString(),
        };
        changedOrders.push(updated);
        return updated;
      }
      return o;
    });
    ordersRef.current = nextOrders;
    setOrders(nextOrders);
    if (changedOrders.length > 0) {
      saveOrdersMirrorSync(nextOrders);
      changedOrders.forEach((ord) => {
        persistOrderDurable(ord);
      });
    }

    if (viewingCustomerHistory && viewingCustomerHistory.id === updatedCustomer.id) {
      setViewingCustomerHistory(updatedCustomer);
    }
    showToast(`কাস্টমার "${updatedCustomer.name}" এর পরিমাপ ও তথ্য আপডেট হয়েছে!`);
  };

  // Save edited order (measurements, design, dates, customer contact) from Edit / View Modal
  const handleSaveEditedOrder = (updatedOrder: Order) => {
    const nextOrders = sortOrdersSerialLatestTop(
      ordersRef.current.map((o) => (o.id === updatedOrder.id ? updatedOrder : o))
    );
    ordersRef.current = nextOrders;
    setOrders(nextOrders);
    persistOrderDurable(updatedOrder, nextOrders);
    triggerGoogleSheetSync(updatedOrder, 'update_order');

    if (printingOrder && printingOrder.id === updatedOrder.id) {
      setPrintingOrder(updatedOrder);
    }
    if (directPrintOrder && directPrintOrder.id === updatedOrder.id) {
      setDirectPrintOrder(updatedOrder);
    }
    showToast(`অর্ডার #${updatedOrder.tokenNo} এর মাপ, ডিজাইন ও তথ্য সংরক্ষিত হয়েছে!`);
  };

  // Delete Customer Handler (User Request: কাস্টমার ডিলিট ও সতর্কতা পপআপ)
  const handleConfirmDeleteCustomer = (customerId: string) => {
    const cust = customersRef.current.find((c) => c.id === customerId);
    const nextCustomers = customersRef.current.filter((c) => c.id !== customerId);
    customersRef.current = nextCustomers;
    setCustomers(nextCustomers);
    deleteCustomerDurable(customerId, nextCustomers);

    if (editingCustomer && editingCustomer.id === customerId) {
      setEditingCustomer(null);
    }
    if (viewingCustomerHistory && viewingCustomerHistory.id === customerId) {
      setViewingCustomerHistory(null);
    }
    setCustomerToDelete(null);
    showToast(`কাস্টমার "${cust?.name || ''}" সফলভাবে মুছে ফেলা হয়েছে!`);
  };

  // Delete Order Handler (User Request: অর্ডার তালিকা থেকেও তালিকা মুছে ফেলার অপশন দাও। যে কাস্টমারের পণ্য delivery হয়ে গেছে এরকম অর্ডার মুছে ফেলার অপশন থাকবে না তবে।)
  const handleConfirmDeleteOrder = (orderId: string) => {
    const ord = ordersRef.current.find((o) => o.id === orderId);
    if (!ord) return;
    if (ord.orderStatus === 'delivered') {
      showToast('ডেলিভারি সম্পন্ন হওয়া অর্ডার মুছে ফেলা যাবে না!');
      setOrderToDelete(null);
      return;
    }

    const nextOrders = ordersRef.current.filter((o) => o.id !== orderId);
    ordersRef.current = nextOrders;
    setOrders(nextOrders);
    deleteOrderDurable(orderId, nextOrders);
    setOrderToDelete(null);
    showToast(`অর্ডার #${ord.tokenNo} তালিকা থেকে সফলভাবে মুছে ফেলা হয়েছে!`);
  };

  // Save Settings
  const handleSaveSettings = (newSettings: AppSettings) => {
    setSettings(newSettings);
    showToast('দোকান ও অ্যাপ সেটিংস সফলভাবে সংরক্ষিত হয়েছে!');
  };

  // Order Handlers with guaranteed immediate + atomic durable saving
  const handleSaveOrder = (
    newOrder: Order, 
    updatedCustomer: Customer, 
    actionOption: 'save_only' | 'save_direct_a5' | 'save_print' | 'save_sms' | 'save_pdf' | boolean = 'save_only'
  ) => {
    // 1. Compute next customers & orders snapshots cleanly
    const prevCustomers = customersRef.current;
    const custExists = prevCustomers.some((c) => c.id === updatedCustomer.id);
    const nextCustomers = custExists
      ? prevCustomers.map((c) => (c.id === updatedCustomer.id ? updatedCustomer : c))
      : [updatedCustomer, ...prevCustomers];

    const prevOrders = ordersRef.current;
    const nextOrders = sortOrdersSerialLatestTop([
      newOrder,
      ...prevOrders.filter((o) => o.id !== newOrder.id),
    ]);

    customersRef.current = nextCustomers;
    ordersRef.current = nextOrders;
    setCustomers(nextCustomers);
    setOrders(nextOrders);

    // 2. Immediately persist BOTH customer and order to WAL, Mirror, and Atomic IndexedDB transaction
    persistOrderAndCustomerDurable(newOrder, updatedCustomer, nextOrders, nextCustomers);
    triggerGoogleSheetSync(newOrder, 'save_order', newOrder.advancePaid || 0);

    // If assigned to a karigor, update karigor active count
    if (newOrder.items && newOrder.items.length > 0) {
      const assignedCountByKarigor: Record<string, number> = {};
      newOrder.items.forEach((it) => {
        if (it.assignedKarigorId) {
          assignedCountByKarigor[it.assignedKarigorId] = (assignedCountByKarigor[it.assignedKarigorId] || 0) + (it.quantity || 1);
        }
      });

      if (Object.keys(assignedCountByKarigor).length > 0) {
        setKarigors((prev) =>
          prev.map((k) => {
            const added = assignedCountByKarigor[k.id] || 0;
            if (added > 0) {
              const active = (k.activePieces || 0) + added;
              const earned = (k.totalEarned || 0) + added * (k.ratePerPiece || 250);
              const due = Math.max(0, earned - (k.totalPaid || 0));
              return { ...k, activePieces: active, totalEarned: earned, dueBalance: due };
            }
            return k;
          })
        );
      }
    }

    setIsNewOrderModalOpen(false);
    setSelectedCustomerForOrder(null);
    setRepeatOrderForNewOrder(null);
    showToast(`অর্ডার নং #${newOrder.tokenNo} স্থায়ীভাবে সংরক্ষিত হয়েছে!`);

    // Handle follow-up action based on user selection
    if (actionOption === 'save_direct_a5' || actionOption === 'save_pdf') {
      try {
        localStorage.setItem('tailor_direct_print_order', JSON.stringify(newOrder));
      } catch {
        // ignore
      }
      const directUrl = `${window.location.origin}${window.location.pathname}?directPrint=true&orderId=${newOrder.id}&tokenNo=${newOrder.tokenNo}`;
      window.open(directUrl, '_blank');
    } else if (actionOption === 'save_print' || actionOption === true) {
      setPrintingOrder(newOrder);
    } else if (actionOption === 'save_sms') {
      setSmsModalData({
        order: newOrder,
        customer: updatedCustomer,
        defaultTemplate: 'confirmed',
      });
    }
  };

  // Assign Karigor directly from Order List (User Request)
  const handleAssignKarigorToOrderItem = (orderId: string, itemId: string, karigorId: string) => {
    const selectedKarigor = karigors.find((k) => k.id === karigorId);
    let updatedTarget: Order | null = null;

    const nextOrders = ordersRef.current.map((order) => {
      if (order.id !== orderId) return order;
      const updatedItems = order.items.map((item) => {
        if (item.id !== itemId) return item;
        const computedWage = calculateKarigorWage(item.dressType, item.styleDetails, settings).totalWage;
        const wage = item.karigorWage && item.karigorWage > 0
          ? item.karigorWage
          : computedWage > 0
          ? computedWage
          : selectedKarigor?.ratePerPiece || 185;
        return {
          ...item,
          assignedKarigorId: karigorId || undefined,
          assignedKarigorName: selectedKarigor?.name || undefined,
          karigorWage: karigorId ? wage : item.karigorWage || 0
        };
      });
      updatedTarget = {
        ...order,
        items: updatedItems,
        updatedAt: new Date().toISOString()
      };
      return updatedTarget;
    });
    ordersRef.current = nextOrders;
    setOrders(nextOrders);
    if (updatedTarget) {
      persistOrderDurable(updatedTarget, nextOrders);
    }

    if (selectedKarigor) {
      showToast(`পোশাকে কারিগর "${selectedKarigor.name}" সফলভাবে নির্ধারণ করা হয়েছে!`);
    } else {
      showToast('কারিগর বাতিল করা হয়েছে।');
    }
  };

  const handleAssignKarigorToEntireOrder = (orderId: string, karigorId: string) => {
    const selectedKarigor = karigors.find((k) => k.id === karigorId);
    let updatedTarget: Order | null = null;

    const nextOrders = ordersRef.current.map((order) => {
      if (order.id !== orderId) return order;
      const updatedItems = order.items.map((item) => {
        const computedWage = calculateKarigorWage(item.dressType, item.styleDetails, settings).totalWage;
        const wage = item.karigorWage && item.karigorWage > 0
          ? item.karigorWage
          : computedWage > 0
          ? computedWage
          : selectedKarigor?.ratePerPiece || 185;
        return {
          ...item,
          assignedKarigorId: karigorId || undefined,
          assignedKarigorName: selectedKarigor?.name || undefined,
          karigorWage: karigorId ? wage : item.karigorWage || 0
        };
      });
      updatedTarget = {
        ...order,
        items: updatedItems,
        updatedAt: new Date().toISOString()
      };
      return updatedTarget;
    });
    ordersRef.current = nextOrders;
    setOrders(nextOrders);
    if (updatedTarget) {
      persistOrderDurable(updatedTarget, nextOrders);
    }

    if (selectedKarigor) {
      showToast(`অর্ডারের সকল পোশাকে কারিগর "${selectedKarigor.name}" নির্ধারণ করা হয়েছে!`);
    }
  };

  // Assign selected garment item(s) of an order to a specific Karigor on a chosen work date
  const handleAssignOrderItemsToKarigor = (
    orderId: string,
    itemIds: string[],
    karigorId: string,
    workDate: string
  ) => {
    const selectedKarigor = karigors.find((k) => k.id === karigorId);
    if (!selectedKarigor || itemIds.length === 0) return;

    const itemIdSet = new Set(itemIds);
    let updatedTarget: Order | null = null;

    const nextOrders = ordersRef.current.map((order) => {
      if (order.id !== orderId) return order;
      const effectiveDate = workDate || order.orderDate || new Date().toISOString().split('T')[0];
      const updatedItems = order.items.map((item) => {
        if (!itemIdSet.has(item.id)) return item;
        const computedWage = calculateKarigorWage(item.dressType, item.styleDetails, settings).totalWage;
        const wage = computedWage > 0
          ? computedWage
          : item.karigorWage && item.karigorWage > 0
          ? item.karigorWage
          : selectedKarigor.ratePerPiece || 185;
        return {
          ...item,
          assignedKarigorId: karigorId,
          assignedKarigorName: selectedKarigor.name,
          karigorWage: wage,
          karigorWorkDate: effectiveDate,
        };
      });
      updatedTarget = {
        ...order,
        items: updatedItems,
        updatedAt: new Date().toISOString(),
      };
      return updatedTarget;
    });

    ordersRef.current = nextOrders;
    setOrders(nextOrders);
    if (updatedTarget) {
      persistOrderDurable(updatedTarget, nextOrders);
      showToast(
        `অর্ডার #${(updatedTarget as Order).tokenNo} এর ${itemIds.length} টি পোশাক "${selectedKarigor.name}"-এর খাতায় যুক্ত হয়েছে!`
      );
    }
  };

  const handleUpdateOrderStatus = (orderId: string, newStatus: OrderStatus) => {
    const currentOrder = ordersRef.current.find((o) => o.id === orderId);

    // User Request: "কাজের অবস্থা ডেলিভারি হয়েছে অপশনে চাপ দিলে বাকি টাকা জমা দেওয়ার অপশন দাও"
    if (newStatus === 'delivered' && currentOrder && currentOrder.dueAmount > 0) {
      setDeliveryDueOrder(currentOrder);
      return;
    }

    let updatedTarget: Order | null = null;
    const nextOrders = ordersRef.current.map((o) => {
      if (o.id !== orderId) return o;
      updatedTarget = {
        ...o,
        orderStatus: newStatus,
        deliveryDate: newStatus === 'delivered' ? new Date().toISOString().split('T')[0] : o.deliveryDate,
        updatedAt: new Date().toISOString()
      };
      return updatedTarget;
    });
    ordersRef.current = nextOrders;
    setOrders(nextOrders);
    if (updatedTarget) {
      persistOrderDurable(updatedTarget, nextOrders);
      triggerGoogleSheetSync(updatedTarget, 'status_update');
    }

    // Auto-trigger SMS modal on 'ready' or 'delivered' status
    if (currentOrder && (newStatus === 'ready' || newStatus === 'delivered')) {
      const cust = customersRef.current.find((c) => c.id === currentOrder.customerId);
      const updatedOrder = {
        ...currentOrder,
        orderStatus: newStatus,
        deliveryDate: newStatus === 'delivered' ? new Date().toISOString().split('T')[0] : currentOrder.deliveryDate,
      };
      setSmsModalData({
        order: updatedOrder,
        customer: cust,
        defaultTemplate: newStatus === 'ready' ? 'ready' : 'delivered',
      });
    }

    showToast(
      newStatus === 'ready'
        ? 'কাজের অবস্থা: রেডি / সম্পন্ন! কাস্টমারকে SMS / হোয়াটসঅ্যাপ পাঠানোর উইন্ডো প্রস্তুত।'
        : newStatus === 'delivered'
        ? 'পোশাক ডেলিভারি সম্পন্ন! ধন্যবাদ SMS পাঠানোর অপশন প্রস্তুত।'
        : 'অর্ডারের অবস্থা আপডেট করা হয়েছে।'
    );
  };

  const handleConfirmDeliveryWithPayment = (orderId: string, collectedAmount: number) => {
    const todayStr = new Date().toISOString().split('T')[0];
    const currentOrder = ordersRef.current.find((o) => o.id === orderId);
    let updatedTarget: Order | null = null;

    const nextOrders = ordersRef.current.map((o) => {
      if (o.id !== orderId) return o;
      const newAdvance = (o.advancePaid || 0) + collectedAmount;
      const newDue = Math.max(0, o.totalAmount - newAdvance);
      updatedTarget = {
        ...o,
        orderStatus: 'delivered',
        deliveryDate: todayStr,
        advancePaid: newAdvance,
        dueAmount: newDue,
        paymentStatus: newDue === 0 ? 'paid' : newAdvance > 0 ? 'partial' : 'due',
        updatedAt: new Date().toISOString()
      };
      return updatedTarget;
    });
    ordersRef.current = nextOrders;
    setOrders(nextOrders);
    if (updatedTarget) {
      persistOrderDurable(updatedTarget, nextOrders);
      triggerGoogleSheetSync(updatedTarget, 'delivery_payment', collectedAmount);
    }

    setDeliveryDueOrder(null);

    if (collectedAmount > 0) {
      showToast(`পোশাক ডেলিভারি সম্পন্ন! এবং ৳${collectedAmount} টাকা জমা গ্রহণ হয়েছে।`);
    } else {
      showToast('পোশাক ডেলিভারি সম্পন্ন হয়েছে (বকেয়া অপরিবর্তিত রাখা হয়েছে)।');
    }

    // Trigger SMS modal with updated financial data
    if (currentOrder) {
      const cust = customersRef.current.find((c) => c.id === currentOrder.customerId);
      const newAdvance = (currentOrder.advancePaid || 0) + collectedAmount;
      const newDue = Math.max(0, currentOrder.totalAmount - newAdvance);
      const finalOrder: Order = {
        ...currentOrder,
        orderStatus: 'delivered',
        deliveryDate: todayStr,
        advancePaid: newAdvance,
        dueAmount: newDue,
        paymentStatus: newDue === 0 ? 'paid' : newAdvance > 0 ? 'partial' : 'due',
        updatedAt: new Date().toISOString()
      };
      setSmsModalData({
        order: finalOrder,
        customer: cust,
        defaultTemplate: 'delivered',
      });
    }
  };

  const handleUpdatePayment = (orderId: string, additionalAmount: number) => {
    let updatedTarget: Order | null = null;
    const nextOrders = ordersRef.current.map((o) => {
      if (o.id !== orderId) return o;
      const newAdvance = (o.advancePaid || 0) + additionalAmount;
      const newDue = Math.max(0, o.totalAmount - newAdvance);
      updatedTarget = {
        ...o,
        advancePaid: newAdvance,
        dueAmount: newDue,
        paymentStatus: newDue === 0 ? 'paid' : 'partial',
        updatedAt: new Date().toISOString()
      };
      return updatedTarget;
    });
    ordersRef.current = nextOrders;
    setOrders(nextOrders);
    if (updatedTarget) {
      persistOrderDurable(updatedTarget, nextOrders);
      triggerGoogleSheetSync(updatedTarget, 'payment', additionalAmount);
    }
    showToast(`৳${additionalAmount} টাকা জমা গ্রহণ সম্পন্ন হয়েছে!`);
  };

  const handleDataRestored = (restoredCustomers: Customer[], restoredOrders: Order[]) => {
    const sorted = sortOrdersSerialLatestTop(restoredOrders);
    clearTombstonesForRestoreSync();
    customersRef.current = restoredCustomers;
    ordersRef.current = sorted;
    setCustomers(restoredCustomers);
    setOrders(sorted);
    saveCustomersMirrorSync(restoredCustomers);
    saveOrdersMirrorSync(sorted);
    saveIDBCustomers(restoredCustomers).catch(console.error);
    saveIDBOrders(sorted).catch(console.error);
    showToast('লোকাল ড্রাইভ থেকে ডাটাবেজ সফলভাবে রিস্টোর হয়েছে!');
  };

  const handleQuickBackup = async () => {
    try {
      const res = await exportBackupToLocalDrive(customers, orders, karigors, karigorPayments);
      if (res.success) {
        showToast(`পিসির লোকাল ড্রাইভে ফাইল সেভ হয়েছে: ${res.filename}`);
      }
    } catch (err) {
      console.error(err);
      showToast('ব্যাকআপ নিতে ব্যর্থ হয়েছে।');
    }
  };

  const currentThemeClass =
    settings.theme === 'monochrome_soft'
      ? 'theme-monochrome-soft'
      : settings.theme === 'emerald_nature'
      ? 'theme-emerald'
      : settings.theme === 'warm_sepia'
      ? 'theme-sepia'
      : '';

  // Standalone Direct Print View (100% free from Google AI Studio shell, Remix, Device, or external headers)
  const isDirectPrintRequested = typeof window !== 'undefined' && (
    new URLSearchParams(window.location.search).get('directPrint') === 'true' ||
    new URLSearchParams(window.location.search).has('printOrder')
  );

  if (directPrintOrder) {
    return <DirectPrintPage order={directPrintOrder} settings={settings} />;
  }

  if (isDirectPrintRequested) {
    if (!isLoaded) {
      return (
        <div className="min-h-screen bg-white flex flex-col items-center justify-center p-4 font-['Hind_Siliguri',sans-serif]">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-3" />
          <p className="text-sm font-bold text-slate-700">মেমো প্রিন্ট তথ্য প্রস্তুত হচ্ছে...</p>
        </div>
      );
    }
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 text-center font-['Hind_Siliguri',sans-serif]">
        <div className="max-w-md bg-white border border-slate-200 rounded-2xl p-6 shadow-md">
          <p className="text-base font-bold text-slate-800 mb-2">মেমো পাওয়া যায়নি</p>
          <p className="text-xs text-slate-500 mb-4">অর্ডারটি খুঁজে পাওয়া যায়নি বা মেমো লিঙ্কটি সঠিক নয়।</p>
          <a
            href="/"
            className="inline-block px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition"
          >
            মূল ড্যাশবোর্ডে ফিরে যান
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-gradient-to-br from-slate-50 via-slate-100/60 to-teal-50/25 text-slate-800 flex flex-col font-['Hind_Siliguri',system-ui,sans-serif] selection:bg-emerald-600 selection:text-white transition-colors duration-300 ${currentThemeClass}`}>
      {/* Top Main Navigation Header with 4 Sheets */}
      <div className="print:hidden">
        <Header
          activeTab={activeTab}
          setActiveTab={handleTabChange}
          onQuickBackup={handleQuickBackup}
          orderCount={orders.length}
          karigorCount={karigors.length}
          settings={settings}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenUserGuide={() => setIsUserGuideOpen(true)}
          orders={orders}
          customers={customers}
          onOpenPrintMemo={(order) => setPrintingOrder(order)}
          onViewCustomer={(customer) => {
            setViewingCustomerHistory(customer);
          }}
          onSearchSubmit={(query, field) => {
            setOrderListSearchTerm(query);
            setOrderListSearchField(field || 'all');
            handleTabChange('orders');
          }}
          onOpenNewOrder={() => {
            setSelectedCustomerForOrder(null);
            setRepeatOrderForNewOrder(null);
            setIsNewOrderModalOpen(true);
          }}
          isSheetPendingOrOffline={!isOnline || pendingSheetCount > 0 || lastSheetSyncFailed}
          pendingSheetCount={pendingSheetCount}
          onSyncPendingNow={handleFlushPendingSheetQueue}
          onOpenSheetSetup={() => setIsSheetSetupOpen(true)}
        />
      </div>

      {/* Global Navigation Back Bar */}
      <div className="bg-white/70 backdrop-blur-xs border-b border-slate-200/80 px-3 sm:px-6 py-2 shadow-2xs print:hidden">
        <div className="max-w-7xl mx-auto flex items-center justify-between text-xs">
          <button
            onClick={handleGoBack}
            id="btn-global-back"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-bold border border-slate-300/80 shadow-2xs transition-all cursor-pointer hover:border-blue-400 hover:text-blue-700 active:scale-98"
            title="পূর্ববর্তী মেনু বা অবস্থায় ফিরে যান (ভুল ক্লিক সংশোধনের ব্যাক অপশন)"
          >
            <ArrowLeft className="w-4 h-4 text-blue-600" />
            <span>পেছনে ফিরে যান (Back)</span>
          </button>

          <div className="flex items-center gap-2 text-slate-500 font-medium">
            <span>বর্তমান অবস্থান:</span>
            <span className={`font-bold px-3 py-0.5 rounded-lg border shadow-2xs flex items-center gap-1.5 ${
              activeTab === 'dashboard'
                ? 'bg-blue-50 text-blue-800 border-blue-200'
                : activeTab === 'orders'
                ? 'bg-violet-50 text-violet-800 border-violet-200'
                : activeTab === 'karigor'
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : activeTab === 'pricing'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-cyan-50 text-cyan-800 border-cyan-200'
            }`}>
              <span className={`w-2 h-2 rounded-full ${
                activeTab === 'dashboard' ? 'bg-blue-600' :
                activeTab === 'orders' ? 'bg-violet-600' :
                activeTab === 'karigor' ? 'bg-amber-600' :
                activeTab === 'pricing' ? 'bg-emerald-600' : 'bg-cyan-600'
              }`} />
              {activeTab === 'dashboard' && '১. ড্যাশবোর্ড'}
              {activeTab === 'orders' && '২. অর্ডার তালিকা'}
              {activeTab === 'karigor' && '৩. কারিগর ম্যানেজমেন্ট'}
              {activeTab === 'pricing' && '৪. কারিগর মজুরি'}
              {activeTab === 'backup' && 'লোকাল ড্রাইভ'}
            </span>
          </div>
        </div>
      </div>

      {/* Main App Sheets Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-5 space-y-5 print:hidden">
        {/* Sheet 1: ড্যাশবোর্ড (Dashboard with 3-day delivery, 60-day overdue, popular orders, and stats) */}
        {activeTab === 'dashboard' && (
          <Dashboard
            orders={orders}
            customers={customers}
            karigors={karigors}
            settings={settings}
            onOpenNewOrder={() => {
              setSelectedCustomerForOrder(null);
              setRepeatOrderForNewOrder(null);
              setIsNewOrderModalOpen(true);
            }}
            onOpenPrintMemo={(ord) => setPrintingOrder(ord)}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onNavigateToTab={(tab) => handleTabChange(tab)}
            onOpenSmsModal={handleOpenSmsModal}
            onOpenUserGuide={() => setIsUserGuideOpen(true)}
            googleSheetUrl={sheetConfig.sheetUrl}
            onOpenSheetConfig={() => setIsSheetSetupOpen(true)}
          />
        )}

        {/* Sheet 2: অর্ডার তালিকা (Full orders directory, filtering, tokens, payment, status and Karigor management) */}
        {activeTab === 'orders' && (
          <OrderList
            orders={orders}
            karigors={karigors}
            initialSearchTerm={orderListSearchTerm}
            initialSearchField={orderListSearchField}
            onAssignKarigorToItem={handleAssignKarigorToOrderItem}
            onAssignKarigorToOrder={handleAssignKarigorToEntireOrder}
            onOpenPrintModal={(order) => setPrintingOrder(order)}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onUpdatePayment={handleUpdatePayment}
            onOpenSmsModal={handleOpenSmsModal}
            onDeleteOrder={(order) => setOrderToDelete(order)}
            onEditMeasurement={(order) => {
              const cust = customers.find((c) => c.id === order.customerId) || null;
              setEditingCustomer(cust);
              setEditingOrder(order);
            }}
            onRepeatOrder={(order) => {
              const cust = customers.find((c) => c.id === order.customerId) || null;
              setSelectedCustomerForOrder(cust);
              setRepeatOrderForNewOrder(order);
              setIsNewOrderModalOpen(true);
            }}
            onOpenNewOrderModal={() => {
              setSelectedCustomerForOrder(null);
              setRepeatOrderForNewOrder(null);
              setIsNewOrderModalOpen(true);
            }}
          />
        )}

        {/* Sheet 4: কারিগর ম্যানেজমেন্ট (Tailor artisan tracking, piece wages, and running cut/sew tasks) */}
        {activeTab === 'karigor' && (
          <KarigorManagement
            karigors={karigors}
            orders={orders}
            payments={karigorPayments}
            settings={settings}
            onSaveKarigors={(updated) => setKarigors(updated)}
            onSavePayments={(updated) => setKarigorPayments(updated)}
            onAssignOrderItemsToKarigor={handleAssignOrderItemsToKarigor}
            onUpdateOrderStatus={handleUpdateOrderStatus}
          />
        )}

        {/* Sheet 5: কারিগর মজুরি (Condition-based Karigor Wages & Design Rules) */}
        {activeTab === 'pricing' && (
          <ProductPricingView
            settings={settings}
            onSaveSettings={handleSaveSettings}
            onOpenNewOrderWithDress={(dressType, styleDetails, customRate) => {
              setSelectedCustomerForOrder(null);
              setRepeatOrderForNewOrder(null);
              setPreselectedDressType(dressType);
              setPreselectedStyleDetails(styleDetails);
              setPreselectedMakingRate(customRate);
              setPreselectedCatalogTitle(undefined);
              setIsNewOrderModalOpen(true);
            }}
          />
        )}

        {/* Supplementary Utility Sheet: লোকাল ড্রাইভ ব্যাকআপ */}
        {activeTab === 'backup' && (
          <LocalDriveBackup
            customers={customers}
            orders={orders}
            onDataRestored={handleDataRestored}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 bg-white py-5 px-4 text-xs text-slate-500 shadow-xs print:hidden">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full overflow-hidden border border-blue-200 p-0.5 bg-white shrink-0 shadow-xs">
              <img
                src={settings.shopInfo.logoUrl || '/logo.png'}
                alt={`${settings.shopInfo.name} Logo`}
                className="w-full h-full object-contain rounded-full"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/logo.png';
                }}
              />
            </div>
            <p className="text-left text-slate-700">
              © {new Date().getFullYear()} <strong className="text-blue-900">{settings.shopInfo.name}</strong> • {settings.shopInfo.specialty}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <PWAInstallButton />
            <p className="text-[11px] text-slate-500 text-center sm:text-right">
              {settings.shopInfo.address} • প্রোপাইটার: {settings.shopInfo.proprietor} • {settings.shopInfo.phone}
            </p>
          </div>
        </div>
      </footer>

      {/* Floating Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.95 }}
            transition={{ duration: 0.22 }}
            className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 text-white font-bold text-xs sm:text-sm shadow-xl border border-emerald-500"
          >
            <CheckCircle className="w-4 h-4 text-white shrink-0" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 1: New Order & Customer Modal with 10 dress types & conditional design options */}
      <AnimatePresence>
        {isNewOrderModalOpen && (
          <NewOrderModal
            existingCustomers={customers}
            existingOrders={orders}
            selectedCustomer={selectedCustomerForOrder}
            repeatOrder={repeatOrderForNewOrder}
            karigors={karigors}
            shopLogoUrl={settings.shopInfo.logoUrl}
            settings={settings}
            initialDressType={preselectedDressType}
            initialStyleDetails={preselectedStyleDetails}
            initialMakingRate={preselectedMakingRate}
            initialCatalogTitle={preselectedCatalogTitle}
            onClose={() => {
              setIsNewOrderModalOpen(false);
              setSelectedCustomerForOrder(null);
              setRepeatOrderForNewOrder(null);
              setPreselectedDressType(undefined);
              setPreselectedStyleDetails(undefined);
              setPreselectedMakingRate(undefined);
              setPreselectedCatalogTitle(undefined);
            }}
            onSaveOrder={(order, customer, actionOption) => {
              setPreselectedDressType(undefined);
              setPreselectedStyleDetails(undefined);
              setPreselectedMakingRate(undefined);
              setPreselectedCatalogTitle(undefined);
              handleSaveOrder(order, customer, actionOption);
            }}
          />
        )}
      </AnimatePresence>

      {/* Modal 2: Print Cash Memo / Cutting Slip Modal */}
      <AnimatePresence>
        {printingOrder && (
          <PrintMemoModal
            order={printingOrder}
            customer={customers.find((c) => c.id === printingOrder.customerId)}
            settings={settings}
            onClose={() => setPrintingOrder(null)}
          />
        )}
      </AnimatePresence>

      {/* Modal 3: Customer History & Past Orders Modal */}
      <AnimatePresence>
        {viewingCustomerHistory && (
          <CustomerHistoryModal
            customer={viewingCustomerHistory}
            orders={orders}
            onClose={() => setViewingCustomerHistory(null)}
            onAddNewOrder={(customer) => {
              setViewingCustomerHistory(null);
              setSelectedCustomerForOrder(customer);
              setRepeatOrderForNewOrder(null);
              setIsNewOrderModalOpen(true);
            }}
            onRepeatOrder={(customer, ord) => {
              setViewingCustomerHistory(null);
              setSelectedCustomerForOrder(customer);
              setRepeatOrderForNewOrder(ord);
              setIsNewOrderModalOpen(true);
            }}
            onPrintOrder={(ord) => {
              setPrintingOrder(ord);
            }}
            onEditCustomer={(cust, ord) => {
              setEditingCustomer(cust);
              setEditingOrder(ord || null);
            }}
            onDeleteCustomer={(cust) => {
              setCustomerToDelete(cust);
            }}
          />
        )}
      </AnimatePresence>

      {/* Modal 4: Customer SMS / WhatsApp Notification Modal */}
      <AnimatePresence>
        {smsModalData && (
          <CustomerSmsModal
            order={smsModalData.order}
            customer={smsModalData.customer}
            defaultTemplate={smsModalData.defaultTemplate}
            onClose={() => setSmsModalData(null)}
          />
        )}
      </AnimatePresence>

      {/* Modal 5: Edit / View Customer Info, Full Measurements & Design Modal */}
      <AnimatePresence>
        {(editingCustomer || editingOrder) && (
          <EditCustomerModal
            customer={editingCustomer}
            order={editingOrder}
            customerOrders={orders.filter((o) =>
              editingCustomer
                ? o.customerId === editingCustomer.id
                : editingOrder
                ? o.customerId === editingOrder.customerId
                : false
            )}
            designOptions={settings.designOptions}
            settings={settings}
            onClose={() => {
              setEditingCustomer(null);
              setEditingOrder(null);
            }}
            onSaveCustomer={handleSaveEditedCustomer}
            onSaveOrder={handleSaveEditedOrder}
            onOpenPrintMemo={(ord) => setPrintingOrder(ord)}
            onDeleteCustomer={(cust) => setCustomerToDelete(cust)}
          />
        )}
      </AnimatePresence>

      {/* Modal 6: Customer Due Payment Collection Modal */}
      <AnimatePresence>
        {customerPayingDue && (
          <AddCustomerPaymentModal
            customer={customerPayingDue}
            orders={orders}
            onClose={() => setCustomerPayingDue(null)}
            onUpdatePayment={handleUpdatePayment}
          />
        )}
      </AnimatePresence>

      {/* Modal 7: Delivery Due Payment Modal (User Request: কাজের অবস্থা ডেলিভারি হয়েছে অপশনে চাপ দিলে বাকি টাকা জমা দেওয়ার অপশন) */}
      <AnimatePresence>
        {deliveryDueOrder && (
          <DeliveryDuePaymentModal
            order={deliveryDueOrder}
            customer={customers.find((c) => c.id === deliveryDueOrder.customerId)}
            onClose={() => setDeliveryDueOrder(null)}
            onConfirmDeliveryWithPayment={handleConfirmDeliveryWithPayment}
          />
        )}
      </AnimatePresence>

      {/* Modal 8: Delete Customer Confirmation Modal (User Request: কাস্টমার ডিলিট ও সতর্কতা পপআপ) */}
      <AnimatePresence>
        {customerToDelete && (
          <DeleteCustomerConfirmationModal
            customer={customerToDelete}
            orders={orders}
            onClose={() => setCustomerToDelete(null)}
            onConfirmDelete={handleConfirmDeleteCustomer}
          />
        )}
      </AnimatePresence>

      {/* Modal 9: Delete Order Confirmation Modal (User Request: অর্ডার তালিকা থেকেও তালিকা মুছে ফেলার অপশন দাও) */}
      <AnimatePresence>
        {orderToDelete && (
          <DeleteOrderConfirmationModal
            order={orderToDelete}
            onClose={() => setOrderToDelete(null)}
            onConfirmDelete={handleConfirmDeleteOrder}
          />
        )}
      </AnimatePresence>

      {/* Modal 10: Settings Modal */}
      <AnimatePresence>
        {isSettingsOpen && (
          <SettingsModal
            settings={settings}
            onClose={() => setIsSettingsOpen(false)}
            onSaveSettings={handleSaveSettings}
          />
        )}
      </AnimatePresence>

      {/* Modal 8: User Guide Modal (ব্যবহারবিধি ও নির্দেশিকা) */}
      <AnimatePresence>
        {isUserGuideOpen && (
          <UserGuideModal
            isOpen={isUserGuideOpen}
            onClose={() => setIsUserGuideOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Modal 11: Google Sheet Setup & Backup Link Modal */}
      <AnimatePresence>
        {isSheetSetupOpen && (
          <GoogleSheetSetupModal
            config={sheetConfig}
            pendingCount={pendingSheetCount}
            isOnline={isOnline}
            onSaveConfig={handleSaveGoogleSheetConfig}
            onSyncPendingNow={handleFlushPendingSheetQueue}
            onClose={() => setIsSheetSetupOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
