export type ReportPeriod = 'today' | 'month' | 'year' | 'custom';

export interface TopProduct {
  name: string;
  netQuantity: number;
  sold: number;
  returned: number;
  buyPrice: number;
  sellPrice: number;
}

export interface PaymentMethodBreakdown {
  name: string;
  value: number;
}

export interface StoreUsageDetail {
  name: string;
  quantity: number;
  buyPrice: number;
  total: number;
}

export interface CategoryBreakdown {
  name: string;
  quantity: number;
  revenue: number;
  profit: number;
}

export interface ReportsStats {
  totalSales: number;
  invoiceCount: number;
  pointsUsed: number;
  topProducts: TopProduct[];
  paymentBreakdown: PaymentMethodBreakdown[];
  storeUsageTotalValue: number;
  storeUsageTotalQuantity: number;
  storeUsageDetails: StoreUsageDetail[];
  totalReturnsValue: number;
  totalReturnsQuantity: number;
  totalManualDiscount: number;
  totalPointsDiscount: number;
  totalExpenses: number;
  grossProfit: number;
  netProfit: number;
  costOfGoodsSold: number;
  cashInDrawer: number;
  // --- المحفظة ---
  totalWalletDeduction: number;
  totalWalletDeposits: number;
  totalWalletWithdrawals: number;
  totalCashRefunds: number;
  totalCashFromInvoices: number;
  // --- التصنيفات ---
  categoryBreakdown: CategoryBreakdown[];
}

export const DEFAULT_REPORTS_STATS: ReportsStats = {
  totalSales: 0,
  invoiceCount: 0,
  pointsUsed: 0,
  topProducts: [],
  paymentBreakdown: [],
  storeUsageTotalValue: 0,
  storeUsageTotalQuantity: 0,
  storeUsageDetails: [],
  totalReturnsValue: 0,
  totalReturnsQuantity: 0,
  totalManualDiscount: 0,
  totalPointsDiscount: 0,
  totalExpenses: 0,
  grossProfit: 0,
  netProfit: 0,
  costOfGoodsSold: 0,
  cashInDrawer: 0,
  totalWalletDeduction: 0,
  totalWalletDeposits: 0,
  totalWalletWithdrawals: 0,
  totalCashRefunds: 0,
  totalCashFromInvoices: 0,
  categoryBreakdown: [],
};
