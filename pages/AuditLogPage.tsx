import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Search, RefreshCw } from 'lucide-react';
import { useAuditLog } from '@/hooks/admin/useAuditLog';
import AuditLogViewer from '@/components/admin/AuditLogViewer';

// ==================== صفحة سجل التدقيق ====================
// تعرض كل العمليات المسجلة مع بحث وفلترة

export default function AuditLogPage() {
  const {
    entries, loading, total, page, setPage, pageSize,
    actionFilter, setActionFilter,
    tableFilter, setTableFilter,
    dateFrom, setDateFrom, dateTo, setDateTo,
  } = useAuditLog();

  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            📋 سجل التدقيق
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            عرض كل العمليات المسجلة في النظام ({total} سجل)
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => { setDateFrom(''); setDateTo(''); setActionFilter(''); setTableFilter(''); }}>
          <RefreshCw className="h-4 w-4 ml-2" />
          إعادة تعيين
        </Button>
      </div>

      {/* شريط البحث والفلترة */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <Label className="text-xs">بحث في الإجراء</Label>
          <Input
            placeholder="مثال: update_products"
            value={actionFilter}
            onChange={e => setActionFilter(e.target.value)}
            className="h-9 text-[13px]"
          />
        </div>
        <div>
          <Label className="text-xs">الجدول</Label>
          <Input
            placeholder="مثال: products"
            value={tableFilter}
            onChange={e => setTableFilter(e.target.value)}
            className="h-9 text-[13px]"
          />
        </div>
        <div>
          <Label className="text-xs">من تاريخ</Label>
          <Input
            type="date"
            value={dateFrom}
            onChange={e => setDateFrom(e.target.value)}
            className="h-9 text-[13px]"
          />
        </div>
        <div>
          <Label className="text-xs">إلى تاريخ</Label>
          <Input
            type="date"
            value={dateTo}
            onChange={e => setDateTo(e.target.value)}
            className="h-9 text-[13px]"
          />
        </div>
      </div>

      {/* محتوى السجل */}
      <AuditLogViewer
        entries={entries}
        loading={loading}
        total={total}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
      />
    </div>
  );
}
