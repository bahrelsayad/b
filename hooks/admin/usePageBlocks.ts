import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { PageBlock, PageKey, BlockType } from '@/types/page-builder';
import { DEFAULT_BLOCK_PROPS } from '@/types/page-builder';

// ==================== CRUD لجدول page_blocks ====================
// يدير جلب وإنشاء وتعديل وحذف البلوكات مع إعادة الترتيب

export function usePageBlocks(pageKey: PageKey) {
  const [blocks, setBlocks] = useState<PageBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchBlocks = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('page_blocks')
      .select('*')
      .eq('page_key', pageKey)
      .order('sort_order', { ascending: true });

    if (error) {
      console.error('Error fetching blocks:', error);
      toast.error('خطأ في جلب البلوكات');
    } else {
      setBlocks((data as PageBlock[]) ?? []);
    }
    setLoading(false);
  }, [pageKey]);

  const addBlock = useCallback(async (blockType: BlockType) => {
    const maxOrder = blocks.reduce((max, b) => Math.max(max, b.sort_order), -1);
    const newBlock: Partial<PageBlock> = {
      page_key: pageKey,
      block_type: blockType,
      title: null,
      props: DEFAULT_BLOCK_PROPS[blockType] || {},
      sort_order: maxOrder + 1,
      is_active: true,
    };

    setSaving(true);
    const { data, error } = await supabase
      .from('page_blocks')
      .insert(newBlock)
      .select()
      .single();

    if (error) {
      toast.error('خطأ في إضافة البلوك');
    } else {
      setBlocks(prev => [...prev, data as PageBlock]);
      toast.success('تم إضافة البلوك');
    }
    setSaving(false);
  }, [pageKey, blocks]);

  const updateBlock = useCallback(async (id: string, updates: Partial<PageBlock>) => {
    setSaving(true);
    const { error } = await supabase
      .from('page_blocks')
      .update(updates)
      .eq('id', id);

    if (error) {
      console.error('Error updating block:', error);
      toast.error('خطأ في تحديث البلوك');
    } else {
      setBlocks(prev =>
        prev.map(b => (b.id === id ? { ...b, ...updates } : b)),
      );
    }
    setSaving(false);
  }, []);

  // تحديث عنوان البلوك (حقل منفصل عن props)
  const updateBlockTitle = useCallback(async (id: string, title: string | null) => {
    await updateBlock(id, { title });
  }, [updateBlock]);

  const updateBlockProps = useCallback(async (id: string, newProps: Record<string, any>) => {
    const block = blocks.find(b => b.id === id);
    if (!block) return;
    await updateBlock(id, { props: { ...block.props, ...newProps } });
  }, [blocks, updateBlock]);

  const deleteBlock = useCallback(async (id: string) => {
    setSaving(true);
    const { error } = await supabase
      .from('page_blocks')
      .delete()
      .eq('id', id);

    if (error) {
      toast.error('خطأ في حذف البلوك');
    } else {
      setBlocks(prev => prev.filter(b => b.id !== id));
      toast.success('تم حذف البلوك');
    }
    setSaving(false);
  }, []);

  const toggleBlock = useCallback(async (id: string, is_active: boolean) => {
    await updateBlock(id, { is_active: !is_active });
  }, [updateBlock]);

  const reorderBlocks = useCallback(async (reordered: PageBlock[]) => {
    setSaving(true);
    const updates = reordered.map((b, i) => ({
      id: b.id,
      sort_order: i,
    }));

    // تحديث الترتيب بالتوازي مع التقاط الأخطاء
    const results = await Promise.allSettled(
      updates.map(u =>
        supabase.from('page_blocks').update({ sort_order: u.sort_order }).eq('id', u.id),
      ),
    );

    const failed = results.filter(r => r.status === 'rejected');
    if (failed.length > 0) {
      console.error(`${failed.length} reorder updates failed`);
      toast.error('خطأ في حفظ الترتيب — حاول مرة أخرى');
    } else {
      setBlocks(reordered);
    }
    setSaving(false);
  }, []);

  return {
    blocks, loading, saving,
    fetchBlocks, addBlock, updateBlock, updateBlockTitle, updateBlockProps,
    deleteBlock, toggleBlock, reorderBlocks,
  };
}
