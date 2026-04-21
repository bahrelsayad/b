'use client';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Loader2, Eye, Check, Shield, RefreshCw, LayoutGrid } from 'lucide-react';
import { useSections } from '@/components/sections/useSections';
import { SectionRow } from '@/components/sections/SectionRow';
import { AnnouncementEditor } from '@/components/sections/AnnouncementEditor';
import { VisibilitySummary } from '@/components/sections/VisibilitySummary';

/* ══════════════════════════════════════════════════════════ MAIN PAGE ══════════════════════════════════════════════════════════ */
export default function StoreSectionsPage() {
  const {
    sections,
    loading,
    saving,
    announcement,
    setAnnouncement,
    savingAnnouncement,
    editingId,
    editTitle,
    setEditTitle,
    fetchSections,
    handleToggleVisible,
    handleStartEdit,
    handleCancelEdit,
    handleSaveTitle,
    handleMoveUp,
    handleMoveDown,
    handleSaveAnnouncement,
    handleResetAnnouncement,
    visibleCount,
    hasChanges,
  } = useSections();

  /* ── Loading State ── */
  if (loading) {
    return (
      <div className="min-h-[60dvh] flex items-center justify-center p-6" dir="rtl">
        <div className="text-center space-y-4">
          <div className="relative inline-flex">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
              <LayoutGrid className="h-8 w-8 text-white animate-pulse" />
            </div>
            <div className="absolute -bottom-1 -left-1 w-6 h-6 rounded-full bg-white shadow-md flex items-center justify-center">
              <Loader2 className="h-4 w-4 text-indigo-600 animate-spin" />
            </div>
          </div>
          <div>
            <p className="text-sm font-bold text-slate-700">جاري تحميل الإعدادات...</p>
            <p className="text-xs text-slate-400 mt-1">يرجى الانتظار قليلاً</p>
          </div>
        </div>
      </div>
    );
  }

  /* ════════════════════════ RENDER ════════════════════ */
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50" dir="rtl">
      {/* Page Header */}
      <div className="relative overflow-hidden bg-gradient-to-l from-indigo-600 via-blue-600 to-cyan-600">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-white/5 animate-pulse" />
          <div className="absolute top-10 -left-10 w-48 h-48 rounded-full bg-white/5" />
          <div className="absolute bottom-0 right-1/4 w-32 h-32 rounded-full bg-white/5" />
        </div>
        <div className="relative max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center ring-1 ring-white/20 shadow-lg">
              <LayoutGrid className="h-6 w-6 sm:h-7 sm:w-7 text-white" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-white leading-tight">
                إعدادات المتجر
              </h1>
              <p className="text-xs sm:text-sm text-white/70 font-medium mt-0.5">
                التحكم في أقسام المتجر وشريط الإعلانات
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 mt-4">
            <Badge className="bg-white/20 text-white border-white/10 backdrop-blur-sm text-xs font-bold px-3 py-1">
              <Eye className="h-3 w-3 ml-1" />
              {visibleCount} من {sections.length} أقسام ظاهرة
            </Badge>
            <Badge className="bg-emerald-500/20 text-emerald-100 border-emerald-400/20 backdrop-blur-sm text-xs font-bold px-3 py-1">
              <Check className="h-3 w-3 ml-1" />
              متصل
            </Badge>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* ── Announcement Bar Section ── */}
        <AnnouncementEditor
          announcement={announcement}
          setAnnouncement={setAnnouncement}
          hasChanges={hasChanges}
          savingAnnouncement={savingAnnouncement}
          handleSaveAnnouncement={handleSaveAnnouncement}
          handleResetAnnouncement={handleResetAnnouncement}
        />

        {/* ── Store Sections Section ── */}
        <Card className="border-slate-200 shadow-sm overflow-hidden">
          <CardHeader className="pb-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center flex-shrink-0 shadow-sm shadow-indigo-500/20">
                <LayoutGrid className="h-5 w-5 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <CardTitle className="text-base font-bold text-slate-800">
                  أقسام المتجر
                </CardTitle>
                <CardDescription className="text-xs text-slate-500 mt-1 leading-relaxed">
                  تحكم في ظهور وترتيب أقسام صفحة المتجر. اضغط على أيقونة المتجر لتعديل العنوان.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-3">
              {sections.map((section, index) => (
                <SectionRow
                  key={section.id}
                  section={section}
                  index={index}
                  total={sections.length}
                  isSavingId={saving}
                  isEditing={editingId === section.id}
                  editTitle={editTitle}
                  onToggleVisible={handleToggleVisible}
                  onMoveUp={handleMoveUp}
                  onMoveDown={handleMoveDown}
                  onStartEdit={handleStartEdit}
                  onCancelEdit={handleCancelEdit}
                  onSaveTitle={handleSaveTitle}
                  onEditTitleChange={setEditTitle}
                />
              ))}

              {/* Info Footer */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Shield className="h-3.5 w-3.5" />
                  <span>التغييرات تُحفظ فوراً</span>
                </div>
                <button
                  onClick={fetchSections}
                  className="flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-700 transition-colors active:scale-95"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  تحديث
                </button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── Visibility Summary ── */}
        <VisibilitySummary sections={sections} visibleCount={visibleCount} />
      </div>
    </div>
  );
}
