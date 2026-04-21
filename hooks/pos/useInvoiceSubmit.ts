import { useState, useCallback, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import type {
  Product, CartItem, InvoiceTab, InvoiceRecord, DiscountCode, InvoiceFromDB,
} from '@/types/pos';
import {
  cacheProducts, addToSyncQueue, getPendingInvoices, removeFromSyncQueue, updateCachedCustomer,
} from '@/lib/offlineDb';

// ==================== عمليات الفواتير ====================
// يوفر بنية تحتية لحفظ الفواتير + مزامنة أوفلاين
// handleConfirm يبقى في POSPage لضمان وصول أحدث القيم

export function useInvoiceOperations(
  updateActiveTab: (updater: (tab: InvoiceTab) => InvoiceTab) => void,
  setProducts: (fn: (prev: Product[]) => Product[]) => void,
) {
  const { user } = useAuth();
  const [processing, setProcessing] = useState(false);

  const saveInvoiceToCloud = useCallback(
    async (invoiceData: InvoiceRecord): Promise<{ id: string; invoice_number: string }> => {
      const cartItemsForRPC = invoiceData.tab.cart.map((item: CartItem) => ({
        product_id: item.product.id, quantity: item.quantity, unit_price: item.unit_price,
      }));
      const { data: rpcResult, error: rpcError } = await supabase.rpc('create_invoice_transaction', {
        p_customer_id: invoiceData.tab.customer?.id ?? null,
        p_subtotal: invoiceData.subtotal, p_discount_amount: invoiceData.discountAmount,
        p_points_used: invoiceData.tab.pointsToUse, p_points_discount: invoiceData.pointsDiscount,
        p_wallet_deduction: invoiceData.walletDeduction, p_final_total: invoiceData.finalTotal,
        p_points_earned: invoiceData.pointsEarned, p_payment_method: invoiceData.tab.paymentMethod,
        p_created_by: invoiceData.userId,
        p_discount_code_ids: invoiceData.tab.appliedCodes.map((c: DiscountCode) => c.id),
        p_cart_items: cartItemsForRPC,
      });
      if (rpcError) throw rpcError;
      if (!rpcResult) throw new Error('RPC لم يرجع بيانات');
      if (typeof rpcResult === 'object' && rpcResult.id) {
        return { id: rpcResult.id as string, invoice_number: rpcResult.invoice_number ? String(rpcResult.invoice_number) : '' };
      }
      return { id: typeof rpcResult === 'string' ? rpcResult : String(rpcResult), invoice_number: '' };
    }, [],
  );

  const fetchInvoiceNumber = useCallback(async (invoiceId: string): Promise<string> => {
    try {
      const { data } = await supabase.from('invoices').select('invoice_number').eq('id', invoiceId).single();
      return (data as InvoiceFromDB | null)?.invoice_number || '';
    } catch { return ''; }
  }, []);

  const updateLocalStateAfterSale = useCallback(
    (invoiceData: InvoiceRecord) => {
      const { tab, finalTotal: ft, pointsEarned: pe, walletDeduction: wd } = invoiceData;
      setProducts((prev: Product[]) => {
        const updated = prev.map(p => {
          const cartItem = tab.cart.find((i: CartItem) => i.product.id === p.id);
          if (cartItem && p.type === 'product') return { ...p, quantity: p.quantity - cartItem.quantity };
          return p;
        });
        cacheProducts(updated);
        return updated;
      });
      if (tab.customer) {
        const uc = { ...tab.customer };
        uc.points = (uc.points || 0) - (tab.pointsToUse || 0) + pe;
        uc.total_spent = (uc.total_spent || 0) + ft + wd;
        if (wd > 0) uc.wallet_balance = (uc.wallet_balance || 0) - wd;
        updateActiveTab(t => ({ ...t, customer: uc }));
        updateCachedCustomer(uc);
      }
    },
    [updateActiveTab, setProducts],
  );

  return { user, processing, setProcessing, saveInvoiceToCloud, fetchInvoiceNumber, updateLocalStateAfterSale };
}

// ==================== مزامنة الأوفلاين ====================
export function useOfflineSync(
  onlineStatus: boolean,
  saveInvoiceToCloud: (data: InvoiceRecord) => Promise<{ id: string; invoice_number: string }>,
  fetchInvoiceNumber: (id: string) => Promise<string>,
) {
  useEffect(() => {
    const syncPending = async () => {
      if (!onlineStatus) return;
      const pending = await getPendingInvoices();
      for (const invoice of pending) {
        try {
          const rpcData = await saveInvoiceToCloud(invoice as InvoiceRecord);
          await removeFromSyncQueue(invoice.id);
          const num = rpcData.invoice_number || await fetchInvoiceNumber(rpcData.id);
          toast.success(`تمت مزامنة فاتورة #${num || rpcData.id.slice(0, 8).toUpperCase()}`);
        } catch (err) { console.error('فشلت مزامنة', invoice.id, err); }
      }
    };
    syncPending();
    window.addEventListener('online', syncPending);
    return () => window.removeEventListener('online', syncPending);
  }, [onlineStatus, saveInvoiceToCloud, fetchInvoiceNumber]);
}
