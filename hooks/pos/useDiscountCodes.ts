import { useState, useCallback, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { InvoiceTab, DiscountCode } from '@/types/pos';

// ==================== أكواد الخصم ====================
// يدير تطبيق وإزالة أكواد الخصم على الفاتورة

interface UseDiscountCodesParams {
  activeTab: InvoiceTab;
  updateActiveTab: (updater: (tab: InvoiceTab) => InvoiceTab) => void;
  soundEffects: { playError: () => void; playSuccess: () => void };
}

export function useDiscountCodes({
  activeTab,
  updateActiveTab,
  soundEffects,
}: UseDiscountCodesParams) {
  const [discountCode, setDiscountCode] = useState('');
  const [applyingCode, setApplyingCode] = useState(false);

  const discountCodePreview = useMemo(() => {
    if (!discountCode.trim()) return null;
    const codeUpper = discountCode.toUpperCase().trim();
    if (activeTab.appliedCodes.find(c => c.code === codeUpper)) {
      return { text: 'مضاف ✅', valid: true };
    }
    return null;
  }, [discountCode, activeTab.appliedCodes]);

  const applyCode = useCallback(async () => {
    if (!discountCode.trim()) return;
    const codeUpper = discountCode.toUpperCase().trim();

    if (activeTab.appliedCodes.find(c => c.code === codeUpper)) {
      toast.error('الكود مضاف بالفعل');
      soundEffects.playError();
      return;
    }

    setApplyingCode(true);
    try {
      const { data, error } = await supabase
        .from('discount_codes')
        .select('*')
        .eq('code', codeUpper)
        .eq('is_active', true)
        .single();

      if (error || !data) {
        toast.error('كود غير صالح');
        soundEffects.playError();
        return;
      }

      const code = data as DiscountCode;

      if (code.expires_at && new Date(code.expires_at) < new Date()) {
        toast.error('كود منتهي');
        soundEffects.playError();
        return;
      }

      if (code.max_uses !== null && code.used_count >= code.max_uses) {
        toast.error('كود مستنفد');
        soundEffects.playError();
        return;
      }

      const currentSubtotal = activeTab.cart.reduce(
        (s, i) => s + i.unit_price * i.quantity,
        0,
      );

      if (currentSubtotal < code.min_order) {
        toast.error(`الحد الأدنى ${code.min_order} ج.م`);
        soundEffects.playError();
        return;
      }

      updateActiveTab(tab => ({
        ...tab,
        appliedCodes: [...tab.appliedCodes, code],
      }));
      setDiscountCode('');
      toast.success(`تم تطبيق: ${code.code}`);
      soundEffects.playSuccess();
    } finally {
      setApplyingCode(false);
    }
  }, [discountCode, activeTab, updateActiveTab, soundEffects]);

  const removeCode = useCallback(
    (id: string) => {
      updateActiveTab(tab => ({
        ...tab,
        appliedCodes: tab.appliedCodes.filter(c => c.id !== id),
      }));
    },
    [updateActiveTab],
  );

  return {
    discountCode,
    setDiscountCode,
    applyingCode,
    discountCodePreview,
    applyCode,
    removeCode,
  };
}
