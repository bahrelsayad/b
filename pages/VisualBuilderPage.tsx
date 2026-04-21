import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, Eye } from 'lucide-react';
import { usePageBlocks } from '@/hooks/admin/usePageBlocks';
import { AVAILABLE_PAGES, type PageKey } from '@/types/page-builder';
import BlockList from '@/components/admin/BlockList';

// ==================== صفحة المحرر المرئي ====================
// تتيح للأدمن تعديل ترتيب وخصائص بلوكات صفحات المتجر

export default function VisualBuilderPage() {
  const [activePage, setActivePage] = useState<PageKey>('store_home');
  const [previewMode, setPreviewMode] = useState(false);
  const {
    blocks, loading, saving,
    fetchBlocks, addBlock, updateBlockTitle, updateBlockProps,
    deleteBlock, toggleBlock, reorderBlocks,
  } = usePageBlocks(activePage);

  useEffect(() => {
    fetchBlocks();
  }, [activePage, fetchBlocks]);

  // معاينة الصفحة في نافذة جديدة
  const handlePreview = () => {
    const storeUrl = `${window.location.origin}${window.location.pathname.split('#')[0]}#/store`;
    window.open(storeUrl, '_blank');
  };

  if (previewMode) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-bold">معاينة: {AVAILABLE_PAGES.find(p => p.key === activePage)?.label}</h1>
          <Button variant="outline" onClick={() => setPreviewMode(false)}>
            العودة للتعديل
          </Button>
        </div>
        <div className="border rounded-xl p-4 bg-white dark:bg-zinc-900 space-y-2">
          {blocks.map(block => (
            block.is_active ? (
              <div key={block.id} className="p-3 border border-dashed border-slate-200 dark:border-zinc-700 rounded-lg">
                <p className="text-sm font-medium">{block.title || block.block_type}</p>
                <pre className="text-[10px] text-slate-400 mt-1 font-mono">
                  {JSON.stringify(block.props, null, 2)}
                </pre>
              </div>
            ) : null
          ))}
          {blocks.filter(b => b.is_active).length === 0 && (
            <p className="text-center py-8 text-slate-400 text-sm">لا توجد بلوكات نشطة</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* عنوان الصفحة */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            🎨 المحرر المرئي
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            رتّب بلوكات صفحات المتجر وعدّل خصائصها
          </p>
        </div>
        <Button variant="outline" onClick={handlePreview}>
          <Eye className="h-4 w-4 ml-2" />
          معاينة المتجر
        </Button>
      </div>

      {/* تبويبات الصفحات */}
      <div className="flex gap-2 flex-wrap">
        {AVAILABLE_PAGES.map(page => (
          <Button
            key={page.key}
            variant={activePage === page.key ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActivePage(page.key as PageKey)}
          >
            {page.label}
          </Button>
        ))}
      </div>

      {/* محتوى البلوكات */}
      <BlockList
        pageKey={activePage}
        blocks={blocks}
        loading={loading}
        saving={saving}
        onAddBlock={addBlock}
        onUpdateTitle={updateBlockTitle}
        onUpdateProps={updateBlockProps}
        onToggle={toggleBlock}
        onDelete={deleteBlock}
        onReorder={reorderBlocks}
      />

      {/* Footer */}
      <div className="text-center text-xs text-slate-400 py-4 border-t border-slate-100 dark:border-zinc-800">
        التغييرات تُحفظ تلقائياً وتظهر فوراً في المتجر
      </div>
    </div>
  );
}
