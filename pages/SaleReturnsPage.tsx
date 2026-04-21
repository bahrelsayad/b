import { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { fetchWithOffline } from '@/lib/offlineFetch';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Search, Loader2, Undo2, X, Calendar, Receipt, Hash } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SaleReturn {
  id: string; invoice_id: string; product_id: string; quantity: number;
  refund_amount: number; reason: string | null; created_at: string;
  products: { name: string } | null;
  invoices: { final_total: number; created_at: string; invoice_number: string | null; customers: { name: string } | null } | null;
}

export default function SaleReturnsPage() {
  const [returns, setReturns] = useState<SaleReturn[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchReturns = async () => {
      const data = await fetchWithOffline('sale_returns', async () => {
        const { data } = await supabase
          .from('sale_returns')
          .select('id, invoice_id, product_id, quantity, refund_amount, reason, created_at, products:product_id(name), invoices:invoice_id(final_total, created_at, invoice_number, customers:customer_id(name))')
          .order('created_at', { ascending: false })
          .limit(200);
        return (data as any) ?? [];
      });
      setReturns(data as any);
      setLoading(false);
    };
    fetchReturns();
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return returns;
    const q = search.toLowerCase();
    return returns.filter(r => {
      if ((r.products as any)?.name?.toLowerCase().includes(q)) return true;
      if ((r.invoices as any)?.customers?.name?.toLowerCase().includes(q)) return true;
      if ((r.invoices as any)?.invoice_number?.toLowerCase().includes(q)) return true;
      if (r.invoice_id.includes(q)) return true;
      if (r.reason && r.reason.toLowerCase().includes(q)) return true;
      if (String(r.refund_amount).includes(q)) return true;
      return false;
    });
  }, [returns, search]);

  const totalRefund = filtered.reduce((s, r) => s + Number(r.refund_amount), 0);

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="بحث بالمنتج أو العميل أو رقم الفاتورة أو السبب..." value={search}
            onChange={e => setSearch(e.target.value)} className="pr-9" />
          {search && <button onClick={() => setSearch('')} className="absolute left-3 top-1/2 -translate-y-1/2"><X className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground" /></button>}
        </div>
        <Badge variant="secondary" className="text-xs px-3 py-1.5 shrink-0 bg-destructive/5 border-destructive/20">
          <span className="text-muted-foreground">الإجمالي:</span>
          <strong className="text-destructive mr-1">{totalRefund.toFixed(2)} ج.م</strong>
        </Badge>
      </div>
      {search && <p className="text-xs text-muted-foreground text-center">{filtered.length} من {returns.length} مرتجع</p>}

      <div className="space-y-2">
        {filtered.map(r => (
          <Card key={r.id} className="overflow-hidden border-red-100 dark:border-red-500/10">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-xl bg-red-50 dark:bg-red-500/10 flex items-center justify-center shrink-0 border border-red-100 dark:border-red-500/20">
                  <Undo2 className="h-5 w-5 text-red-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-sm truncate">{(r.products as any)?.name ?? 'منتج'}</p>
                    <span className="font-bold text-destructive text-sm shrink-0 tabular-nums">-{Number(r.refund_amount).toFixed(2)} ج.م</span>
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1.5 text-xs text-muted-foreground">
                    <span>العميل: <strong className="text-foreground">{(r.invoices as any)?.customers?.name ?? 'بدون عميل'}</strong></span>
                    <span>الكمية: <strong className="text-foreground">{r.quantity}</strong></span>
                    {(r.invoices as any)?.invoice_number && (
                      <span className="flex items-center gap-0.5">
                        <Hash className="h-3 w-3" />
                        <strong className="text-primary">#{(r.invoices as any).invoice_number}</strong>
                      </span>
                    )}
                  </div>
                  {r.reason && (
                    <p className="text-xs text-muted-foreground mt-1 bg-muted/50 rounded-lg px-2 py-1 inline-block">السبب: {r.reason}</p>
                  )}
                  <p className="text-[10px] text-muted-foreground mt-1.5 flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {new Date(r.created_at).toLocaleDateString('ar-EG')} - {new Date(r.created_at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        {filtered.length === 0 && (
          <div className="text-center py-12">
            <Undo2 className="h-10 w-10 text-slate-200 dark:text-zinc-700 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">{search ? 'لا توجد نتائج' : 'لا توجد مرتجعات'}</p>
          </div>
        )}
      </div>
    </div>
  );
}
