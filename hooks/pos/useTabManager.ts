import { useState, useCallback, useMemo, useRef } from 'react';
import type { InvoiceTab } from '@/types/pos';

// ==================== مدير التبويبات ====================
// يدير إنشاء/حذف/تسمية تبويبات الفواتير المتعددة

const createTab = (counterRef: React.RefObject<number>): InvoiceTab => ({
  id: counterRef.current++,
  label: `فاتورة ${counterRef.current - 1}`,
  cart: [],
  customer: null,
  discount: 0,
  discountType: 'amount',
  pointsToUse: 0,
  paymentMethod: 'cash',
  appliedCodes: [],
  isStoreUse: false,
  storeUseReason: '',
  useWallet: false,
  mixedAmounts: { cash: 0, vodafone: 0, transfer: 0, card: 0 },
});

export function useTabManager() {
  const tabIdCounterRef = useRef(1);
  const [tabs, setTabs] = useState<InvoiceTab[]>(() => [createTab(tabIdCounterRef)]);
  const [activeTabId, setActiveTabId] = useState(1);
  const [editingTabId, setEditingTabId] = useState<number | null>(null);
  const [editingTabLabel, setEditingTabLabel] = useState('');

  const activeTab = useMemo(
    () => tabs.find(t => t.id === activeTabId) || tabs[0],
    [tabs, activeTabId],
  );

  const updateActiveTab = useCallback(
    (updater: (tab: InvoiceTab) => InvoiceTab) => {
      setTabs(prev => prev.map(t => (t.id === activeTabId ? updater(t) : t)));
    },
    [activeTabId],
  );

  const addTab = useCallback(() => {
    const t = createTab(tabIdCounterRef);
    setTabs(prev => [...prev, t]);
    setActiveTabId(t.id);
  }, []);

  const removeTab = useCallback(
    (id: number) => {
      setTabs(prev => {
        if (prev.length <= 1) return prev;
        const remaining = prev.filter(t => t.id !== id);
        if (activeTabId === id && remaining.length) setActiveTabId(remaining[0].id);
        return remaining;
      });
    },
    [activeTabId],
  );

  const handleTabDoubleClick = useCallback((tab: InvoiceTab) => {
    setEditingTabId(tab.id);
    setEditingTabLabel(tab.label);
  }, []);

  const commitTabRename = useCallback(() => {
    if (editingTabId !== null && editingTabLabel.trim()) {
      setTabs(prev =>
        prev.map(t =>
          t.id === editingTabId ? { ...t, label: editingTabLabel.trim() } : t,
        ),
      );
    }
    setEditingTabId(null);
    setEditingTabLabel('');
  }, [editingTabId, editingTabLabel]);

  /** إعادة تعيين التبويب النشط بعد تأكيد فاتورة */
  const resetActiveTab = useCallback(() => {
    updateActiveTab(tab => ({
      ...tab,
      cart: [],
      discount: 0,
      pointsToUse: 0,
      customer: null,
      appliedCodes: [],
      isStoreUse: false,
      storeUseReason: '',
      useWallet: false,
    }));
  }, [updateActiveTab]);

  return {
    tabs,
    activeTabId,
    activeTab,
    setActiveTabId,
    editingTabId,
    editingTabLabel,
    setEditingTabId,
    setEditingTabLabel,
    addTab,
    removeTab,
    handleTabDoubleClick,
    commitTabRename,
    updateActiveTab,
    resetActiveTab,
  };
}
