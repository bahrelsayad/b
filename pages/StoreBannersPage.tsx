'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import {
  Plus, Trash2, Edit, Eye, EyeOff, GripVertical,
  Sparkles, Package, Tag, Loader2, X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useBanners } from '@/components/banners/useBanners';
import { getIcon, bannerToForm } from '@/components/banners/utils';
import BannerPreview from '@/components/banners/BannerPreview';
import GradientBar from '@/components/banners/GradientBar';
import BannerCard from '@/components/banners/BannerCard';
import BannerFormDialog from '@/components/banners/BannerFormDialog';

export default function StoreBannersPage() {
  const {
    banners, loading, saving,
    formOpen, setFormOpen, deleteOpen, previewOpen, setPreviewOpen, previewBanner,
    editingId, form, deleteId, dragIdx,
    uploadingImage, imagePreview, dragOver, setDragOver, fileInputRef, livePreview,
    openCreate, openEdit, openDelete, closeDelete, openPreview,
    handleSave, handleDelete, handleToggleActive,
    handleMoveUp, handleMoveDown, handleDragStart, handleDragOver, handleDragEnd,
    updateForm, handleImageUpload, removeImage, handleDrop, setImagePreview,
  } = useBanners();

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-background/80 backdrop-blur-lg border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-violet-500" />
              إدارة البانرات الترويجية
            </h1>
            <p className="text-sm text-muted-foreground mt-1">إنشاء وتعديل بانرات المتجر وتنظيم ترتيبها</p>
          </div>
          <Button onClick={openCreate} className="gap-2 shadow-md">
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">إضافة بانر</span>
            <span className="sm:hidden">إضافة</span>
          </Button>
        </div>
      </div>

      {/* Stats bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { icon: Package, count: banners.length, label: 'إجمالي البانرات', bg: 'bg-violet-100 dark:bg-violet-500/15', iconColor: 'text-violet-600 dark:text-violet-400' },
            { icon: Eye, count: banners.filter(b => b.is_active).length, label: 'بانرات مفعّلة', bg: 'bg-emerald-100 dark:bg-emerald-500/15', iconColor: 'text-emerald-600 dark:text-emerald-400' },
            { icon: EyeOff, count: banners.filter(b => !b.is_active).length, label: 'بانرات معطّلة', bg: 'bg-gray-100 dark:bg-gray-500/15', iconColor: 'text-gray-600 dark:text-gray-400' },
            { icon: Tag, count: banners.filter(b => b.badge_text).length, label: 'بانرات بشارات', bg: 'bg-amber-100 dark:bg-amber-500/15', iconColor: 'text-amber-600 dark:text-amber-400' },
          ].map((stat) => (
            <Card key={stat.label} className="border-dashed">
              <CardContent className="p-4 flex items-center gap-3">
                <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', stat.bg)}>
                  <stat.icon className={cn('w-5 h-5', stat.iconColor)} />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stat.count}</p>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Banners grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-8">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <Skeleton className="h-28 w-full rounded-none" />
                <div className="p-4 space-y-3">
                  <Skeleton className="h-5 w-3/4" /><Skeleton className="h-4 w-full" /><Skeleton className="h-3 w-full rounded-full" />
                </div>
              </Card>
            ))}
          </div>
        ) : banners.length === 0 ? (
          <Card className="border-dashed border-2">
            <CardContent className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-20 h-20 rounded-2xl bg-violet-100 dark:bg-violet-500/15 flex items-center justify-center mb-4"><Package className="w-10 h-10 text-violet-400" /></div>
              <h3 className="text-lg font-semibold mb-2">لا توجد بانرات بعد</h3>
              <p className="text-muted-foreground text-sm mb-6 max-w-md">ابدأ بإنشاء بانر ترويجي جديد لعرض العروض والخصومات في متجرك</p>
              <Button onClick={openCreate} className="gap-2"><Plus className="w-4 h-4" />إنشاء أول بانر</Button>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="flex items-center gap-2 mb-4 text-sm text-muted-foreground">
              <GripVertical className="w-4 h-4" /><span>اسحب وأفلت لإعادة الترتيب</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {banners.map((banner, idx) => (
                <BannerCard key={banner.id} banner={banner} idx={idx}
                  onPreview={openPreview} onEdit={openEdit} onDelete={openDelete} onToggle={handleToggleActive}
                  onMoveUp={handleMoveUp} onMoveDown={handleMoveDown}
                  onDragStart={handleDragStart} onDragOver={handleDragOver} onDragEnd={handleDragEnd}
                  dragIdx={dragIdx} total={banners.length}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Form Dialog */}
      <BannerFormDialog
        formOpen={formOpen} setFormOpen={setFormOpen} editingId={editingId} form={form}
        updateForm={updateForm} saving={saving} handleSave={handleSave}
        imagePreview={imagePreview} uploadingImage={uploadingImage} dragOver={dragOver}
        setDragOver={setDragOver} fileInputRef={fileInputRef}
        handleImageUpload={handleImageUpload} removeImage={removeImage} handleDrop={handleDrop}
        setImagePreview={setImagePreview} livePreview={livePreview}
      />

      {/* Delete Confirmation */}
      <Dialog open={deleteOpen} onOpenChange={(open) => { if (!open && !saving) closeDelete(); }}>
        <DialogContent className="max-w-sm" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive"><Trash2 className="w-5 h-5" />تأكيد حذف البانر</DialogTitle>
            <DialogDescription>هل أنت متأكد من حذف هذا البانر؟ لا يمكن التراجع عن هذا الإجراء.</DialogDescription>
          </DialogHeader>
          {deleteId && (() => {
            const banner = banners.find(b => b.id === deleteId);
            return banner ? (
              <div className="rounded-lg border bg-muted/30 p-3">
                <p className="font-medium text-sm">{banner.title}</p>
                {banner.subtitle && <p className="text-xs text-muted-foreground mt-0.5">{banner.subtitle}</p>}
              </div>
            ) : null;
          })()}
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={closeDelete} disabled={saving} className="gap-1"><X className="w-4 h-4" />إلغاء</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={saving} className="gap-1">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}حذف نهائي
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-lg" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Eye className="w-5 h-5 text-primary" />معاينة البانر</DialogTitle>
            <DialogDescription className="sr-only">معاينة شكل البانر كما سيظهر في المتجر</DialogDescription>
          </DialogHeader>
          {previewBanner && (
            <div className="space-y-4 py-2">
              <BannerPreview data={bannerToForm(previewBanner)} />
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="space-y-1"><span className="text-muted-foreground">العنوان</span><p className="font-medium">{previewBanner.title}</p></div>
                <div className="space-y-1">
                  <span className="text-muted-foreground">الحالة</span>
                  <Badge variant={previewBanner.is_active ? 'default' : 'secondary'} className={cn(previewBanner.is_active && 'bg-emerald-500')}>{previewBanner.is_active ? 'مفعّل' : 'معطّل'}</Badge>
                </div>
                {previewBanner.subtitle && <div className="space-y-1 col-span-2"><span className="text-muted-foreground">العنوان الفرعي</span><p className="font-medium">{previewBanner.subtitle}</p></div>}
                <div className="space-y-1">
                  <span className="text-muted-foreground">الأيقونة</span>
                  <div className="flex items-center gap-1.5">{(() => { const Ic = getIcon(previewBanner.icon_name); return <Ic className="w-4 h-4 text-muted-foreground" />; })()}<span>{previewBanner.icon_name}</span></div>
                </div>
                <div className="space-y-1"><span className="text-muted-foreground">الترتيب</span><p className="font-medium">#{previewBanner.sort_order}</p></div>
                {previewBanner.badge_text && (
                  <div className="space-y-1 col-span-2">
                    <span className="text-muted-foreground">الشارة</span>
                    <span className={cn('inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-sm font-bold', previewBanner.badge_color, previewBanner.badge_text_color)}><Tag className="w-3 h-3" />{previewBanner.badge_text}</span>
                  </div>
                )}
                <div className="space-y-1 col-span-2">
                  <span className="text-muted-foreground">التدرج</span>
                  <GradientBar from={previewBanner.gradient_from} via={previewBanner.gradient_via} to={previewBanner.gradient_to} />
                  <p className="text-xs text-muted-foreground font-mono" dir="ltr">{previewBanner.gradient_from} → {previewBanner.gradient_via || '—'} → {previewBanner.gradient_to}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 pt-2">
                <Button variant="outline" className="flex-1 gap-2" onClick={() => { setPreviewOpen(false); openEdit(previewBanner); }}><Edit className="w-4 h-4" />تعديل</Button>
                <Button variant="outline" className="flex-1 gap-2" onClick={() => handleToggleActive(previewBanner)}>
                  {previewBanner.is_active ? <><EyeOff className="w-4 h-4" />تعطيل</> : <><Eye className="w-4 h-4" />تفعيل</>}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
