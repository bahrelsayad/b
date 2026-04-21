import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { toast } from 'sonner';
import { useSoundEffects } from '@/hooks/useSoundEffects';
import { validateQuantity } from '@/lib/pos-utils';
import type { Product, CartItem, Customer, InvoiceRecord, LastInvoiceShareData } from '@/types/pos';

// ==================== Custom Hooks ====================
import { useTabManager } from '@/hooks/pos/useTabManager';
import { useCartCalculations } from '@/hooks/pos/useCartCalculations';
import { useDiscountCodes } from '@/hooks/pos/useDiscountCodes';
import { useInvoiceOperations, useOfflineSync } from '@/hooks/pos/useInvoiceSubmit';
import { useCustomerSearch } from '@/hooks/pos/useCustomerSearch';
import { useInvoiceSharing } from '@/hooks/pos/useInvoiceSharing';

// ==================== Components ====================
import OfflineBanner from '@/components/pos/OfflineBanner';
import POSTabBar from '@/components/pos/POSTabBar';
import POSProductGrid from '@/components/pos/POSProductGrid';
import CartPanel from '@/components/pos/POSCartPanel';
import BarcodeScanner from '@/components/pos/BarcodeScanner';
import KeyboardShortcutsDialog from '@/components/pos/KeyboardShortcutsDialog';
import CustomPriceDialog from '@/components/pos/CustomPriceDialog';
import NewCustomerDialog from '@/components/pos/NewCustomerDialog';
import ShareInvoiceDialog from '@/components/pos/ShareInvoiceDialog';
import MobileBottomNav from '@/components/pos/MobileBottomNav';
import { cn } from '@/lib/utils';
// ==================== POSPage ====================
export default function POSPage() {
  const soundEffects = useSoundEffects();
  // ── الحالة الأساسية ──
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('الكل');
  const [mobileTab, setMobileTab] = useState<'products' | 'cart'>('products');
  const [cashGiven, setCashGiven] = useState('');
  const [showScanner, setShowScanner] = useState(false);
  const [showShortcutsDialog, setShowShortcutsDialog] = useState(false);
  const [priceDialogItem, setPriceDialogItem] = useState<Product | null>(null);
  const [customPrice, setCustomPrice] = useState(0);
  const [onlineStatus, setOnlineStatus] = useState(navigator.onLine);
  const [showMixedPaymentDialog, setShowMixedPaymentDialog] = useState(false);
  const [addChangeToWallet, setAddChangeToWallet] = useState(false);
  const [lastInvoiceData, setLastInvoiceData] = useState<LastInvoiceShareData | null>(null);
  const [showShareDialog, setShowShareDialog] = useState(false);
  const barcodeInputRef = useRef('');
  const barcodeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [settings, setSettings] = useState<Record<string, number>>({
    points_earn_rate: 10, points_redeem_rate: 10, min_points_redeem: 100, max_points_per_invoice: 500,
  });

  // ── Hooks ──
  const tabMgr = useTabManager();
  const customerSearch = useCustomerSearch(onlineStatus);
  const posSync = usePOSSync({ onlineStatus, setProducts, setSettings });
  const invoiceOps = useInvoiceOperations(tabMgr.updateActiveTab, setProducts);

  const { discountCode, setDiscountCode, applyingCode, discountCodePreview, applyCode, removeCode } =
    useDiscountCodes({ activeTab: tabMgr.activeTab, updateActiveTab: tabMgr.updateActiveTab, soundEffects });

  useOfflineSync(onlineStatus, invoiceOps.saveInvoiceToCloud, invoiceOps.fetchInvoiceNumber);

  const { buildWhatsAppMessage, shareOnWhatsApp, printReceipt } = useInvoiceSharing(lastInvoiceData, setShowShareDialog);

  const settingsObj = useMemo(() => ({
    points_earn_rate: settings.points_earn_rate || 10,
    points_redeem_rate: settings.points_redeem_rate || 10,
    min_points_redeem: settings.min_points_redeem || 100,
    max_points_per_invoice: settings.max_points_per_invoice || 500,
  }), [settings]);

  const calc = useCartCalculations(tabMgr.activeTab, settingsObj, cashGiven);

  const filteredProducts = useMemo(() => {
    let filtered = products.filter(p => p.name.includes(search) || (p.barcode && p.barcode.includes(search)));
    if (category === 'خدمات') filtered = filtered.filter(p => p.type === 'service');
    else if (category === 'بدون تصنيف') filtered = filtered.filter(p => !p.category && p.type !== 'service');
    else if (category !== 'الكل') filtered = filtered.filter(p => p.category === category);
    return filtered;
  }, [products, search, category]);

  // ── أحداث ──
  useEffect(() => {
    const on = () => setOnlineStatus(true);
    const off = () => setOnlineStatus(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  useEffect(() => { if (tabMgr.activeTab.paymentMethod !== 'cash') setCashGiven(''); }, [tabMgr.activeTab.paymentMethod]);

  // ── اختصارات ──
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') { e.preventDefault(); document.querySelector<HTMLInputElement>('input[placeholder*="بحث"]')?.focus(); return; }
      if (e.key === 'F3') { e.preventDefault(); setShowScanner(true); return; }
      if (e.key === 'F5') { e.preventDefault(); if (tabMgr.activeTab.cart.length > 0 && !invoiceOps.processing) document.getElementById('confirm-invoice-btn')?.click(); return; }
      if (e.ctrlKey && e.key === 'n') { e.preventDefault(); tabMgr.addTab(); return; }
      if (e.key === 'Enter' && barcodeInputRef.current) {
        const barcode = barcodeInputRef.current.trim();
        if (barcode) {
          const p = products.find(pr => pr.barcode === barcode);
          if (p) { addToCart(p); setSearch(''); barcodeInputRef.current = ''; }
          else { toast.error(`باركود غير موجود: ${barcode}`); soundEffects.playError(); }
        }
        barcodeInputRef.current = '';
      } else if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey && document.activeElement?.tagName !== 'INPUT') {
        barcodeInputRef.current += e.key;
        if (barcodeTimeoutRef.current) clearTimeout(barcodeTimeoutRef.current);
        barcodeTimeoutRef.current = setTimeout(() => { barcodeInputRef.current = ''; }, 200);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => { window.removeEventListener('keydown', handleKeyDown); if (barcodeTimeoutRef.current) clearTimeout(barcodeTimeoutRef.current); };
  }, [products, tabMgr.activeTab.cart.length, invoiceOps.processing, soundEffects, tabMgr.addTab]);

  // ── عمليات السلة ──
  const addToCart = useCallback((product: Product) => {
    soundEffects.playClick();
    if (!product.fixed_price) { setPriceDialogItem(product); setCustomPrice(product.sell_price > 0 ? product.sell_price : 0); return; }
    tabMgr.updateActiveTab(tab => {
      const lp = products.find(p => p.id === product.id) || product;
      const ex = tab.cart.find(i => i.product.id === lp.id && i.unit_price === lp.sell_price);
      if (!validateQuantity(lp, 1, ex?.quantity || 0)) return tab;
      if (ex) return { ...tab, cart: tab.cart.map(i => i === ex ? { ...i, quantity: i.quantity + 1 } : i) };
      return { ...tab, cart: [...tab.cart, { product: lp, quantity: 1, unit_price: lp.sell_price }] };
    });
    if (window.innerWidth < 1024) toast.success(`${product.name} أُضيف`, { duration: 1000 });
  }, [tabMgr.updateActiveTab, products, soundEffects]);

  const addItemWithPrice = useCallback((product: Product, price: number) => {
    if (price <= 0) { toast.error('يجب أن يكون السعر أكبر من صفر'); soundEffects.playError(); return; }
    tabMgr.updateActiveTab(tab => {
      const lp = products.find(p => p.id === product.id) || product;
      const ex = tab.cart.find(i => i.product.id === lp.id && i.unit_price === price);
      if (ex) { if (!validateQuantity(lp, 1, ex.quantity)) return tab; return { ...tab, cart: tab.cart.map(i => i === ex ? { ...i, quantity: i.quantity + 1 } : i) }; }
      return { ...tab, cart: [...tab.cart, { product: lp, quantity: 1, unit_price: price }] };
    });
    soundEffects.playClick();
  }, [tabMgr.updateActiveTab, products, soundEffects]);

  const updateQty = useCallback((index: number, q: number) => {
    tabMgr.updateActiveTab(tab => {
      const item = tab.cart[index]; if (!item) return tab;
      const delta = q - item.quantity;
      if (delta > 0) { const lp = products.find(p => p.id === item.product.id) || item.product; if (!validateQuantity(lp, delta, item.quantity)) return tab; }
      const c = [...tab.cart]; c[index] = { ...item, quantity: Math.max(1, q) }; return { ...tab, cart: c };
    });
  }, [tabMgr.updateActiveTab, products]);

  const removeItem = useCallback((index: number) => {
    soundEffects.playError();
    tabMgr.updateActiveTab(tab => ({ ...tab, cart: tab.cart.filter((_, i) => i !== index) }));
  }, [tabMgr.updateActiveTab, soundEffects]);

  const handleBarcodeDetected = useCallback((code: string) => {
    const p = products.find(pr => pr.barcode === code);
    if (p) { addToCart(p); toast.success(`✅ تم مسح: ${p.name}`); }
    else { toast.error(`❌ "${code}" غير موجود`); soundEffects.playError(); }
  }, [products, addToCart, soundEffects]);

  const handleSelectCustomer = useCallback((c: Customer) => {
    tabMgr.updateActiveTab(tab => ({ ...tab, customer: c }));
    customerSearch.setCustomers([]);
    customerSearch.setCustomerSearch('');
  }, [tabMgr.updateActiveTab, customerSearch]);

  // ── تأكيد الفاتورة ──
  const handleConfirm = useCallback(async () => {
    const tab = tabMgr.activeTab;
    if (tab.cart.length === 0) { toast.error('السلة فارغة'); soundEffects.playError(); return; }
    for (const item of tab.cart) {
      if (item.unit_price <= 0) { toast.error(`سعر "${item.product.name}" غير صالح`); soundEffects.playError(); return; }
    }

    invoiceOps.setProcessing(true);
    try {
      const invoiceData: InvoiceRecord = {
        id: crypto.randomUUID(), type: tab.isStoreUse ? 'store_use' : 'sale', tab,
        subtotal: calc.subtotal, discountAmount: calc.discountAmount,
        pointsDiscount: calc.pointsDiscount, walletDeduction: calc.walletDeduction,
        finalTotal: calc.finalTotal, pointsEarned: calc.pointsEarned,
        customerId: tab.customer?.id || null, createdAt: new Date().toISOString(),
        userId: invoiceOps.user?.id,
      };

      if (onlineStatus) {
        const { saveInvoiceToCloud, fetchInvoiceNumber, updateLocalStateAfterSale } = invoiceOps;
        const rpcData = await saveInvoiceToCloud(invoiceData);
        let invNum = rpcData.invoice_number || await fetchInvoiceNumber(rpcData.id);
        if (!invNum) invNum = rpcData.id.slice(0, 8).toUpperCase();
        posSync.setLastInvoiceNumber(invNum);

        if (!tab.isStoreUse) {
          const wb = tab.customer ? Math.max(0, (tab.customer.wallet_balance || 0) - calc.walletDeduction) : 0;
          setLastInvoiceData({
            id: rpcData.id, invoiceNumber: invNum, items: tab.cart, customer: tab.customer,
            subtotal: calc.subtotal, discountAmount: calc.discountAmount,
            pointsDiscount: calc.pointsDiscount, walletDeduction: calc.walletDeduction,
            finalTotal: calc.finalTotal, pointsEarned: calc.pointsEarned,
            totalPoints: tab.customer ? tab.customer.points - tab.pointsToUse + calc.pointsEarned : 0,
            walletBalance: wb + (addChangeToWallet && calc.changeAmount ? calc.changeAmount : 0),
            walletAdded: addChangeToWallet && calc.changeAmount ? calc.changeAmount : 0,
          });
          setShowShareDialog(true);
        }

        toast.success(invNum ? `تم حفظ الفاتورة #${invNum} ✅` : 'تم حفظ الفاتورة ✅');
        soundEffects.playSuccess();
        updateLocalStateAfterSale(invoiceData);
        posSync.refreshTodayStats();

        if (addChangeToWallet && calc.changeAmount && calc.changeAmount > 0 && tab.customer) {
          const { supabase } = await import('@/integrations/supabase/client');
          await supabase.from('customers')
            .update({ wallet_balance: Math.max(0, (tab.customer.wallet_balance || 0) - calc.walletDeduction) + calc.changeAmount })
            .eq('id', tab.customer.id);
        }
      } else {
        const { addToSyncQueue } = await import('@/lib/offlineDb');
        await addToSyncQueue('invoice', invoiceData);
        toast.success('تم الحفظ محليًا — سيتم المزامنة');
        soundEffects.playSuccess();
        if (tab.customer) {
          const uc = { ...tab.customer };
          uc.points = (uc.points || 0) - tab.pointsToUse + calc.pointsEarned;
          uc.total_spent = (uc.total_spent || 0) + calc.finalTotal + calc.walletDeduction;
          if (calc.walletDeduction > 0) uc.wallet_balance = (uc.wallet_balance || 0) - calc.walletDeduction;
          tabMgr.updateActiveTab(t => ({ ...t, customer: uc }));
        }
      }

      tabMgr.resetActiveTab();
      customerSearch.setCustomerSearch(''); setDiscountCode(''); setCashGiven('');
      setMobileTab('products'); setAddChangeToWallet(false);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'خطأ في حفظ الفاتورة');
      soundEffects.playError();
    } finally { invoiceOps.setProcessing(false); }
  }, [tabMgr, calc, onlineStatus, invoiceOps, posSync, addChangeToWallet, soundEffects, customerSearch, setDiscountCode, setMobileTab]);

  // ==================== واجهة المستخدم ====================
  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-slate-100 to-slate-50 dark:from-zinc-950 dark:to-zinc-900" dir="rtl">
      {!onlineStatus && <OfflineBanner />}
      <POSTabBar
        tabs={tabMgr.tabs} activeTabId={tabMgr.activeTabId} setActiveTabId={tabMgr.setActiveTabId}
        addTab={tabMgr.addTab} removeTab={tabMgr.removeTab} handleTabDoubleClick={tabMgr.handleTabDoubleClick}
        editingTabId={tabMgr.editingTabId} editingTabLabel={tabMgr.editingTabLabel}
        setEditingTabLabel={tabMgr.setEditingTabLabel} commitTabRename={tabMgr.commitTabRename}
        setEditingTabId={tabMgr.setEditingTabId}
        todayInvoiceCount={posSync.todayInvoiceCount} todayRevenue={posSync.todayRevenue}
        lastInvoiceNumber={posSync.lastInvoiceNumber}
        muted={soundEffects.muted} toggleMute={soundEffects.toggleMute}
        onShowShortcuts={() => setShowShortcutsDialog(true)}
      />
      <div className="flex flex-1 overflow-hidden min-h-0">
        <POSProductGrid products={products} search={search} setSearch={setSearch}
          category={category} setCategory={setCategory} filteredProducts={filteredProducts}
          onAddToCart={addToCart} onOpenScanner={() => setShowScanner(true)} mobileTab={mobileTab} />
        <div className={cn("w-full h-full min-h-0 lg:w-[380px] xl:w-[420px] 2xl:w-[500px] flex flex-col bg-white dark:bg-zinc-900 border-r border-slate-200/80 dark:border-zinc-800 lg:shrink-0",
          mobileTab === 'products' ? 'hidden lg:flex' : 'flex')}>
          <CartPanel
            tab={tabMgr.activeTab} settings={settingsObj}
            subtotal={calc.subtotal} discountAmount={calc.discountAmount}
            pointsDiscount={calc.pointsDiscount} walletDeduction={calc.walletDeduction}
            finalTotal={calc.finalTotal} pointsEarned={calc.pointsEarned}
            totalCodeDiscount={calc.totalCodeDiscount} discountCodePreview={discountCodePreview}
            changeAmount={calc.changeAmount} processing={invoiceOps.processing}
            updateTab={tabMgr.updateActiveTab} updateQty={updateQty} removeItem={removeItem}
            handleConfirm={handleConfirm}
            customerSearch={customerSearch.customerSearch} customers={customerSearch.customers}
            setCustomerSearch={customerSearch.setCustomerSearch} setCustomers={customerSearch.setCustomers}
            onSelectCustomer={handleSelectCustomer} setShowCustomerDialog={customerSearch.setShowCustomerDialog}
            discountCode={discountCode} applyingCode={applyingCode}
            setDiscountCode={setDiscountCode} applyCode={applyCode} removeCode={removeCode}
            cashGiven={cashGiven} setCashGiven={setCashGiven}
            showMixedPaymentDialog={showMixedPaymentDialog} setShowMixedPaymentDialog={setShowMixedPaymentDialog}
            addChangeToWallet={addChangeToWallet} setAddChangeToWallet={setAddChangeToWallet}
          />
        </div>
      </div>
      <MobileBottomNav mobileTab={mobileTab} setMobileTab={setMobileTab}
        filteredProductsCount={filteredProducts.length} cartCount={calc.cartCount}
        onOpenScanner={() => setShowScanner(true)} />
      <BarcodeScanner open={showScanner} onClose={() => setShowScanner(false)} onDetected={handleBarcodeDetected} />
      <CustomPriceDialog open={!!priceDialogItem} product={priceDialogItem} customPrice={customPrice}
        onCustomPriceChange={setCustomPrice} onConfirm={addItemWithPrice} onClose={() => setPriceDialogItem(null)} />
      <NewCustomerDialog open={customerSearch.showCustomerDialog} onOpenChange={customerSearch.setShowCustomerDialog}
        customer={customerSearch.newCustomer} onCustomerChange={customerSearch.setNewCustomer}
        onSave={() => customerSearch.createCustomer(tabMgr.updateActiveTab, soundEffects)} />
      <ShareInvoiceDialog open={showShareDialog} onOpenChange={setShowShareDialog}
        invoiceData={lastInvoiceData} messageText={buildWhatsAppMessage()}
        onPrint={printReceipt} onShareWhatsApp={shareOnWhatsApp} />
      <KeyboardShortcutsDialog open={showShortcutsDialog} onClose={() => setShowShortcutsDialog(false)} />
    </div>
  );
}
