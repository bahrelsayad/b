import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { Loader2, Settings, Store, Upload, X, ImageIcon, MessageCircle, Phone } from 'lucide-react';

export default function SettingsPage() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    supabase.from('settings').select('key, value').then(({ data }) => {
      const s: Record<string, string> = {};
      (data ?? []).forEach(r => { s[r.key] = r.value; });
      setSettings(s);
      if (s.store_logo) setLogoPreview(s.store_logo);
      setLoading(false);
    });
  }, []);

  const handleSave = async () => {
    setSaving(true);

    // Collect all settings keys that need to be saved/updated
    const keysToSave = [
      'points_earn_rate', 'points_redeem_rate', 'min_points_redeem',
      'max_points_per_invoice', 'points_expiry_enabled', 'points_expiry_days',
      'store_name', 'store_description', 'store_phone', 'store_address',
      'store_enabled', 'store_logo', 'store_whatsapp',
    ];

    for (const key of keysToSave) {
      if (settings[key] !== undefined) {
        // Try to update, if it doesn't exist, insert it
        const { error: updateError } = await supabase
          .from('settings')
          .update({ value: settings[key] })
          .eq('key', key);

        if (updateError) {
          // Might not exist, try insert
          const { error: insertError } = await supabase
            .from('settings')
            .insert({ key, value: settings[key] });

          if (insertError) {
            console.error(`Error saving ${key}:`, insertError);
          }
        }
      }
    }

    toast.success('تم حفظ الإعدادات');
    setSaving(false);
  };

  const update = (key: string, value: string) => {
    setSettings(s => ({ ...s, [key]: value }));
    if (key === 'store_logo') setLogoPreview(value || null);
  };

  // ── Logo Upload Handler ──────────────────────────────────────────
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('يجب اختيار ملف صورة فقط');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('حجم اللوجو يجب أن يكون أقل من 2 ميجابايت');
      return;
    }

    setUploadingLogo(true);

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `logo-${Date.now()}.${fileExt}`;
      const filePath = `logos/${fileName}`;

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('store-images')
        .upload(filePath, file);

      if (uploadError) {
        // Fallback: convert to base64
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64Url = reader.result as string;
          update('store_logo', base64Url);
          toast.success('تم رفع اللوجو');
        };
        reader.readAsDataURL(file);
        setUploadingLogo(false);
        return;
      }

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('store-images')
        .getPublicUrl(filePath);

      update('store_logo', urlData.publicUrl);
      toast.success('تم رفع اللوجو بنجاح');
    } catch (err) {
      toast.error('حدث خطأ أثناء رفع اللوجو');
    } finally {
      setUploadingLogo(false);
      if (logoInputRef.current) {
        logoInputRef.current.value = '';
      }
    }
  };

  const removeLogo = () => {
    update('store_logo', '');
    toast.success('تم إزالة اللوجو');
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="max-w-lg space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Settings className="h-5 w-5 text-primary" />
            إعدادات النقاط
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>معدل كسب النقاط (كل X ج.م = 1 نقطة)</Label>
            <Input type="number" value={settings.points_earn_rate ?? ''} onChange={e => update('points_earn_rate', e.target.value)} />
          </div>
          <div>
            <Label>معدل استبدال النقاط (كل Y نقطة = 1 ج.م خصم)</Label>
            <Input type="number" value={settings.points_redeem_rate ?? ''} onChange={e => update('points_redeem_rate', e.target.value)} />
          </div>
          <div>
            <Label>الحد الأدنى للاستبدال (نقاط)</Label>
            <Input type="number" value={settings.min_points_redeem ?? ''} onChange={e => update('min_points_redeem', e.target.value)} />
          </div>
          <div>
            <Label>الحد الأقصى للنقاط في الفاتورة</Label>
            <Input type="number" value={settings.max_points_per_invoice ?? ''} onChange={e => update('max_points_per_invoice', e.target.value)} />
          </div>
          <div className="flex items-center gap-3">
            <Switch
              checked={settings.points_expiry_enabled === 'true'}
              onCheckedChange={v => update('points_expiry_enabled', v ? 'true' : 'false')}
            />
            <Label>تفعيل انتهاء صلاحية النقاط</Label>
          </div>
          {settings.points_expiry_enabled === 'true' && (
            <div>
              <Label>مدة الصلاحية (أيام)</Label>
              <Input type="number" value={settings.points_expiry_days ?? ''} onChange={e => update('points_expiry_days', e.target.value)} />
            </div>
          )}
          <Button onClick={handleSave} disabled={saving} className="w-full">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'حفظ الإعدادات'}
          </Button>
        </CardContent>
      </Card>

      {/* ── Store Settings ─────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Store className="h-5 w-5 text-primary" />
            إعدادات المتجر
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Logo Upload Section */}
          <div>
            <Label className="mb-2 block">لوجو المتجر</Label>
            <div className="flex items-center gap-4">
              {/* Logo Preview */}
              <div className="w-20 h-20 rounded-xl border-2 border-dashed border-muted-foreground/20 overflow-hidden flex items-center justify-center flex-shrink-0 bg-muted/30">
                {logoPreview ? (
                  <img src={logoPreview} alt="Store Logo" className="w-full h-full object-cover" />
                ) : (
                  <ImageIcon className="h-8 w-8 text-muted-foreground/30" />
                )}
              </div>
              <div className="flex flex-col gap-2">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleLogoUpload}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => logoInputRef.current?.click()}
                  disabled={uploadingLogo}
                  className="w-fit"
                >
                  {uploadingLogo ? (
                    <Loader2 className="h-4 w-4 animate-spin ml-1" />
                  ) : (
                    <Upload className="h-4 w-4 ml-1" />
                  )}
                  {uploadingLogo ? 'جاري الرفع...' : 'رفع لوجو'}
                </Button>
                {logoPreview && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={removeLogo}
                    className="w-fit text-destructive hover:text-destructive"
                  >
                    <X className="h-4 w-4 ml-1" />
                    إزالة اللوجو
                  </Button>
                )}
                <p className="text-[10px] text-muted-foreground">
                  PNG, JPG — حتى 2 ميجابايت
                </p>
              </div>
            </div>
          </div>

          <div>
            <Label>اسم المتجر</Label>
            <Input value={settings.store_name ?? ''} onChange={e => update('store_name', e.target.value)} placeholder="بيكو" />
          </div>
          <div>
            <Label>وصف المتجر</Label>
            <Input value={settings.store_description ?? ''} onChange={e => update('store_description', e.target.value)} placeholder="متجرك المفضل للتسوق" />
          </div>
          <div>
            <Label className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5" />
              رقم الهاتف
            </Label>
            <Input value={settings.store_phone ?? ''} onChange={e => update('store_phone', e.target.value)} placeholder="01xxxxxxxxx" dir="ltr" className="text-left" />
          </div>
          <div>
            <Label className="flex items-center gap-2">
              <MessageCircle className="h-3.5 w-3.5 text-green-600" />
              رقم واتساب للطلبات
            </Label>
            <Input
              value={settings.store_whatsapp ?? ''}
              onChange={e => update('store_whatsapp', e.target.value)}
              placeholder="01xxxxxxxxx (يختلف عن رقم الهاتف)"
              dir="ltr"
              className="text-left"
            />
            <p className="text-[10px] text-muted-foreground mt-1">
              إذا لم تملأ هذا الحقل، سيتم استخدام رقم الهاتف للتواصل عبر واتساب
            </p>
          </div>
          <div>
            <Label>عنوان المتجر</Label>
            <Input value={settings.store_address ?? ''} onChange={e => update('store_address', e.target.value)} placeholder="المدينة، الشارع" />
          </div>
          <div className="flex items-center gap-3">
            <Switch
              checked={settings.store_enabled !== 'false'}
              onCheckedChange={v => update('store_enabled', v ? 'true' : 'false')}
            />
            <Label>تفعيل المتجر</Label>
          </div>
          {settings.store_enabled === 'false' && (
            <p className="text-xs text-muted-foreground bg-muted rounded-lg p-2">
              عند تعطيل المتجر، سيظهر للزوار رسالة "المتجر مغلق حالياً" بدلاً من المنتجات.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
