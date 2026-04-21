import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { fetchWithOffline } from '@/lib/offlineFetch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Plus, Search, Pencil, Trash2, Loader2, Tag, Copy } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DiscountCode {
  id: string; code: string; type: string; value: number;
  min_order: number; max_uses: number | null; used_count: number;
  is_active: boolean; expires_at: string | null; created_at: string;
}

const emptyForm = {
  code: '', type: 'amount' as string, value: 0, min_order: 0,
  max_uses: '' as string | number, is_active: true, expires_at: '',
};

export default function DiscountCodesPage() {
  const [codes, setCodes] = useState<DiscountCode[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<DiscountCode | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetch = async () => {
    const data = await fetchWithOffline('discount_codes', async () => {
      const { data } = await supabase.from('discount_codes').select('*').order('created_at', { ascending: false });
      return (data as any) ?? [];
    });
    setCodes(data as any);
    setLoading(false);
  };

  useEffect(() => { fetch(); }, []);

  const openAdd = () => { setEditing(null); setForm(emptyForm); setDialogOpen(true); };
  const openEdit = (c: DiscountCode) => {
    setEditing(c);
    setForm({
      code: c.code, type: c.type, value: c.value, min_order: c.min_order,
      max_uses: c.max_uses ?? '', is_active: c.is_active,
      expires_at: c.expires_at ? c.expires_at.split('T')[0] : '',
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.code.trim()) { toast.error('يجب إدخال الكود'); return; }
    if (form.value <= 0) { toast.error('يجب إدخال قيمة الخصم'); return; }
    setSaving(true);

    const payload = {
      code: form.code.toUpperCase().trim(),
      type: form.type,
      value: form.value,
      min_order: form.min_order,
      max_uses: form.max_uses === '' ? null : Number(form.max_uses),
      is_active: form.is_active,
      expires_at: form.expires_at ? new Date(form.expires_at).toISOString() : null,
    };

    if (editing) {
      const { error } = await supabase.from('discount_codes').update(payload).eq('id', editing.id);
      if (error) toast.error('خطأ في التحديث'); else toast.success('تم التحديث');
    } else {
      const { error } = await supabase.from('discount_codes').insert(payload);
      if (error) {
        if (error.code === '23505') toast.error('هذا الكود موجود بالفعل');
        else toast.error('خطأ في الإضافة');
      } else toast.success('تمت الإضافة');
    }
    setSaving(false);
    setDialogOpen(false);
    fetch();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا الكود؟')) return;
    await supabase.from('discount_codes').delete().eq('id', id);
    toast.success('تم الحذف');
    fetch();
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success('تم نسخ الكود');
  };

  const isExpired = (c: DiscountCode) => c.expires_at && new Date(c.expires_at) < new Date();
  const isUsedUp = (c: DiscountCode) => c.max_uses !== null && c.used_count >= c.max_uses;

  const filtered = codes.filter(c => c.code.includes(search.toUpperCase()));

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="flex-1 relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="بحث بالكود..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
        </div>
        <Button onClick={openAdd}><Plus className="h-4 w-4 ml-2" />كود جديد</Button>
      </div>

      <div className="grid gap-3">
        {filtered.map(c => {
          const expired = isExpired(c);
          const usedUp = isUsedUp(c);
          const active = c.is_active && !expired && !usedUp;

          return (
            <Card key={c.id} className={cn(!active && 'opacity-60')}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={cn("h-10 w-10 rounded-full flex items-center justify-center", active ? "bg-primary/10" : "bg-muted")}>
                      <Tag className={cn("h-5 w-5", active ? "text-primary" : "text-muted-foreground")} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => copyCode(c.code)} className="font-mono font-bold text-lg tracking-wider hover:text-primary transition-colors flex items-center gap-1">
                          {c.code}
                          <Copy className="h-3 w-3 text-muted-foreground" />
                        </button>
                        {!active && (
                          <Badge variant="destructive" className="text-xs">
                            {expired ? 'منتهي' : usedUp ? 'مستنفد' : 'معطل'}
                          </Badge>
                        )}
                        {active && <Badge className="text-xs bg-success text-success-foreground">فعال</Badge>}
                      </div>
                      <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                        <span>{c.type === 'percent' ? `${c.value}%` : `${c.value} ج.م`}</span>
                        {c.min_order > 0 && <span>حد أدنى: {c.min_order} ج.م</span>}
                        <span>استخدام: {c.used_count}{c.max_uses !== null ? `/${c.max_uses}` : ''}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(c)}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(c.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
        {filtered.length === 0 && <p className="text-center text-muted-foreground py-8">لا توجد أكواد خصم</p>}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? 'تعديل كود الخصم' : 'كود خصم جديد'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>الكود *</Label>
              <Input value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} placeholder="مثال: WELCOME20" className="font-mono tracking-wider" />
            </div>
            <div className="flex items-center gap-4">
              <Label>النوع:</Label>
              <div className="flex items-center gap-2">
                <Button size="sm" variant={form.type === 'amount' ? 'default' : 'outline'} onClick={() => setForm(f => ({ ...f, type: 'amount' }))}>مبلغ ثابت</Button>
                <Button size="sm" variant={form.type === 'percent' ? 'default' : 'outline'} onClick={() => setForm(f => ({ ...f, type: 'percent' }))}>نسبة %</Button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>{form.type === 'percent' ? 'النسبة %' : 'المبلغ (ج.م)'}</Label>
                <Input type="number" value={form.value} onChange={e => setForm(f => ({ ...f, value: +e.target.value }))} />
              </div>
              <div>
                <Label>الحد الأدنى للطلب</Label>
                <Input type="number" value={form.min_order} onChange={e => setForm(f => ({ ...f, min_order: +e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>عدد الاستخدامات (فارغ = لا نهائي)</Label>
                <Input type="number" value={form.max_uses} onChange={e => setForm(f => ({ ...f, max_uses: e.target.value }))} placeholder="لا نهائي" />
              </div>
              <div>
                <Label>تاريخ الانتهاء</Label>
                <Input type="date" value={form.expires_at} onChange={e => setForm(f => ({ ...f, expires_at: e.target.value }))} />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={form.is_active} onCheckedChange={v => setForm(f => ({ ...f, is_active: v }))} />
              <Label>فعال</Label>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : editing ? 'تحديث' : 'إضافة'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
