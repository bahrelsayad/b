import { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { fetchWithOffline } from '@/lib/offlineFetch';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Search, Loader2, FileText, X } from 'lucide-react';
import ReturnDialog from '@/components/invoices/ReturnDialog';
import InvoiceCard from '@/components/invoices/InvoiceCard';
import { paymentLabelsShort } from '@/lib/constants';

interface InvoiceItem {
  id: string; quantity: number; unit_price: number; total_price: number;
  product_id: string;
  products: { name: string; id: string };
}
interface SaleReturn { product_id: string; quantity: number; }
interface Invoice {
  id: string; final_total: number; discount_amount: number; points_used: number;
  payment_method: string; created_at: string; subtotal: number; points_discount: number;
  customer_id: string | null; return_status: string; invoice_number: string | null;
  wallet_deduction: number | null;
  customers: { name: string } | null;
  invoice_items: InvoiceItem[];
}

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [returnDialog, setReturnDialog] = useState<Invoice | null>(null);
  const [returnItems, setReturnItems] = useState<Record<string, number>>({});
  const [returnReason, setReturnReason] = useState('');
  const [returnRefundMethod, setReturnRefundMethod] = useState<'cash' | 'wallet'>('cash');
  const [processing, setProcessing] = useState(false);
  const [existingReturns, setExistingReturns] = useState<SaleReturn[]>([]);

  const fetchInvoices = async () => {
    const data = await fetchWithOffline('invoices', async () => {
      const { data } = await supabase.from('invoices')
        .select('id, final_total, discount_amount, points_used, payment_method, created_at, subtotal, points_discount, customer_id, return_status, invoice_number, wallet_deduction, customers:customer_id(name), invoice_items(id, quantity, unit_price, total_price, product_id, products:product_id(name, id))')
        .order('created_at', { ascending: false })
        .limit(200);
      return (data as Invoice[]) ?? [];
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    setInvoices(data as any);
    setLoading(false);
  };

  useEffect(() => { fetchInvoices(); }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return invoices;
    const q = search.toLowerCase();
    return invoices.filter(inv => {
      if (inv.invoice_number && inv.invoice_number.toLowerCase().includes(q)) return true;
      if (inv.id.includes(q)) return true;
      if (inv.customers?.name?.includes(search)) return true;
      if (new Date(inv.created_at).toLocaleDateString('ar-EG').includes(search)) return true;
      if ((paymentLabelsShort[inv.payment_method] ?? '').includes(search)) return true;
      if (String(inv.final_total).includes(q)) return true;
      return inv.invoice_items?.some((item: InvoiceItem) => item.products?.name?.toLowerCase().includes(q));
    });
  }, [invoices, search]);

  const openReturn = async (inv: Invoice) => {
    const { data: returns } = await supabase.from('sale_returns').select('product_id, quantity').eq('invoice_id', inv.id);
    setExistingReturns(returns ?? []);
    setReturnDialog(inv);
    setReturnItems({});
    setReturnReason('');
    setReturnRefundMethod('cash');
  };

  const getReturnedQty = (productId: string) => existingReturns.filter(r => r.product_id === productId).reduce((sum, r) => sum + r.quantity, 0);
  const getReturnableQty = (item: InvoiceItem) => item.quantity - getReturnedQty(item.product_id);

  // ★ حساب مبلغ الاسترداد المقدر — يشمل النقدي + المحفظة + النقاط
  const returnEstimate = useMemo(() => {
    if (!returnDialog || !Object.values(returnItems).some(q => q > 0)) return null;
    const rawAmount = returnDialog.invoice_items.reduce((sum, item: InvoiceItem) => sum + (returnItems[item.id] || 0) * item.unit_price, 0);
    if (rawAmount <= 0) return { raw: 0, cashRefund: 0, estimated: 0, ratio: 1, walletRestore: 0, pointsRestore: 0, hasAnyMovement: false };
    const ratio = returnDialog.subtotal > 0 ? returnDialog.final_total / returnDialog.subtotal : 0;
    const returnProportion = returnDialog.subtotal > 0 ? rawAmount / returnDialog.subtotal : 0;
    const cashRefund = Math.round(rawAmount * ratio * 100) / 100;
    const walletRestore = returnDialog.wallet_deduction > 0 ? Math.round(Number(returnDialog.wallet_deduction) * returnProportion * 100) / 100 : 0;
    const pointsRestore = returnDialog.points_used > 0 ? Math.round(returnDialog.points_used * returnProportion) : 0;
    return {
      raw: Math.round(rawAmount * 100) / 100,
      cashRefund,
      walletRestore,
      pointsRestore,
      ratio,
      hasAnyMovement: cashRefund > 0 || walletRestore > 0 || pointsRestore > 0,
    };
  }, [returnDialog, returnItems]);


  const handleReturn = async () => {
    if (!returnDialog) return;
    const items = Object.entries(returnItems).filter(([, qty]) => qty > 0);
    if (items.length === 0) { toast.error('اختر منتجات للمرتجع'); return; }
    for (const [itemId, qty] of items) {
      const invItem = returnDialog.invoice_items.find(i => i.id === itemId);
      if (!invItem) continue;
      const returnable = getReturnableQty(invItem);
      if (qty > returnable) { toast.error(`الكمية المرتجعة لـ "${invItem.products?.name}" تتجاوز المتاح (${returnable})`); return; }
    }
    setProcessing(true);
    try {
      const returnPayload = items.map(([itemId, qty]) => {
        const invItem = returnDialog.invoice_items.find(i => i.id === itemId)!;
        return { invoice_item_id: itemId, product_id: invItem.product_id, quantity: qty, unit_price: invItem.unit_price };
      });
      const { data, error } = await supabase.rpc('process_sale_return', {
        p_invoice_id: returnDialog.id, p_items: returnPayload, p_reason: returnReason || null,
        p_refund_method: returnRefundMethod,
      });
      if (error) { toast.error('خطأ في تسجيل المرتجع: ' + error.message); }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      else if (data && !(data as any).success) {
        toast.error((data as Record<string, unknown>).error || 'خطأ في المرتجع');
      } else {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const rpcData = data as any;
        const pointsDeducted = rpcData?.points_deducted || 0;
        const walletRestored = Number(rpcData?.wallet_restored) || 0;
        const pointsRestored = Number(rpcData?.points_restored) || 0;
        const refAmount = rpcData?.refund_amount ?? 0;
        let msg = 'تم تسجيل المرتجع بنجاح';
        if (Number(refAmount) > 0) {
          msg += returnRefundMethod === 'wallet'
            ? ` — أُضيف للمحفظة: ${Number(refAmount).toFixed(2)} ج.م`
            : ` — استرداد نقدي: ${Number(refAmount).toFixed(2)} ج.م`;
        }
        if (walletRestored > 0) msg += ` — رجع للمحفظة: ${walletRestored.toFixed(2)} ج.م`;
        if (pointsRestored > 0) msg += ` — رجعت نقاط: ${pointsRestored}`;
        if (pointsDeducted > 0) msg += ` — خصم نقاط: ${pointsDeducted}`;
        toast.success(msg);
        setReturnDialog(null);
        fetchInvoices();
      }
    } catch { toast.error('خطأ في تسجيل المرتجع'); }
    setProcessing(false);
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="بحث برقم الفاتورة أو العميل أو التاريخ أو اسم الصنف أو طريقة الدفع..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
        {search && <button onClick={() => setSearch('')} className="absolute left-3 top-1/2 -translate-y-1/2"><X className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground" /></button>}
      </div>
      {search && <p className="text-xs text-muted-foreground text-center">{filtered.length} من {invoices.length} فاتورة</p>}

      <div className="space-y-2">
        {filtered.map(inv => (
          <InvoiceCard key={inv.id} inv={inv} expanded={expanded} setExpanded={setExpanded} openReturn={openReturn} />
        ))}
        {filtered.length === 0 && (
          <div className="text-center py-12">
            <FileText className="h-10 w-10 text-slate-200 dark:text-zinc-700 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">{search ? 'لا توجد نتائج' : 'لا توجد فواتير'}</p>
          </div>
        )}
      </div>

      <ReturnDialog
        returnDialog={returnDialog} setReturnDialog={setReturnDialog}
        returnItems={returnItems} setReturnItems={setReturnItems}
        returnReason={returnReason} setReturnReason={setReturnReason}
        returnRefundMethod={returnRefundMethod} setReturnRefundMethod={setReturnRefundMethod}
        processing={processing} handleReturn={handleReturn}
        existingReturns={existingReturns} returnEstimate={returnEstimate}
        getReturnedQty={getReturnedQty} getReturnableQty={getReturnableQty}
      />
    </div>
  );
}
