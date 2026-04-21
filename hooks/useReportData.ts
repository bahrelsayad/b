import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { ReportsStats, DEFAULT_REPORTS_STATS, ReportPeriod } from '@/types/reports';
import { buildReportStats, formatCurrency, formatNumber } from './useReportCalculations';

// ─── Re-exports ────────────────────────────────────────
export { formatCurrency, formatNumber };

// ─── Hook ─────────────────────────────────────────────
interface UseReportDataParams {
  period: ReportPeriod;
  dateFrom: string;
  dateTo: string;
}

async function fetchReportData(params: UseReportDataParams): Promise<ReportsStats> {
  const { period, dateFrom, dateTo } = params;
  const now = new Date();

  let from: string, to: string;
  if (period === 'today') {
    from = now.toISOString().split('T')[0];
    to = new Date(now.getTime() + 86400000).toISOString().split('T')[0];
  } else if (period === 'month') {
    from = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    to = new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString().split('T')[0];
  } else if (period === 'year') {
    from = new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0];
    to = new Date(now.getFullYear() + 1, 0, 1).toISOString().split('T')[0];
  } else {
    from = dateFrom;
    to = new Date(new Date(dateTo).getTime() + 86400000).toISOString().split('T')[0];
  }

  // جلب البيانات بالتوازي
  const [invRes, storeRes, retRes, expRes, walletRes] = await Promise.all([
    supabase.from('invoices').select('id, final_total, points_used, payment_method, discount_amount, points_discount, subtotal, wallet_deduction').gte('created_at', from).lt('created_at', to).neq('payment_method', 'store_use'),
    supabase.from('store_usage').select('quantity, product_id, products:product_id(name, buy_price)').gte('created_at', from).lt('created_at', to),
    supabase.from('sale_returns').select('quantity, product_id, refund_amount, invoice_id, invoices:invoice_id(payment_method, subtotal, discount_amount, points_discount, final_total, wallet_deduction), products:product_id(name, buy_price)').gte('created_at', from).lt('created_at', to),
    supabase.from('expenses').select('amount').gte('created_at', from).lt('created_at', to),
    supabase.from('wallet_transactions').select('amount, type, note').gte('created_at', from).lt('created_at', to),
  ]);

  if (invRes.error) throw new Error(`فشل جلب الفواتير: ${invRes.error.message}`);
  if (storeRes.error) throw new Error(`فشل جلب استخدام المحل: ${storeRes.error.message}`);
  if (retRes.error) throw new Error(`فشل جلب المرتجعات: ${retRes.error.message}`);
  if (expRes.error) throw new Error(`فشل جلب المصروفات: ${expRes.error.message}`);

  const inv = invRes.data ?? [];
  const invoiceIds = inv.map(i => i.id);

  // جلب عناصر الفواتير
  let soldItems: any[] = [];
  if (invoiceIds.length > 0) {
    const { data: items, error: itemsErr } = await supabase
      .from('invoice_items')
      .select('quantity, unit_price, product_id, products:product_id(name, buy_price, category)')
      .in('invoice_id', invoiceIds);
    if (itemsErr) throw new Error(`فشل جلب عناصر الفواتير: ${itemsErr.message}`);
    soldItems = items ?? [];
  }

  // تجميع الحسابات
  return buildReportStats({
    invoices: inv as any,
    returns: (retRes.data ?? []) as any,
    storeUsage: (storeRes.data ?? []) as any,
    expenses: (expRes.data ?? []) as any,
    walletTxns: (walletRes.data ?? []) as any,
    soldItems: soldItems as any,
  });
}

export function useReportData({ period, dateFrom, dateTo }: UseReportDataParams) {
  const { data: stats = DEFAULT_REPORTS_STATS, isLoading: loading, error, refetch } = useQuery({
    queryKey: ['reports', period, dateFrom, dateTo],
    queryFn: () => fetchReportData({ period, dateFrom, dateTo }),
    staleTime: 1000 * 60 * 2, // دقيقتان
    gcTime: 1000 * 60 * 5, // 5 دقائق في الكاش
    refetchOnWindowFocus: true,
    retry: 1,
  });

  const errorMessage = error
    ? (error instanceof Error ? error.message : 'حدث خطأ غير متوقع')
    : null;

  return { stats, loading, error: errorMessage, refetch };
}
