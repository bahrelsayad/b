import { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import {
  ArrowRight, User, Star, Phone, Calendar, Loader2, ShoppingCart,
  Pencil, Trash2, Wallet, Undo2,
  MapPin,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import CustomerInvoicesTab from '@/components/customer-detail/CustomerInvoicesTab';
import CustomerReturnsTab from '@/components/customer-detail/CustomerReturnsTab';
import CustomerWalletTab from '@/components/customer-detail/CustomerWalletTab';
import EditCustomerDialog from '@/components/customer-detail/EditCustomerDialog';
import WalletTransactionDialog from '@/components/customer-detail/WalletTransactionDialog';
import { paymentLabelsShort } from '@/lib/constants';
import type { Customer, CustomerReturn, WalletTransaction, Invoice } from '@/components/customer-detail/types';

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [returns, setReturns] = useState<CustomerReturn[]>([]);
  const [walletHistory, setWalletHistory] = useState<WalletTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  // بحث
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [returnSearch, setReturnSearch] = useState('');

  const [expandedInvoice, setExpandedInvoice] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<'invoices' | 'returns' | 'wallet'>('invoices');

  // تعديل
  const [editDialog, setEditDialog] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', phone: '', address: '' });
  const [saving, setSaving] = useState(false);

  // محفظة
  const [walletDialog, setWalletDialog] = useState(false);
  const [walletForm, setWalletForm] = useState({ amount: 0, type: 'deposit' as 'deposit' | 'withdraw', note: '' });

  const fetchData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [{ data: c }, { data: inv }, { data: wt }] = await Promise.all([
        supabase.from('customers').select('*').eq('id', id).single(),
        supabase.from('invoices')
          .select('id, final_total, discount_amount, points_used, payment_method, created_at, subtotal, points_discount, return_status, invoice_number, wallet_deduction, invoice_items(quantity, unit_price, total_price, products:product_id(name))')
          .eq('customer_id', id).neq('payment_method', 'store_use').order('created_at', { ascending: false }).limit(200),
        supabase.from('wallet_transactions')
          .select('*').eq('customer_id', id).order('created_at', { ascending: false }).limit(100),
      ]);

      let retData: CustomerReturn[] = [];
      const invoiceIds = (inv as unknown as Invoice[])?.map((r) => r.id) ?? [];
      if (invoiceIds.length > 0) {
        const { data: ret } = await supabase.from('sale_returns')
          .select('id, invoice_id, product_id, quantity, refund_amount, reason, created_at, products:product_id(name), invoices:invoice_id(invoice_number, final_total, created_at)')
          .in('invoice_id', invoiceIds)
          .order('created_at', { ascending: false }).limit(200);
        retData = (ret as CustomerReturn[]) ?? [];
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      setCustomer(c as any);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      setInvoices((inv as any) ?? []);
      setReturns(retData);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      setWalletHistory((wt as any) ?? []);
    } catch (err) {
      console.error('خطأ في تحميل البيانات:', err);
    }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [id]);

  // فلترة الفواتير
  const filteredInvoices = useMemo(() => {
    if (!invoiceSearch.trim()) return invoices;
    const q = invoiceSearch.toLowerCase();
    return invoices.filter(inv => {
      if (inv.invoice_number && inv.invoice_number.toLowerCase().includes(q)) return true;
      if (new Date(inv.created_at).toLocaleDateString('ar-EG').includes(invoiceSearch)) return true;
      if (new Date(inv.created_at).toLocaleDateString('en-GB').includes(q)) return true;
      if ((paymentLabelsShort[inv.payment_method] ?? '').includes(invoiceSearch)) return true;
      if (String(inv.final_total).includes(q)) return true;
      return inv.invoice_items?.some((item: any) =>
        item.products?.name?.toLowerCase().includes(q)
      );
    });
  }, [invoices, invoiceSearch]);

  // فلترة المرتجعات
  const filteredReturns = useMemo(() => {
    if (!returnSearch.trim()) return returns;
    const q = returnSearch.toLowerCase();
    return returns.filter(r => {
      if ((r.products as any)?.name?.toLowerCase().includes(q)) return true;
      if ((r.invoices as any)?.invoice_number?.toLowerCase().includes(q)) return true;
      if (r.reason && r.reason.toLowerCase().includes(q)) return true;
      if (String(r.refund_amount).includes(q)) return true;
      return false;
    });
  }, [returns, returnSearch]);

  const totalReturnsAmount = useMemo(() => returns.reduce((s, r) => s + Number(r.refund_amount), 0), [returns]);

  const openEdit = () => {
    if (!customer) return;
    setEditForm({ name: customer.name, phone: customer.phone ?? '', address: customer.address ?? '' });
    setEditDialog(true);
  };

  const handleEdit = async () => {
    if (!customer || !editForm.name.trim()) { toast.error('يجب إدخال الاسم'); return; }
    setSaving(true);
    const phone = editForm.phone.trim() || null;
    if (phone && phone !== customer.phone) {
      const { data: existing } = await supabase.from('customers').select('id').eq('phone', phone).neq('id', customer.id).maybeSingle();
      if (existing) { toast.error('رقم الهاتف مسجل لعميل آخر'); setSaving(false); return; }
    }
    const { error } = await supabase.from('customers').update({
      name: editForm.name.trim(), phone, address: editForm.address.trim() || null
    }).eq('id', customer.id);
    if (error) {
      if (error.code === '23505') toast.error('رقم الهاتف مسجل لعميل آخر');
      else toast.error('خطأ في التحديث');
    } else { toast.success('تم تحديث بيانات العميل'); setEditDialog(false); fetchData(); }
    setSaving(false);
  };

  const handleDelete = async () => {
    if (!customer) return;
    if (!confirm(`هل أنت متأكد من حذف العميل "${customer.name}"؟ سيتم فصل الفواتير عنه.`)) return;
    await supabase.from('invoices').update({ customer_id: null } as any).eq('customer_id', customer.id);
    const { error } = await supabase.from('customers').delete().eq('id', customer.id);
    if (error) { toast.error('خطأ في حذف العميل'); return; }
    toast.success('تم حذف العميل');
    navigate('/admin/customers');
  };

  const handleWalletTransaction = async () => {
    if (!customer) return;
    if (walletForm.amount <= 0) { toast.error('المبلغ يجب أن يكون أكبر من صفر'); return; }
    if (walletForm.type === 'withdraw' && walletForm.amount > (customer.wallet_balance ?? 0)) {
      toast.error('الرصيد غير كافي'); return;
    }
    setSaving(true);
    const change = walletForm.type === 'deposit' ? walletForm.amount : -walletForm.amount;
    const newBalance = (customer.wallet_balance ?? 0) + change;
    const { error: txError } = await supabase.from('wallet_transactions').insert({
      customer_id: customer.id, amount: change, type: walletForm.type,
      balance_after: newBalance, note: walletForm.note || null, created_by: user?.id,
    });
    if (txError) { toast.error('خطأ في العملية'); setSaving(false); return; }
    await supabase.from('customers').update({ wallet_balance: newBalance }).eq('id', customer.id);
    toast.success(walletForm.type === 'deposit' ? 'تم الإيداع بنجاح' : 'تم السحب بنجاح');
    setWalletDialog(false);
    setWalletForm({ amount: 0, type: 'deposit', note: '' });
    fetchData();
    setSaving(false);
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (!customer) return <div className="text-center py-12 text-muted-foreground">العميل غير موجود</div>;

  const tabConfig = [
    { key: 'invoices' as const, label: 'الفواتير', icon: ShoppingCart, count: invoices.length, color: 'text-primary' },
    { key: 'returns' as const, label: 'المرتجعات', icon: Undo2, count: returns.length, color: 'text-destructive' },
    { key: 'wallet' as const, label: 'المحفظة', icon: Wallet, count: walletHistory.length, color: 'text-violet-600' },
  ];

  return (
    <div className="space-y-4 max-w-2xl mx-auto pb-4">
      <Button variant="ghost" size="sm" onClick={() => navigate('/admin/customers')} className="gap-2">
        <ArrowRight className="h-4 w-4" />العملاء
      </Button>

      {/* ===== بطاقة العميل ===== */}
      <Card className="overflow-hidden border-primary/20">
        <div className="h-1 bg-gradient-to-l from-primary via-violet-500 to-primary" />
        <CardContent className="p-5">
          <div className="flex items-start gap-4">
            <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center shrink-0 border border-primary/20">
              <User className="h-8 w-8 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-xl font-bold">{customer.name}</h1>
              <div className="flex flex-wrap gap-3 mt-1.5 text-sm text-muted-foreground">
                {customer.phone && <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5" /><span dir="ltr">{customer.phone}</span></span>}
                {customer.address && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /><span className="truncate max-w-[200px]">{customer.address}</span></span>}
                <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" />{new Date(customer.created_at).toLocaleDateString('ar-EG')}</span>
              </div>
            </div>
            <div className="flex gap-1 shrink-0">
              <Button variant="ghost" size="icon" onClick={openEdit} className="hover:bg-primary/10"><Pencil className="h-4 w-4" /></Button>
              <Button variant="ghost" size="icon" onClick={handleDelete}><Trash2 className="h-4 w-4 text-destructive" /></Button>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2 mt-4">
            <div className="bg-amber-50 dark:bg-amber-500/10 rounded-xl p-3 text-center border border-amber-100 dark:border-amber-500/20">
              <div className="flex items-center justify-center gap-1">
                <Star className="h-4 w-4 text-amber-500" />
                <span className="text-xl font-bold text-amber-700 dark:text-amber-400">{customer.points}</span>
              </div>
              <p className="text-[10px] text-amber-600/70 dark:text-amber-400/70 mt-0.5 font-medium">نقاط</p>
            </div>
            <div className="bg-primary/5 rounded-xl p-3 text-center border border-primary/10">
              <span className="text-xl font-bold text-primary">{Number(customer.total_spent).toFixed(0)}</span>
              <p className="text-[10px] text-primary/60 mt-0.5 font-medium">ج.م مشتريات</p>
            </div>
            <div className="bg-violet-50 dark:bg-violet-500/10 rounded-xl p-3 text-center border border-violet-100 dark:border-violet-500/20">
              <div className="flex items-center justify-center gap-1">
                <Wallet className="h-4 w-4 text-violet-500" />
                <span className="text-xl font-bold text-violet-700 dark:text-violet-400">{Number(customer.wallet_balance ?? 0).toFixed(0)}</span>
              </div>
              <p className="text-[10px] text-violet-600/70 dark:text-violet-400/70 mt-0.5 font-medium">ج.م محفظة</p>
            </div>
            <div className="bg-red-50 dark:bg-red-500/10 rounded-xl p-3 text-center border border-red-100 dark:border-red-500/20">
              <div className="flex items-center justify-center gap-1">
                <Undo2 className="h-4 w-4 text-red-500" />
                <span className="text-xl font-bold text-red-700 dark:text-red-400">{totalReturnsAmount.toFixed(0)}</span>
              </div>
              <p className="text-[10px] text-red-600/70 dark:text-red-400/70 mt-0.5 font-medium">ج.م مرتجعات</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ===== التبويبات ===== */}
      <div className="flex gap-1 bg-muted/50 p-1 rounded-xl">
        {tabConfig.map(tab => (
          <button key={tab.key} onClick={() => setActiveSection(tab.key)}
            className={cn("flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-sm font-medium transition-all",
              activeSection === tab.key
                ? "bg-white dark:bg-zinc-800 text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}>
            <tab.icon className={cn("h-4 w-4", activeSection === tab.key && tab.color)} />
            <span>{tab.label}</span>
            {tab.count > 0 && (
              <span className={cn("text-[10px] font-bold rounded-full px-1.5 py-0.5 leading-none",
                activeSection === tab.key ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
              )}>{tab.count}</span>
            )}
          </button>
        ))}
      </div>

      {/* ===== التبويبات ===== */}
      {activeSection === 'invoices' && (
        <CustomerInvoicesTab
          invoices={invoices} invoiceSearch={invoiceSearch} setInvoiceSearch={setInvoiceSearch}
          filteredInvoices={filteredInvoices} expandedInvoice={expandedInvoice} setExpandedInvoice={setExpandedInvoice}
        />
      )}

      {activeSection === 'returns' && (
        <CustomerReturnsTab
          returns={returns} returnSearch={returnSearch} setReturnSearch={setReturnSearch}
          filteredReturns={filteredReturns} totalReturnsAmount={totalReturnsAmount}
        />
      )}

      {activeSection === 'wallet' && (
        <CustomerWalletTab walletHistory={walletHistory} setWalletDialog={setWalletDialog} />
      )}

      <EditCustomerDialog editDialog={editDialog} setEditDialog={setEditDialog} editForm={editForm} setEditForm={setEditForm} saving={saving} handleEdit={handleEdit} />
      <WalletTransactionDialog walletDialog={walletDialog} setWalletDialog={setWalletDialog} walletForm={walletForm} setWalletForm={setWalletForm} customer={customer} saving={saving} handleWalletTransaction={handleWalletTransaction} />
    </div>
  );
}
