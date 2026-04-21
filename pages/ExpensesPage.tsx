import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { getCachedTable } from '@/lib/offlineDb';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Plus, Search, Loader2, Trash2, Store, DollarSign, Calendar } from 'lucide-react';

interface Expense {
  id: string;
  description: string;
  amount: number;
  category: string;
  created_at: string;
  created_by: string | null;
}

interface StoreUsage {
  id: string;
  quantity: number;
  reason: string | null;
  created_at: string;
  products: { name: string; buy_price: number } | null;
}

export default function ExpensesPage() {
  const { user } = useAuth();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [storeUsage, setStoreUsage] = useState<StoreUsage[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ description: '', amount: 0, category: 'عام' });
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<'expenses' | 'store_usage'>('expenses');
  const [period, setPeriod] = useState<'today' | 'month' | 'all'>('today');

  const fetchData = async () => {
    setLoading(true);
    try {
      if (navigator.onLine) {
        let from: string | null = null;
        const now = new Date();
        if (period === 'today') from = now.toISOString().split('T')[0];
        else if (period === 'month') from = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];

        let expQuery = supabase.from('expenses').select('*').order('created_at', { ascending: false });
        let usageQuery = supabase.from('store_usage').select('id, quantity, reason, created_at, products:product_id(name, buy_price)').order('created_at', { ascending: false });

        if (from) {
          expQuery = expQuery.gte('created_at', from);
          usageQuery = usageQuery.gte('created_at', from);
        }

        const [{ data: exp }, { data: usage }] = await Promise.all([expQuery, usageQuery]);
        setExpenses((exp as any) ?? []);
        setStoreUsage((usage as any) ?? []);
      } else {
        const [exp, usage] = await Promise.all([
          getCachedTable('expenses'),
          getCachedTable('store_usage'),
        ]);
        setExpenses(exp as any);
        setStoreUsage(usage as any);
      }
    } catch {
      const [exp, usage] = await Promise.all([
        getCachedTable('expenses'),
        getCachedTable('store_usage'),
      ]);
      setExpenses(exp as any);
      setStoreUsage(usage as any);
    }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [period]);

  const handleAdd = async () => {
    if (!form.description.trim()) { toast.error('يجب إدخال وصف المصروف'); return; }
    if (form.amount <= 0) { toast.error('المبلغ يجب أن يكون أكبر من صفر'); return; }
    setSaving(true);
    const { error } = await supabase.from('expenses').insert({
      description: form.description,
      amount: form.amount,
      category: form.category || 'عام',
      created_by: user?.id,
    });
    if (error) toast.error('خطأ في الإضافة');
    else { toast.success('تمت إضافة المصروف'); setDialogOpen(false); setForm({ description: '', amount: 0, category: 'عام' }); fetchData(); }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('حذف هذا المصروف؟')) return;
    await supabase.from('expenses').delete().eq('id', id);
    toast.success('تم الحذف');
    fetchData();
  };

  const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount), 0);
  const totalStoreUsage = storeUsage.reduce((s, u) => s + (Number((u.products as any)?.buy_price || 0) * u.quantity), 0);
  const grandTotal = totalExpenses + totalStoreUsage;

  const filteredExpenses = expenses.filter(e =>
    !search.trim() || e.description.includes(search) || e.category.includes(search)
  );
  const filteredUsage = storeUsage.filter(u =>
    !search.trim() || (u.products as any)?.name?.includes(search) || (u.reason && u.reason.includes(search))
  );

  return (
    <div className="space-y-4">
      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="border-0 bg-gradient-to-br from-red-500/5 to-transparent">
          <CardContent className="p-3 text-center">
            <DollarSign className="h-5 w-5 text-red-500 mx-auto mb-1" />
            <p className="text-lg font-bold">{totalExpenses.toFixed(2)}</p>
            <p className="text-[10px] text-muted-foreground">مصروفات</p>
          </CardContent>
        </Card>
        <Card className="border-0 bg-gradient-to-br from-orange-500/5 to-transparent">
          <CardContent className="p-3 text-center">
            <Store className="h-5 w-5 text-orange-500 mx-auto mb-1" />
            <p className="text-lg font-bold">{totalStoreUsage.toFixed(2)}</p>
            <p className="text-[10px] text-muted-foreground">استخدام محل</p>
          </CardContent>
        </Card>
        <Card className="border-0 bg-gradient-to-br from-destructive/5 to-transparent">
          <CardContent className="p-3 text-center">
            <DollarSign className="h-5 w-5 text-destructive mx-auto mb-1" />
            <p className="text-lg font-bold text-destructive">{grandTotal.toFixed(2)}</p>
            <p className="text-[10px] text-muted-foreground">الإجمالي</p>
          </CardContent>
        </Card>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex bg-muted/50 p-0.5 rounded-lg">
          {(['today', 'month', 'all'] as const).map(p => (
            <button key={p} onClick={() => setPeriod(p)} className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${period === p ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}>
              {p === 'today' ? 'اليوم' : p === 'month' ? 'الشهر' : 'الكل'}
            </button>
          ))}
        </div>
        <div className="flex bg-muted/50 p-0.5 rounded-lg">
          <button onClick={() => setTab('expenses')} className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${tab === 'expenses' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}>مصروفات</button>
          <button onClick={() => setTab('store_usage')} className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${tab === 'store_usage' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}>استخدام محل</button>
        </div>
        <Button size="sm" onClick={() => setDialogOpen(true)} className="mr-auto"><Plus className="h-3.5 w-3.5 ml-1" />مصروف</Button>
      </div>

      <div className="relative">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-32"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
      ) : tab === 'expenses' ? (
        <div className="space-y-2">
          {filteredExpenses.map(e => (
            <div key={e.id} className="bg-card border rounded-lg p-3 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">{e.description}</p>
                <div className="flex gap-2 mt-1 text-xs text-muted-foreground">
                  <Badge variant="outline" className="text-[10px]">{e.category}</Badge>
                  <span>{new Date(e.created_at).toLocaleDateString('ar-EG')}</span>
                  <span>{new Date(e.created_at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-destructive">{Number(e.amount).toFixed(2)} ج.م</span>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDelete(e.id)}>
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </Button>
              </div>
            </div>
          ))}
          {filteredExpenses.length === 0 && <p className="text-center text-muted-foreground py-8">لا توجد مصروفات</p>}
        </div>
      ) : (
        <div className="space-y-2">
          {filteredUsage.map(u => (
            <div key={u.id} className="bg-card border rounded-lg p-3 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">{(u.products as any)?.name ?? 'منتج'}</p>
                <div className="flex gap-2 mt-1 text-xs text-muted-foreground">
                  <span>الكمية: {u.quantity}</span>
                  <span>سعر الشراء: {Number((u.products as any)?.buy_price || 0).toFixed(2)} ج.م</span>
                  {u.reason && <span>السبب: {u.reason}</span>}
                  <span>{new Date(u.created_at).toLocaleDateString('ar-EG')}</span>
                </div>
              </div>
              <span className="font-bold text-orange-600">
                {(Number((u.products as any)?.buy_price || 0) * u.quantity).toFixed(2)} ج.م
              </span>
            </div>
          ))}
          {filteredUsage.length === 0 && <p className="text-center text-muted-foreground py-8">لا توجد استخدامات</p>}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>إضافة مصروف</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>الوصف *</Label><Input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
            <div><Label>المبلغ *</Label><Input type="number" value={form.amount || ''} onChange={e => setForm(f => ({ ...f, amount: +e.target.value }))} /></div>
            <div><Label>التصنيف</Label><Input value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} placeholder="عام" /></div>
          </div>
          <DialogFooter>
            <Button onClick={handleAdd} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'إضافة'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
