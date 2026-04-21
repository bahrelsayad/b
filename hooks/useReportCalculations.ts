import type { ReportsStats } from '@/types/reports';

// ─── Helpers ────────────────────────────────────────────────
export function formatCurrency(value: number): string {
  return value.toLocaleString('en-EG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatNumber(value: number): string {
  return value.toLocaleString('en-EG');
}

// ==================== دالات حسابية بحتة للتقارير ====================
// لا تحتوي أي state أو side effects — فقط مدخلات ومخرجات

interface InvoiceRow {
  id: string;
  final_total: number;
  points_used: number;
  payment_method: string;
  discount_amount: number;
  points_discount: number;
  subtotal: number;
  wallet_deduction?: number;
}

interface StoreUsageRow {
  quantity: number;
  product_id: string;
  products?: { name?: string; buy_price?: number };
}

interface ReturnRow {
  quantity: number;
  product_id: string;
  refund_amount: number;
  invoice_id: string;
  invoices?: { payment_method?: string; subtotal?: number; discount_amount?: number; points_discount?: number; final_total?: number; wallet_deduction?: number };
  products?: { name?: string; buy_price?: number };
}

interface SoldItemRow {
  quantity: number;
  unit_price: number;
  product_id: string;
  products?: { name?: string; buy_price?: number; category?: string };
}

interface WalletTxn {
  amount: number;
  type: string;
}

// ── استخراج خصم المحفظة ──
export function getWalletDeduction(
  i: { wallet_deduction?: number; subtotal: number; discount_amount: number; points_discount: number; final_total: number },
): number {
  if (i.wallet_deduction != null && Number(i.wallet_deduction) > 0) {
    return Number(i.wallet_deduction);
  }
  return Math.max(
    0,
    Number(i.subtotal) - Number(i.discount_amount) - Number(i.points_discount || 0) - Number(i.final_total),
  );
}

// ── حساب المبيعات الإجمالية ──
export function computeSalesTotals(inv: InvoiceRow[]) {
  const totalSalesFromFinalTotal = inv.reduce((s, i) => s + Number(i.final_total), 0);
  const totalWalletDeduction = inv.reduce((s, i) => s + getWalletDeduction(i), 0);
  const totalSalesBeforeReturns = totalSalesFromFinalTotal + totalWalletDeduction;
  const pointsUsed = inv.reduce((s, i) => s + (i.points_used ?? 0), 0);
  const totalManualDiscount = inv.reduce((s, i) => s + Number(i.discount_amount), 0);
  const totalPointsDiscount = inv.reduce((s, i) => s + Number(i.points_discount ?? 0), 0);

  return { totalSalesFromFinalTotal, totalWalletDeduction, totalSalesBeforeReturns, pointsUsed, totalManualDiscount, totalPointsDiscount };
}

// ── معالجة المرتجعات ──
export function computeReturns(returns: ReturnRow[], invoiceMap: Record<string, InvoiceRow>) {
  let totalReturnsValue = 0;
  let totalReturnsQuantity = 0;
  let cashRefunds = 0;
  const methodReturns: Record<string, number> = {};
  const returnsByProduct: Record<string, { quantity: number; name: string; buyPrice: number }> = {};

  for (const ret of returns) {
    const refundAmt = Number(ret.refund_amount);
    const qty = Number(ret.quantity);
    totalReturnsValue += refundAmt;
    totalReturnsQuantity += qty;

    const prodId = ret.product_id;
    const retBuyPrice = Number((ret.products as any)?.buy_price || 0);
    const retProdName = (ret.products as any)?.name || '?';
    if (!returnsByProduct[prodId])
      returnsByProduct[prodId] = { quantity: 0, name: retProdName, buyPrice: retBuyPrice };
    returnsByProduct[prodId].quantity += qty;

    const origInvoice = invoiceMap[ret.invoice_id];
    let wd = 0, ft = 0, paymentMethod = '';

    if (origInvoice) {
      wd = getWalletDeduction(origInvoice);
      ft = Number(origInvoice.final_total);
      paymentMethod = origInvoice.payment_method;
    } else {
      const joinedInv = ret.invoices as any;
      if (joinedInv) {
        ft = Number(joinedInv.final_total || 0);
        paymentMethod = joinedInv.payment_method || '';
        wd = joinedInv.wallet_deduction != null && Number(joinedInv.wallet_deduction) > 0
          ? Number(joinedInv.wallet_deduction)
          : Math.max(0, Number(joinedInv.subtotal || 0) - Number(joinedInv.discount_amount || 0) - Number(joinedInv.points_discount || 0) - ft);
      }
    }

    const saleTotal = wd + ft;
    if (saleTotal > 0 && wd > 0) {
      const methodPortion = refundAmt * (ft / saleTotal);
      if (paymentMethod) methodReturns[paymentMethod] = (methodReturns[paymentMethod] ?? 0) + methodPortion;
      if (paymentMethod === 'cash') cashRefunds += methodPortion;
    } else {
      if (paymentMethod) methodReturns[paymentMethod] = (methodReturns[paymentMethod] ?? 0) + refundAmt;
      if (paymentMethod === 'cash') cashRefunds += refundAmt;
    }
  }

  return { totalReturnsValue, totalReturnsQuantity, cashRefunds, methodReturns, returnsByProduct };
}

// ── COGS وتجميع المنتجات ──
export function computeCOGS(
  soldItems: SoldItemRow[],
  returnsByProduct: Record<string, { quantity: number; buyPrice: number }>,
) {
  const soldQuantities: Record<string, { name: string; quantity: number; buyPrice: number; sellPrice: number; revenue: number }> = {};
  let costOfGoodsSold = 0;

  for (const item of soldItems) {
    const prodId = item.product_id;
    const name = (item.products as any)?.name || '?';
    const buyPrice = Number((item.products as any)?.buy_price || 0);
    const qty = Number(item.quantity);
    costOfGoodsSold += buyPrice * qty;
    if (!soldQuantities[prodId])
      soldQuantities[prodId] = { name, quantity: 0, buyPrice, sellPrice: Number(item.unit_price), revenue: 0 };
    soldQuantities[prodId].quantity += qty;
    soldQuantities[prodId].revenue += Number(item.unit_price) * qty;
  }

  for (const [prodId, ret] of Object.entries(returnsByProduct)) {
    const buyPrice = soldQuantities[prodId]?.buyPrice || ret.buyPrice || 0;
    costOfGoodsSold -= buyPrice * ret.quantity;
  }

  // صافي المنتجات
  const allProductIds = new Set([...Object.keys(soldQuantities), ...Object.keys(returnsByProduct)]);
  const netProducts = [];
  for (const prodId of allProductIds) {
    const sold = soldQuantities[prodId]?.quantity || 0;
    const returned = returnsByProduct[prodId]?.quantity || 0;
    netProducts.push({
      name: soldQuantities[prodId]?.name || returnsByProduct[prodId]?.name || '?',
      netQuantity: sold - returned,
      sold,
      returned,
      buyPrice: soldQuantities[prodId]?.buyPrice || returnsByProduct[prodId]?.buyPrice || 0,
      sellPrice: soldQuantities[prodId]?.sellPrice || 0,
    });
  }
  netProducts.sort((a, b) => b.netQuantity - a.netQuantity);

  return { costOfGoodsSold, netProducts: netProducts.slice(0, 20) };
}

// ── تصنيفات ──
export function computeCategoryBreakdown(soldItems: SoldItemRow[]) {
  const categoryData: Record<string, { name: string; quantity: number; revenue: number; cost: number }> = {};
  for (const item of soldItems) {
    const category = (item.products as any)?.category || 'أخرى';
    const qty = Number(item.quantity);
    const revenue = Number(item.unit_price) * qty;
    const cost = Number((item.products as any)?.buy_price || 0) * qty;
    if (!categoryData[category]) categoryData[category] = { name: category, quantity: 0, revenue: 0, cost: 0 };
    categoryData[category].quantity += qty;
    categoryData[category].revenue += revenue;
    categoryData[category].cost += cost;
  }
  return Object.values(categoryData)
    .map(c => ({ name: c.name, quantity: c.quantity, revenue: c.revenue, profit: c.revenue - c.cost }))
    .sort((a, b) => b.revenue - a.revenue);
}

// ── استخدام المحل ──
export function computeStoreUsage(storeUsage: StoreUsageRow[]) {
  let storeUsageTotalValue = 0;
  let storeUsageTotalQuantity = 0;
  const storeUsageDetails = [];
  for (const usage of storeUsage) {
    const buyPrice = Number((usage.products as any)?.buy_price || 0);
    const qty = Number(usage.quantity);
    const total = buyPrice * qty;
    storeUsageTotalValue += total;
    storeUsageTotalQuantity += qty;
    storeUsageDetails.push({ name: (usage.products as any)?.name || '?', quantity: qty, buyPrice, total });
  }
  return { storeUsageTotalValue, storeUsageTotalQuantity, storeUsageDetails };
}

// ── طرق الدفع ──
export function computePaymentBreakdown(
  inv: InvoiceRow[],
  methodReturns: Record<string, number>,
) {
  const payments: Record<string, number> = {};
  inv.forEach(i => {
    const ft = Number(i.final_total);
    if (ft > 0) payments[i.payment_method] = (payments[i.payment_method] ?? 0) + ft;
  });

  const labels: Record<string, string> = {
    cash: 'نقدي', vodafone: 'فودافون كاش', transfer: 'تحويل بنكي',
    mixed: 'مختلط', card: 'بطاقة',
  };

  return Object.entries(payments)
    .map(([k, v]) => ({
      name: labels[k] ?? k,
      value: Math.max(0, v - (methodReturns[k] ?? 0)),
    }))
    .filter(p => p.value > 0);
}

// ── المحفظة ──
export function computeWallet(walletTxns: WalletTxn[], totalWalletDeduction: number) {
  let totalWalletTxDeposits = 0;
  let totalWalletTxWithdrawals = 0;
  for (const txn of walletTxns) {
    const amt = Math.abs(Number(txn.amount) || 0);
    const t = (txn.type || '').toLowerCase();
    if (t === 'deposit') totalWalletTxDeposits += amt;
    else if (t === 'withdraw') totalWalletTxWithdrawals += amt;
  }
  return {
    totalWalletDeposits: totalWalletTxDeposits,
    totalWalletWithdrawals: Math.max(0, totalWalletTxWithdrawals - totalWalletDeduction),
  };
}

// ── تجميع كل الحسابات ──
export function buildReportStats(params: {
  invoices: InvoiceRow[];
  returns: ReturnRow[];
  storeUsage: StoreUsageRow[];
  expenses: { amount: number }[];
  walletTxns: WalletTxn[];
  soldItems: SoldItemRow[];
}): ReportsStats {
  const { invoices, returns, storeUsage, expenses, walletTxns, soldItems } = params;

  const invoiceMap: Record<string, InvoiceRow> = {};
  invoices.forEach(i => { invoiceMap[i.id] = i; });

  const sales = computeSalesTotals(invoices);
  const ret = computeReturns(returns, invoiceMap);
  const totalSales = sales.totalSalesBeforeReturns - ret.totalReturnsValue;
  const { costOfGoodsSold, netProducts } = computeCOGS(soldItems, ret.returnsByProduct);
  const categoryBreakdown = computeCategoryBreakdown(soldItems);
  const { storeUsageTotalValue, storeUsageTotalQuantity, storeUsageDetails } = computeStoreUsage(storeUsage);
  const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount), 0);
  const paymentBreakdown = computePaymentBreakdown(invoices, ret.methodReturns);
  const wallet = computeWallet(walletTxns, sales.totalWalletDeduction);

  const cashPayments = invoices.reduce((s, i) => s + (i.payment_method === 'cash' ? Number(i.final_total) : 0), 0);
  const cashInDrawer = cashPayments + wallet.totalWalletDeposits - totalExpenses - ret.cashRefunds - wallet.totalWalletWithdrawals;

  const grossProfit = totalSales - costOfGoodsSold;
  const netProfit = grossProfit - totalExpenses - storeUsageTotalValue;

  return {
    totalSales, invoiceCount: invoices.length, pointsUsed: sales.pointsUsed,
    topProducts: netProducts, paymentBreakdown,
    storeUsageTotalValue, storeUsageTotalQuantity, storeUsageDetails,
    totalReturnsValue: ret.totalReturnsValue, totalReturnsQuantity: ret.totalReturnsQuantity,
    totalManualDiscount: sales.totalManualDiscount, totalPointsDiscount: sales.totalPointsDiscount,
    totalExpenses, grossProfit, netProfit, costOfGoodsSold, cashInDrawer,
    totalWalletDeduction: sales.totalWalletDeduction,
    totalWalletDeposits: wallet.totalWalletDeposits,
    totalWalletWithdrawals: wallet.totalWalletWithdrawals,
    totalCashRefunds: ret.cashRefunds,
    totalCashFromInvoices: cashPayments,
    categoryBreakdown,
  };
}
