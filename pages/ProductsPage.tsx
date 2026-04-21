import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { fetchWithOffline } from '@/lib/offlineFetch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Plus, Search, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import ProductFormDialog from '@/components/products/ProductFormDialog';
import ProductTable from '@/components/products/ProductTable';
import ProductCard from '@/components/products/ProductCard';
import type { Product } from '@/components/products/ProductTable';

const emptyProduct = {
  name: '', barcode: '', buy_price: 0, sell_price: 0,
  quantity: 0, min_quantity: 0, category: '', type: 'product' as string,
  fixed_price: true, image_url: '', show_in_store: true,
};

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState(emptyProduct);
  const [saving, setSaving] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('الكل');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchProducts = async () => {
    const data = await fetchWithOffline('products', async () => {
      const { data } = await supabase.from('products').select('*').order('created_at', { ascending: false });
      return data ?? [];
    });
    setProducts(data);
    setLoading(false);
  };

  useEffect(() => { fetchProducts(); }, []);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyProduct);
    setImagePreview(null);
    setDialogOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name: p.name, barcode: p.barcode ?? '', buy_price: p.buy_price,
      sell_price: p.sell_price, quantity: p.quantity, min_quantity: p.min_quantity,
      category: p.category ?? '', type: p.type, fixed_price: p.fixed_price,
      image_url: p.image_url ?? '', show_in_store: p.show_in_store ?? true,
    });
    setImagePreview(p.image_url ?? null);
    setDialogOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('يجب اختيار ملف صورة فقط'); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error('حجم الصورة يجب أن يكون أقل من 5 ميجابايت'); return; }

    setUploadingImage(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${fileExt}`;
      const filePath = `products/${fileName}`;
      const { error: uploadError } = await supabase.storage.from('store-images').upload(filePath, file);

      if (uploadError) {
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64Url = reader.result as string;
          setImagePreview(base64Url);
          setForm(f => ({ ...f, image_url: base64Url }));
          toast.success('تم رفع الصورة');
        };
        reader.readAsDataURL(file);
        setUploadingImage(false);
        return;
      }

      const { data: urlData } = supabase.storage.from('store-images').getPublicUrl(filePath);
      const imageUrl = urlData.publicUrl;
      setImagePreview(imageUrl);
      setForm(f => ({ ...f, image_url: imageUrl }));
      toast.success('تم رفع الصورة بنجاح');
    } catch (err) {
      toast.error('حدث خطأ أثناء رفع الصورة');
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const removeImage = () => {
    setImagePreview(null);
    setForm(f => ({ ...f, image_url: '' }));
  };

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error('يجب إدخال اسم المنتج'); return; }
    if (form.barcode) {
      const query = supabase.from('products').select('id').eq('barcode', form.barcode);
      if (editing) query.neq('id', editing.id);
      const { data: dup } = await query.maybeSingle();
      if (dup) { toast.error('هذا الباركود مستخدم بالفعل لمنتج آخر'); return; }
    }
    setSaving(true);
    const payload = {
      name: form.name, barcode: form.barcode || null,
      buy_price: form.buy_price, sell_price: form.sell_price,
      quantity: form.type === 'service' ? 0 : form.quantity,
      min_quantity: form.type === 'service' ? 0 : form.min_quantity,
      category: form.category || null, type: form.type,
      fixed_price: form.fixed_price, image_url: form.image_url || null,
      show_in_store: form.show_in_store,
    };
    if (editing) {
      const { error } = await supabase.from('products').update(payload).eq('id', editing.id);
      if (error) {
        if (error.code === '23505') toast.error('الباركود مستخدم بالفعل');
        else toast.error('خطأ في التحديث');
      } else toast.success('تم التحديث');
    } else {
      const { error } = await supabase.from('products').insert(payload);
      if (error) {
        if (error.code === '23505') toast.error('الباركود مستخدم بالفعل');
        else toast.error('خطأ في الإضافة');
      } else toast.success('تمت الإضافة');
    }
    setSaving(false);
    setDialogOpen(false);
    fetchProducts();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا المنتج؟')) return;
    await supabase.from('products').delete().eq('id', id);
    toast.success('تم الحذف');
    fetchProducts();
  };

  const categories = ['الكل', ...Array.from(new Set(products.map(p => p.category).filter(Boolean) as string[]))];

  const filtered = products.filter(p => {
    const matchSearch = !search.trim() || p.name.includes(search) || (p.barcode && p.barcode.includes(search)) || (p.category && p.category.includes(search));
    const matchCategory = categoryFilter === 'الكل' || p.category === categoryFilter;
    return matchSearch && matchCategory;
  });

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex-1 relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="بحث بالاسم أو الباركود أو التصنيف..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
        </div>
        <Button onClick={openAdd}><Plus className="h-4 w-4 ml-2" />إضافة</Button>
      </div>

      {/* Category filter */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {categories.map(c => (
          <button key={c} onClick={() => setCategoryFilter(c)} className={cn(
            "px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap border transition-colors",
            categoryFilter === c ? "bg-primary text-primary-foreground border-primary" : "bg-card text-muted-foreground border-border hover:border-primary/40"
          )}>{c}</button>
        ))}
      </div>

      {/* Stats summary */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="bg-primary/5 rounded-lg p-2">
          <p className="text-lg font-bold">{filtered.length}</p>
          <p className="text-[10px] text-muted-foreground">منتج</p>
        </div>
        <div className="bg-destructive/5 rounded-lg p-2">
          <p className="text-lg font-bold text-destructive">{filtered.filter(p => p.type === 'product' && p.quantity <= p.min_quantity).length}</p>
          <p className="text-[10px] text-muted-foreground">مخزون منخفض</p>
        </div>
        <div className="bg-accent/10 rounded-lg p-2">
          <p className="text-lg font-bold">{filtered.filter(p => p.type === 'service').length}</p>
          <p className="text-[10px] text-muted-foreground">خدمة</p>
        </div>
      </div>

      <ProductTable filtered={filtered} openEdit={openEdit} handleDelete={handleDelete} />
      <ProductCard filtered={filtered} openEdit={openEdit} handleDelete={handleDelete} />

      <ProductFormDialog
        dialogOpen={dialogOpen} setDialogOpen={setDialogOpen}
        editing={editing} form={form} setForm={setForm}
        saving={saving} handleSave={handleSave}
        uploadingImage={uploadingImage} imagePreview={imagePreview}
        fileInputRef={fileInputRef} handleImageUpload={handleImageUpload}
        removeImage={removeImage}
      />
    </div>
  );
}
