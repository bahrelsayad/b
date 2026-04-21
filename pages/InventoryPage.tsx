import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { fetchWithOffline } from '@/lib/offlineFetch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import SmartSearch from '@/components/SmartSearch';
import { toast } from 'sonner';
import { Search, Package, Loader2, AlertTriangle } from 'lucide-react';

interface Product { id: string; name: string; quantity: number; min_quantity: number; category: string | null; }

const adjustTypes = [
  { value: 'add', label: 'إضافة' },
  { value: 'deduct', label: 'خصم' },
  { value: 'damaged', label: 'تالف' },
  { value: 'manual_count', label: 'جرد يدوي' },
];

export default function InventoryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'low'>('all');
  const [loading, setLoading] = useState(true);
  const [adjustDialog, setAdjustDialog] = useState<Product | null>(null);
  const [adjType, setAdjType] = useState('add');
  const [adjQty, setAdjQty] = useState(0);
  const [adjNote, setAdjNote] = useState('');

  const fetchProducts = async () => {
    const data = await fetchWithOffline('products', async () => {
      const { data } = await supabase.from('products').select('id, name, quantity, min_quantity, category').eq('type', 'product').order('name');
      return data ?? [];
    });
    setProducts(data as any);
    setLoading(false);
  };

  useEffect(() => { fetchProducts(); }, []);

  const handleAdjust = async () => {
    if (!adjustDialog || adjQty <= 0) return;
    let newQty = adjustDialog.quantity;
    if (adjType === 'add') newQty += adjQty;
    else if (adjType === 'deduct') newQty = Math.max(0, newQty - adjQty);
    else if (adjType === 'damaged') newQty = Math.max(0, newQty - adjQty);
    else if (adjType === 'manual_count') newQty = adjQty;

    await supabase.from('products').update({ quantity: newQty }).eq('id', adjustDialog.id);
    await supabase.from('stock_adjustments').insert({
      product_id: adjustDialog.id, type: adjType, quantity: adjQty, note: adjNote || null,
    });
    toast.success('تم تعديل المخزون');
    setAdjustDialog(null);
    setAdjQty(0);
    setAdjNote('');
    fetchProducts();
  };

  let filtered = products.filter(p => p.name.includes(search) || (p.category && p.category.includes(search)));
  if (filter === 'low') filtered = filtered.filter(p => p.quantity <= p.min_quantity);

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant={filter === 'all' ? 'default' : 'outline'} onClick={() => setFilter('all')}>الكل</Button>
          <Button size="sm" variant={filter === 'low' ? 'destructive' : 'outline'} onClick={() => setFilter('low')}>
            <AlertTriangle className="h-3 w-3 ml-1" />منخفض ({products.filter(p => p.quantity <= p.min_quantity).length})
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        {filtered.map(p => (
          <Card key={p.id} className={p.quantity <= p.min_quantity ? 'border-destructive/30' : ''}>
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Package className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">{p.name}</p>
                  {p.category && <p className="text-xs text-muted-foreground">{p.category}</p>}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={p.quantity <= p.min_quantity ? 'destructive' : 'secondary'}>
                  {p.quantity} / {p.min_quantity}
                </Badge>
                <Button size="sm" variant="outline" onClick={() => { setAdjustDialog(p); setAdjType('add'); }}>تعديل</Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={!!adjustDialog} onOpenChange={() => setAdjustDialog(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>تعديل مخزون - {adjustDialog?.name}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">الكمية الحالية: {adjustDialog?.quantity}</p>
            <div>
              <Label>نوع التعديل</Label>
              <SmartSearch
                options={adjustTypes}
                value={adjType}
                onChange={setAdjType}
                placeholder="بحث عن نوع التعديل..."
              />
            </div>
            <div>
              <Label>{adjType === 'manual_count' ? 'الكمية الفعلية' : 'الكمية'}</Label>
              <Input type="number" value={adjQty} onChange={e => setAdjQty(+e.target.value)} />
            </div>
            <div><Label>ملاحظة</Label><Textarea value={adjNote} onChange={e => setAdjNote(e.target.value)} /></div>
          </div>
          <DialogFooter><Button onClick={handleAdjust}>حفظ</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
