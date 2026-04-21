import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { Product, SupabaseSettingsRow, SupabaseInvoiceRow } from '@/types/pos';

// ==================== نظام ألوان التصنيفات ====================
export const CATEGORY_PALETTE = [
  { bg: 'bg-emerald-100 dark:bg-emerald-500/15', text: 'text-emerald-700 dark:text-emerald-400', border: 'border-emerald-200 dark:border-emerald-500/25', activeBg: 'bg-emerald-500', pill: 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20' },
  { bg: 'bg-violet-100 dark:bg-violet-500/15', text: 'text-violet-700 dark:text-violet-400', border: 'border-violet-200 dark:border-violet-500/25', activeBg: 'bg-violet-500', pill: 'bg-violet-50 dark:bg-violet-500/10 border-violet-200 dark:border-violet-500/20' },
  { bg: 'bg-amber-100 dark:bg-amber-500/15', text: 'text-amber-700 dark:text-amber-400', border: 'border-amber-200 dark:border-amber-500/25', activeBg: 'bg-amber-500', pill: 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/20' },
  { bg: 'bg-rose-100 dark:bg-rose-500/15', text: 'text-rose-700 dark:text-rose-400', border: 'border-rose-200 dark:border-rose-500/25', activeBg: 'bg-rose-500', pill: 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/20' },
  { bg: 'bg-cyan-100 dark:bg-cyan-500/15', text: 'text-cyan-700 dark:text-cyan-400', border: 'border-cyan-200 dark:border-cyan-500/25', activeBg: 'bg-cyan-500', pill: 'bg-cyan-50 dark:bg-cyan-500/10 border-cyan-200 dark:border-cyan-500/20' },
  { bg: 'bg-orange-100 dark:bg-orange-500/15', text: 'text-orange-700 dark:text-orange-400', border: 'border-orange-200 dark:border-orange-500/25', activeBg: 'bg-orange-500', pill: 'bg-orange-50 dark:bg-orange-500/10 border-orange-200 dark:border-orange-500/20' },
  { bg: 'bg-teal-100 dark:bg-teal-500/15', text: 'text-teal-700 dark:text-teal-400', border: 'border-teal-200 dark:border-teal-500/25', activeBg: 'bg-teal-500', pill: 'bg-teal-50 dark:bg-teal-500/10 border-teal-200 dark:border-teal-500/20' },
  { bg: 'bg-pink-100 dark:bg-pink-500/15', text: 'text-pink-700 dark:text-pink-400', border: 'border-pink-200 dark:border-pink-500/25', activeBg: 'bg-pink-500', pill: 'bg-pink-50 dark:bg-pink-500/10 border-pink-200 dark:border-pink-500/20' },
  { bg: 'bg-lime-100 dark:bg-lime-500/15', text: 'text-lime-700 dark:text-lime-400', border: 'border-lime-200 dark:border-lime-500/25', activeBg: 'bg-lime-600', pill: 'bg-lime-50 dark:bg-lime-500/10 border-lime-200 dark:border-lime-500/20' },
  { bg: 'bg-fuchsia-100 dark:bg-fuchsia-500/15', text: 'text-fuchsia-700 dark:text-fuchsia-400', border: 'border-fuchsia-200 dark:border-fuchsia-500/25', activeBg: 'bg-fuchsia-500', pill: 'bg-fuchsia-50 dark:bg-fuchsia-500/10 border-fuchsia-200 dark:border-fuchsia-500/20' },
];

export const DEFAULT_COLOR = {
  bg: 'bg-slate-100 dark:bg-slate-500/15',
  text: 'text-slate-700 dark:text-slate-400',
  border: 'border-slate-200 dark:border-slate-500/25',
  activeBg: 'bg-slate-600',
  pill: 'bg-slate-50 dark:bg-slate-500/10 border-slate-200 dark:border-slate-500/20',
};

export const hashCategory = (str: string): number => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
};

export const getCategoryColor = (category: string | null) => {
  if (!category) return DEFAULT_COLOR;
  const index = hashCategory(category) % CATEGORY_PALETTE.length;
  return CATEGORY_PALETTE[index];
};

// ==================== Keyboard Shortcuts ====================
export const SHORTCUTS = [
  { key: 'F2', desc: 'بحث' },
  { key: 'F3', desc: 'ماسح الباركود' },
  { key: 'F5', desc: 'تأكيد الفاتورة' },
  { key: 'Ctrl+N', desc: 'فاتورة جديدة' },
];

// ==================== طرق الدفع والمبالغ السريعة ====================
export const PAYMENT_METHODS = [
  { value: 'cash', label: '💵 نقدي' },
  { value: 'vodafone', label: '📱 فودافون كاش' },
  { value: 'transfer', label: '🏦 تحويل بنكي' },
  { value: 'card', label: '💳 بطاقة' },
  { value: 'mixed', label: '🔀 مختلط' },
];

export const QUICK_CASH_AMOUNTS = [10, 20, 50, 100, 200];

// ==================== دوال مساعدة ====================
export const formatPhoneForWhatsApp = (phone: string | null): string | null => {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, '');
  if (digits.length < 7) return null;
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('0') && digits.length === 11) return '20' + digits.slice(1);
  if (digits.startsWith('1') && digits.length === 10) return '20' + digits;
  if (digits.startsWith('20') && (digits.length === 12 || digits.length === 11)) return digits;
  if (digits.length >= 10) return digits;
  return null;
};

export const validateQuantity = (product: Product, requestedDelta: number, currentCartQty: number): boolean => {
  if (product.type === 'service') return true;
  const totalAfter = currentCartQty + requestedDelta;
  if (totalAfter > product.quantity) {
    toast.error(`الكمية غير كافية للمنتج "${product.name}" (المتاح: ${product.quantity}، في السلة: ${currentCartQty})`);
    return false;
  }
  return true;
};

export const parseSettingsData = (rows: SupabaseSettingsRow[]): Record<string, number> => {
  const result: Record<string, number> = {};
  rows.forEach(r => { result[r.key] = Number(r.value); });
  return result;
};

export const fetchTodayStats = async (setCount: (c: number) => void, setRevenue: (r: number) => void): Promise<void> => {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayISO = todayStart.toISOString();
  try {
    const { count } = await supabase
      .from('invoices')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', todayISO)
      .neq('payment_method', 'store_use');
    setCount(count || 0);

    const { data: revData } = await supabase
      .from('invoices')
      .select('final_total, subtotal, discount_amount, points_discount')
      .gte('created_at', todayISO)
      .neq('payment_method', 'store_use');
    if (revData && revData.length > 0) {
      const total = (revData as SupabaseInvoiceRow[]).reduce((sum: number, inv: SupabaseInvoiceRow) => {
        const ft = inv.final_total || 0;
        const wd = Math.max(0, (inv.subtotal || 0) - (inv.discount_amount || 0) - (inv.points_discount || 0) - ft);
        return sum + ft + wd;
      }, 0);
      setRevenue(total);
    } else {
      setRevenue(0);
    }
  } catch (err) {
    console.error('Failed to fetch today stats:', err);
  }
};
