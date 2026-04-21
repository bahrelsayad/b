import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { fetchWithOffline } from '@/lib/offlineFetch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import SmartSearch from '@/components/SmartSearch';
import { toast } from 'sonner';
import { Plus, Search, Truck, ChevronDown, ChevronUp, Loader2, DollarSign } from 'lucide-react';

interface Supplier { id: string; name: string; phone: string | null; created_at: string; }
interface PurchaseOrder {
  id: string; total: number; paid_amount: number; status: string; created_at: string;
  purchase_items: { quantity: number; price: number; products: { name: string } }[];
  purchase_payments: { amount: number; paid_at: string; note: string | null }[];
}
interface Product { id: string; name: string; }

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '' });
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const [poDialogOpen, setPoDialogOpen] = useState(false);
  const [poSupplierId, setPoSupplierId] = useState('');
  const [poItems, setPoItems] = useState<{ product_id: string; quantity: number; price: number }[]>([]);

  const [payDialog, setPayDialog] = useState<{ orderId: string; remaining: number } | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payNote, setPayNote] = useState('');

  const fetchSuppliers = async () => {
    const data = await fetchWithOffline('suppliers', async () => {
      const { data } = await supabase.from('suppliers').select('*').order('created_at', { ascending: false });
      return data ?? [];
    });
    setSuppliers(data as any);
    setLoading(false);
  };

  useEffect(() => {
    fetchSuppliers();
    supabase.from('products').select('id, name').eq('type', 'product').then(({ data }) => setProducts(data ?? []));
  }, []);

  const toggleExpand = async (id: string) => {
    if (expandedId === id) { setExpandedId(null); return; }
    setExpandedId(id);
    setLoadingOrders(true);
    const { data } = await supabase.from('purchase_orders')
      .select('*, purchase_items(quantity, price, products:product_id(name)), purchase_payments(amount, paid_at, note)')
      .eq('supplier_id', id)
      .order('created_at', { ascending: false });
    setOrders((data as any) ?? []);
    setLoadingOrders(false);
  };

  const handleCreate = async () => {
    if (!form.name.trim()) { toast.error('يجب إدخال اسم المورد'); return; }
    const { error } = await supabase.from('suppliers').insert({ name: form.name, phone: form.phone || null });
    if (error) { toast.error('خطأ'); return; }
    toast.success('تم إنشاء المورد');
    setDialogOpen(false);
    setForm({ name: '', phone: '' });
    fetchSuppliers();
  };

  const createPO = async () => {
    if (!poSupplierId || poItems.length === 0) { toast.error('أضف منتجات للطلب'); return; }
    const total = poItems.reduce((s, i) => s + i.price * i.quantity, 0);
    const { data: po, error } = await supabase.from('purchase_orders').insert({
      supplier_id: poSupplierId, total, paid_amount: 0, status: 'unpaid',
    }).select('id').single();
    if (error || !po) { toast.error('خطأ'); return; }

    await supabase.from('purchase_items').insert(poItems.map(i => ({
      purchase_order_id: po.id, product_id: i.product_id, quantity: i.quantity, price: i.price,
    })));

    for (const item of poItems) {
      const { data: current } = await supabase.from('products').select('quantity').eq('id', item.product_id).single();
      if (current) {
        await supabase.from('products').update({ quantity: current.quantity + item.quantity }).eq('id', item.product_id);
      }
    }

    toast.success('تم إنشاء أمر الشراء');
    setPoDialogOpen(false);
    setPoItems([]);
    if (expandedId === poSupplierId) toggleExpand(poSupplierId);
  };

  const addPayment = async () => {
    if (!payDialog || payAmount <= 0) return;
    await supabase.from('purchase_payments').insert({
      purchase_order_id: payDialog.orderId, amount: payAmount, note: payNote || null,
    });

    const { data: payments } = await supabase.from('purchase_payments').select('amount').eq('purchase_order_id', payDialog.orderId);
    const totalPaid = (payments ?? []).reduce((s, p) => s + Number(p.amount), 0);
    const { data: order } = await supabase.from('purchase_orders').select('total').eq('id', payDialog.orderId).single();
    const newStatus = totalPaid >= Number(order?.total ?? 0) ? 'paid' : 'partial';
    await supabase.from('purchase_orders').update({ paid_amount: totalPaid, status: newStatus }).eq('id', payDialog.orderId);

    toast.success('تم تسجيل الدفعة');
    setPayDialog(null);
    setPayAmount(0);
    setPayNote('');
    if (expandedId) toggleExpand(expandedId);
  };

  const statusColor = (s: string) => s === 'paid' ? 'bg-success text-success-foreground' : s === 'partial' ? 'bg-warning text-warning-foreground' : 'bg-destructive text-destructive-foreground';

  const filtered = suppliers.filter(s => s.name.includes(search) || (s.phone && s.phone.includes(search)));

  const supplierOptions = suppliers.map(s => ({ value: s.id, label: s.name, sublabel: s.phone ?? undefined }));
  const productOptions = products.map(p => ({ value: p.id, label: p.name }));

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="flex-1 relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
        </div>
        <Button variant="outline" onClick={() => setPoDialogOpen(true)}><Plus className="h-4 w-4 ml-2" />أمر شراء</Button>
        <Button onClick={() => setDialogOpen(true)}><Plus className="h-4 w-4 ml-2" />مورد</Button>
      </div>

      <div className="space-y-3">
        {filtered.map(s => (
          <Card key={s.id}>
            <CardContent className="p-4">
              <button className="w-full text-right" onClick={() => toggleExpand(s.id)}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <Truck className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">{s.name}</p>
                      <p className="text-sm text-muted-foreground">{s.phone ?? 'بدون هاتف'}</p>
                    </div>
                  </div>
                  {expandedId === s.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </div>
              </button>

              {expandedId === s.id && (
                <div className="mt-4 border-t pt-3">
                  {loadingOrders ? (
                    <Loader2 className="h-5 w-5 animate-spin mx-auto text-primary" />
                  ) : orders.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">لا توجد أوامر شراء</p>
                  ) : (
                    <div className="space-y-3">
                      {orders.map(o => {
                        const remaining = Number(o.total) - Number(o.paid_amount);
                        return (
                          <div key={o.id} className="border rounded-lg p-3 text-sm space-y-2">
                            <div className="flex justify-between items-center">
                              <span className="text-muted-foreground">{new Date(o.created_at).toLocaleDateString('ar-EG')}</span>
                              <div className="flex items-center gap-2">
                                <Badge className={statusColor(o.status)}>
                                  {o.status === 'paid' ? 'مدفوع' : o.status === 'partial' ? 'جزئي' : 'غير مدفوع'}
                                </Badge>
                                <span className="font-bold">{Number(o.total).toFixed(2)} ج.م</span>
                              </div>
                            </div>
                            {o.purchase_items?.map((item: any, i: number) => (
                              <div key={i} className="flex justify-between text-xs text-muted-foreground">
                                <span>{item.products?.name} × {item.quantity}</span>
                                <span>{(Number(item.price) * item.quantity).toFixed(2)} ج.م</span>
                              </div>
                            ))}
                            <div className="flex justify-between text-xs">
                              <span>المدفوع: {Number(o.paid_amount).toFixed(2)} ج.م</span>
                              <span>المتبقي: {remaining.toFixed(2)} ج.م</span>
                            </div>
                            {remaining > 0 && (
                              <Button size="sm" variant="outline" onClick={() => { setPayDialog({ orderId: o.id, remaining }); setPayAmount(remaining); }}>
                                <DollarSign className="h-3 w-3 ml-1" />تسجيل دفعة
                              </Button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* New supplier */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>مورد جديد</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>الاسم *</Label><Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div><Label>الهاتف</Label><Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
          </div>
          <DialogFooter><Button onClick={handleCreate}>إنشاء</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New PO */}
      <Dialog open={poDialogOpen} onOpenChange={setPoDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>أمر شراء جديد</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>المورد</Label>
              <SmartSearch
                options={supplierOptions}
                value={poSupplierId}
                onChange={setPoSupplierId}
                placeholder="بحث عن مورد..."
              />
            </div>
            {poItems.map((item, i) => (
              <div key={i} className="grid grid-cols-3 gap-2 items-end">
                <div>
                  <Label className="text-xs">المنتج</Label>
                  <SmartSearch
                    options={productOptions}
                    value={item.product_id}
                    onChange={v => setPoItems(prev => prev.map((it, idx) => idx === i ? { ...it, product_id: v } : it))}
                    placeholder="بحث منتج..."
                  />
                </div>
                <div><Label className="text-xs">الكمية</Label><Input type="number" value={item.quantity} onChange={e => setPoItems(prev => prev.map((it, idx) => idx === i ? { ...it, quantity: +e.target.value } : it))} /></div>
                <div><Label className="text-xs">السعر</Label><Input type="number" value={item.price} onChange={e => setPoItems(prev => prev.map((it, idx) => idx === i ? { ...it, price: +e.target.value } : it))} /></div>
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={() => setPoItems(prev => [...prev, { product_id: '', quantity: 1, price: 0 }])}>
              <Plus className="h-3 w-3 ml-1" />إضافة منتج
            </Button>
          </div>
          <DialogFooter><Button onClick={createPO}>حفظ</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Payment dialog */}
      <Dialog open={!!payDialog} onOpenChange={() => setPayDialog(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>تسجيل دفعة</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>المبلغ (المتبقي: {payDialog?.remaining.toFixed(2)} ج.م)</Label><Input type="number" value={payAmount} onChange={e => setPayAmount(+e.target.value)} /></div>
            <div><Label>ملاحظة</Label><Input value={payNote} onChange={e => setPayNote(e.target.value)} /></div>
          </div>
          <DialogFooter><Button onClick={addPayment}>تسجيل</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
