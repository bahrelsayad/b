import { useMemo } from 'react';
import type { InvoiceTab, Settings } from '@/types/pos';

// ==================== حسابات السلة ====================
// يحسب جميع القيم المالية للفاتورة النشطة

export interface CartCalculations {
  subtotal: number;
  totalCodeDiscount: number;
  amountAfterCodes: number;
  manualDiscount: number;
  discountAmount: number;
  afterManualDiscount: number;
  pointsDiscount: number;
  afterPointsDiscount: number;
  walletDeduction: number;
  finalTotal: number;
  pointsEarned: number;
  cartCount: number;
}

export function useCartCalculations(
  activeTab: InvoiceTab,
  settings: Settings,
  cashGiven: string,
): CartCalculations & { changeAmount: number | null } {
  const subtotal = useMemo(
    () => activeTab.cart.reduce((s, i) => s + i.unit_price * i.quantity, 0),
    [activeTab.cart],
  );

  const { totalCodeDiscount, amountAfterCodes } = useMemo(() => {
    let remaining = subtotal;
    let totalDisc = 0;
    for (const code of activeTab.appliedCodes) {
      if (remaining >= code.min_order) {
        const disc = code.type === 'percent' ? remaining * (code.value / 100) : code.value;
        totalDisc += disc;
        remaining -= disc;
      }
    }
    return { totalCodeDiscount: totalDisc, amountAfterCodes: remaining };
  }, [activeTab.appliedCodes, subtotal]);

  const manualDiscount = useMemo(
    () =>
      activeTab.discountType === 'percent'
        ? amountAfterCodes * (activeTab.discount / 100)
        : activeTab.discount,
    [activeTab.discountType, activeTab.discount, amountAfterCodes],
  );

  const discountAmount = manualDiscount + totalCodeDiscount;
  const afterManualDiscount = amountAfterCodes - manualDiscount;

  const pointsDiscount = useMemo(
    () =>
      !activeTab.isStoreUse && activeTab.pointsToUse > 0
        ? Math.floor(activeTab.pointsToUse / settings.points_redeem_rate)
        : 0,
    [activeTab, settings.points_redeem_rate],
  );

  const afterPointsDiscount = Math.max(0, afterManualDiscount - pointsDiscount);

  const walletDeduction = useMemo(
    () =>
      activeTab.useWallet && activeTab.customer
        ? Math.min(activeTab.customer.wallet_balance, afterPointsDiscount)
        : 0,
    [activeTab, afterPointsDiscount],
  );

  const finalTotal = Math.max(0, afterPointsDiscount - walletDeduction);
  const pointsEarned = activeTab.isStoreUse
    ? 0
    : Math.floor(finalTotal / settings.points_earn_rate);

  const cartCount = useMemo(
    () => activeTab.cart.reduce((s, i) => s + i.quantity, 0),
    [activeTab.cart],
  );

  const changeAmount = useMemo(() => {
    const cash = parseFloat(cashGiven);
    if (isNaN(cash) || cash <= 0) return null;
    return Math.max(0, cash - finalTotal);
  }, [cashGiven, finalTotal]);

  return {
    subtotal,
    totalCodeDiscount,
    amountAfterCodes,
    manualDiscount,
    discountAmount,
    afterManualDiscount,
    pointsDiscount,
    afterPointsDiscount,
    walletDeduction,
    finalTotal,
    pointsEarned,
    cartCount,
    changeAmount,
  };
}
