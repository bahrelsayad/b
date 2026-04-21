import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { fetchWithOffline } from '@/lib/offlineFetch';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Plus, Search, Loader2, Pencil, Trash2, Calendar, Phone, User } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Reservation {
  id: string; customer_name: string; customer_phone: string | null;
  details: string; total_amount: number; deposit: number; remaining: number;
  pickup_date: string | null; status: string; notes: string | null;
  created_at: string; customer_id: string | null;
}

const statusLabels: Record<string, { label: string; color: string }> = {
  pending: { label: 'قيد الانتظار', color: 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20' },
  confirmed: { label: 'مؤكد', color: 'bg-blue-500/10 text-blue-600 border-blue-500/20' },
  completed: { label: 'مكتمل', color: 'bg-green-500/10 text-green-600 border-green-500/20' },
  cancelled: { label: 'ملغي', color: 'bg-red-500/10 text-red-600 border-red-500/20' },
};

const emptyForm = {
  customer_name: '', customer_phone: '', details: '',
  total_amount: 0, deposit: 0, pickup_date: '', status: 'pending', notes: '',
};

export default function ReservationsPage() {
  const { user } = useAuth();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Reservation | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [statusFilter, setStatusFilter] = useState('الكل');

  const fetchData = async () => {
    const data = await fetchWithOffline('reservations', async () => {
      const { data } = await supabase.from('reservations').select('*').order('created_at', { ascending: false });
      return (data as any) ?? [];
    });
    setReservations(data as any);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const openAdd = () => { setEditing(null); setForm(emptyForm); setDialogOpen(true); };
  const openEdit = (r: Reservation) => {
    setEditing(r);
    setForm({
      customer_name: r.customer_name, customer_phone: r.customer_phone ?? '',
      details: r.details, total_amount: r.total_amount, deposit: r.deposit,
      pickup_date: r.pickup_date ?? '', status: r.status, notes: r.notes ?? '',
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.customer_name.trim() || !form.details.trim()) {
      toast.error('يجب إدخال اسم العميل وتفاصيل الحجز'); return;
    }
    setSaving(true);
    const payload = {
      customer_name: form.customer_name,
      customer_phone: form.customer_phone || null,
      details: form.details,
      total_amount: form.total_amount,
      deposit: form.deposit,
      pickup_date: form.pickup_date || null,
      status: form.status,
      notes: form.notes || null,
      created_by: user?.id,
    };

    if (editing) {
      const { error } = await supabase.from('reservations').update(payload).eq('id', editing.id);
      if (error) toast.error('خطأ'); else toast.success('تم التحديث');
    } else {
      const { error } = await supabase.from('reservations').insert(payload);
      if (error) toast.error('خطأ'); else toast.success('تم إنشاء الحجز');
    }
    setSaving(false); setDialogOpen(false); fetchData();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا الحجز؟')) return;
    await supabase.from('reservations').delete().eq('id', id);
    toast.success('تم الحذف'); fetchData();
  };

  const filtered = reservations.filter(r => {
    const matchSearch = !search.trim() || r.customer_name.includes(search) || (r.customer_phone && r.customer_phone.includes(search)) || r.details.includes(search);
    const matchStatus = statusFilter === 'الكل' || r.status === statusFilter;
    return matchSearch && matchStatus;
  });

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="flex-1 relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="بحث بالاسم أو الهاتف أو التفاصيل..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
        </div>
        <Button onClick={openAdd}><Plus className="h-4 w-4 ml-2" />حجز جديد</Button>
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {['الكل', 'pending', 'confirmed', 'completed', 'cancelled'].map(s => (
          <button key={s} onClick={() => setStatusFilter(s)} className={cn(
            "px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap border transition-colors",
            statusFilter === s ? "bg-primary text-primary-foreground border-primary" : "bg-card text-muted-foreground border-border"
          )}>{s === 'الكل' ? 'الكل' : statusLabels[s]?.label}</button>
        ))}
      </div>

      <div className="space-y-2">
        {filtered.map(r => (
          <Card key={r.id}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium">{r.customer_name}</span>
                    <Badge className={cn("text-xs border", statusLabels[r.status]?.color)}>
                      {statusLabels[r.status]?.label}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{r.details}</p>
                  <div className="flex flex-wrap gap-3 mt-2 text-xs text-muted-foreground">
                    {r.customer_phone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{r.customer_phone}</span>}
                    {r.pickup_date && <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{new Date(r.pickup_date).toLocaleDateString('ar-EG')}</span>}
                    <span>الإجمالي: {Number(r.total_amount).toFixed(0)} ج.م</span>
                    <span>العربون: {Number(r.deposit).toFixed(0)} ج.م</span>
                    <span className="font-bold text-primary">المتبقي: {Number(r.remaining).toFixed(0)} ج.م</span>
                  </div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <Button variant="ghost" size="icon" onClick={() => openEdit(r)}><Pencil className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(r.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        {filtered.length === 0 && <p className="text-center text-muted-foreground py-8">لا توجد حجوزات</p>}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? 'تعديل الحجز' : 'حجز جديد'}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>اسم العميل *</Label><Input value={form.customer_name} onChange={e => setForm(f => ({ ...f, customer_name: e.target.value }))} /></div>
            <div><Label>الهاتف</Label><Input value={form.customer_phone} onChange={e => setForm(f => ({ ...f, customer_phone: e.target.value }))} /></div>
            <div><Label>تفاصيل الحجز *</Label><Input value={form.details} onChange={e => setForm(f => ({ ...f, details: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>المبلغ الإجمالي</Label><Input type="number" value={form.total_amount} onChange={e => setForm(f => ({ ...f, total_amount: +e.target.value }))} /></div>
              <div><Label>العربون</Label><Input type="number" value={form.deposit} onChange={e => setForm(f => ({ ...f, deposit: +e.target.value }))} /></div>
            </div>
            <div><Label>تاريخ الاستلام</Label><Input type="date" value={form.pickup_date} onChange={e => setForm(f => ({ ...f, pickup_date: e.target.value }))} /></div>
            {editing && (
              <div>
                <Label>الحالة</Label>
                <div className="flex gap-1.5 mt-1">
                  {Object.entries(statusLabels).map(([key, { label }]) => (
                    <button key={key} onClick={() => setForm(f => ({ ...f, status: key }))} className={cn(
                      "px-3 py-1.5 rounded-md text-xs font-medium border transition-colors",
                      form.status === key ? "bg-primary text-primary-foreground border-primary" : "bg-card text-muted-foreground border-border"
                    )}>{label}</button>
                  ))}
                </div>
              </div>
            )}
            <div><Label>ملاحظات</Label><Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
          </div>
          <DialogFooter>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : editing ? 'تحديث' : 'إنشاء'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
