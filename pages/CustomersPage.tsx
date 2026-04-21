import { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { fetchWithOffline } from '@/lib/offlineFetch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import {
  Search, Plus, User, Star, Loader2, ChevronLeft, MapPin,
  Pencil, Trash2, Receipt,
} from 'lucide-react';
import CreateCustomerDialog from '@/components/customers/CreateCustomerDialog';
import EditCustomerDialog from '@/components/customers/EditCustomerDialog';
import CustomerInvoicesDialog from '@/components/customers/CustomerInvoicesDialog';
import { paymentLabels } from '@/lib/constants';

// ==================== الأنواع ====================
interface Customer {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  points: number;
  total_spent: number;
  wallet_balance: number;
  created_at: string;
}

interface CustomerInvoice {
  id: string;
  final_total: number;
  subtotal: number;
  discount_amount: number;
  payment_method: string;
  created_at: string;
  invoice_number: string | null;
  invoice_items: { id: string; quantity: number; unit_price: number; total_price: number; products: { name: string } }[];
}

const emptyForm = { name: '', phone: '', address: '' };

export default function CustomersPage() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  // تعديل العميل
  const [editCustomer, setEditCustomer] = useState<Customer | null>(null);
  const [editForm, setEditForm] = useState(emptyForm);

  // عرض فواتير العميل
  const [invoiceCustomer, setInvoiceCustomer] = useState<Customer | null>(null);
  const [customerInvoices, setCustomerInvoices] = useState<CustomerInvoice[]>([]);
  const [invoicesLoading, setInvoicesLoading] = useState(false);
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [expandedInvoice, setExpandedInvoice] = useState<string | null>(null);

  const fetchCustomers = async () => {
    const data = await fetchWithOffline('customers', async () => {
      const { data } = await supabase.from('customers').select('*').order('created_at', { ascending: false });
      return data ?? [];
    });
    setCustomers(data as Customer[]);
    setLoading(false);
  };

  useEffect(() => { fetchCustomers(); }, []);

  const handleCreate = async () => {
    if (!form.name.trim()) { toast.error('يجب إدخال اسم العميل'); return; }
    const phone = form.phone.trim() || null;
    if (phone) {
      const { data: existing } = await supabase.from('customers').select('id').eq('phone', phone).maybeSingle();
      if (existing) { toast.error('رقم الهاتف مسجل بالفعل لعميل آخر'); return; }
    }
    const address = form.address.trim() || null;
    setSaving(true);
    const { error } = await supabase.from('customers').insert({ name: form.name.trim(), phone, address });
    if (error) {
      if (error.code === '23505') toast.error('رقم الهاتف مسجل بالفعل');
      else toast.error('خطأ في الإنشاء');
      setSaving(false);
      return;
    }
    toast.success('تم إنشاء العميل بنجاح');
    setDialogOpen(false);
    setForm(emptyForm);
    setSaving(false);
    fetchCustomers();
  };

  const openEdit = (c: Customer, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditCustomer(c);
    setEditForm({ name: c.name, phone: c.phone ?? '', address: c.address ?? '' });
  };

  const handleEdit = async () => {
    if (!editCustomer || !editForm.name.trim()) { toast.error('يجب إدخال الاسم'); return; }
    setSaving(true);
    const phone = editForm.phone.trim() || null;
    if (phone && phone !== editCustomer.phone) {
      const { data: existing } = await supabase.from('customers').select('id').eq('phone', phone).neq('id', editCustomer.id).maybeSingle();
      if (existing) { toast.error('رقم الهاتف مسجل لعميل آخر'); setSaving(false); return; }
    }
    const address = editForm.address.trim() || null;
    const { error } = await supabase.from('customers').update({ name: editForm.name.trim(), phone, address }).eq('id', editCustomer.id);
    if (error) {
      if (error.code === '23505') toast.error('رقم الهاتف مسجل لعميل آخر');
      else toast.error('خطأ في التحديث');
    } else {
      toast.success('تم تحديث بيانات العميل');
      setEditCustomer(null);
      fetchCustomers();
    }
    setSaving(false);
  };

  const handleDelete = (c: Customer, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm(`هل أنت متأكد من حذف العميل "${c.name}"؟`)) return;
    (async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await supabase.from('invoices').update({ customer_id: null } as any).eq('customer_id', c.id);
      const { error } = await supabase.from('customers').delete().eq('id', c.id);
      if (error) { toast.error('خطأ في حذف العميل'); return; }
      toast.success('تم حذف العميل');
      fetchCustomers();
    })();
  };

  const openInvoices = async (c: Customer, e: React.MouseEvent) => {
    e.stopPropagation();
    setInvoiceCustomer(c);
    setInvoiceSearch('');
    setExpandedInvoice(null);
    setInvoicesLoading(true);
    const { data } = await supabase.from('invoices')
      .select('id, final_total, subtotal, discount_amount, payment_method, created_at, invoice_number, invoice_items(quantity, unit_price, total_price, products:product_id(name))')
      .eq('customer_id', c.id)
      .neq('payment_method', 'store_use')
      .order('created_at', { ascending: false })
      .limit(100);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    setCustomerInvoices((data as any) ?? []);
    setInvoicesLoading(false);
  };

  // فلترة فواتير العميل — بحث بالاسم + التاريخ + اسم صنف في الفاتورة
  const filteredInvoices = useMemo(() => {
    if (!invoiceSearch.trim()) return customerInvoices;
    const q = invoiceSearch.toLowerCase();
    return customerInvoices.filter(inv => {
      if (new Date(inv.created_at).toLocaleDateString('ar-EG').includes(invoiceSearch)) return true;
      if (inv.invoice_number && inv.invoice_number.toLowerCase().includes(q)) return true;
      if ((paymentLabels[inv.payment_method] ?? inv.payment_method).includes(invoiceSearch)) return true;
      return inv.invoice_items?.some((item: CustomerInvoice) =>
        item.products?.name?.toLowerCase().includes(q)
      );
    });
  }, [customerInvoices, invoiceSearch]);

  const filtered = customers.filter(c =>
    c.name.includes(search) || (c.phone && c.phone.includes(search)) || (c.address && c.address.includes(search))
  );

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-4">
      {/* شريط البحث والإضافة */}
      <div className="flex items-center gap-3">
        <div className="flex-1 relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="بحث بالاسم أو الهاتف أو العنوان..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
        </div>
        <Button onClick={() => setDialogOpen(true)}><Plus className="h-4 w-4 ml-2" />إضافة عميل</Button>
      </div>

      {/* ملخص إحصائي */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="bg-primary/5 rounded-lg p-2">
          <p className="text-lg font-bold">{customers.length}</p>
          <p className="text-[10px] text-muted-foreground">عميل</p>
        </div>
        <div className="bg-amber-50 dark:bg-amber-500/10 rounded-lg p-2">
          <p className="text-lg font-bold text-amber-600">{customers.reduce((s, c) => s + c.points, 0).toLocaleString('ar-EG')}</p>
          <p className="text-[10px] text-muted-foreground">إجمالي النقاط</p>
        </div>
        <div className="bg-violet-50 dark:bg-violet-500/10 rounded-lg p-2">
          <p className="text-lg font-bold text-violet-600">{customers.reduce((s, c) => s + (c.wallet_balance || 0), 0).toLocaleString('ar-EG', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</p>
          <p className="text-[10px] text-muted-foreground">رصيد المحافظ</p>
        </div>
      </div>

      {/* قائمة العملاء */}
      <div className="space-y-2">
        {filtered.map(c => (
          <Card key={c.id} className="cursor-pointer hover:border-primary/40 transition-colors" onClick={() => navigate(`/customers/${c.id}`)}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <User className="h-5 w-5 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium truncate">{c.name}</p>
                    <p className="text-sm text-muted-foreground">{c.phone ?? 'بدون هاتف'}</p>
                    {c.address && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate">{c.address}</span>
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {/* أزرار الإجراءات */}
                  <button onClick={(e) => openInvoices(c, e)} className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-500/10 text-slate-400 hover:text-blue-600 transition-colors" title="فواتير العميل">
                    <Receipt className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={(e) => openEdit(c, e)} className="p-1.5 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-500/10 text-slate-400 hover:text-amber-600 transition-colors" title="تعديل">
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={(e) => handleDelete(c, e)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 text-slate-400 hover:text-red-600 transition-colors" title="حذف">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                  <div className="w-px h-6 bg-slate-200 dark:bg-slate-700" />
                  <div className="text-left">
                    <div className="flex items-center gap-1">
                      <Star className="h-3 w-3 text-accent" />
                      <span className="text-sm font-medium">{c.points}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">{Number(c.total_spent).toFixed(0)} ج.م</p>
                    {(c.wallet_balance ?? 0) > 0 && (
                      <p className="text-xs text-violet-600 dark:text-violet-400 font-medium">محفظة: {c.wallet_balance.toFixed(0)} ج.م</p>
                    )}
                  </div>
                  <ChevronLeft className="h-4 w-4 text-muted-foreground" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        {filtered.length === 0 && <p className="text-center text-muted-foreground py-8">لا يوجد عملاء</p>}
      </div>

      <CreateCustomerDialog dialogOpen={dialogOpen} setDialogOpen={setDialogOpen} form={form} setForm={setForm} saving={saving} handleCreate={handleCreate} />
      <EditCustomerDialog editCustomer={editCustomer} setEditCustomer={setEditCustomer} editForm={editForm} setEditForm={setEditForm} saving={saving} handleEdit={handleEdit} />
      <CustomerInvoicesDialog
        invoiceCustomer={invoiceCustomer} setInvoiceCustomer={setInvoiceCustomer}
        customerInvoices={customerInvoices} invoicesLoading={invoicesLoading}
        invoiceSearch={invoiceSearch} setInvoiceSearch={setInvoiceSearch}
        expandedInvoice={expandedInvoice} setExpandedInvoice={setExpandedInvoice}
        filteredInvoices={filteredInvoices}
      />
    </div>
  );
}
