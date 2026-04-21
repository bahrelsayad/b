'use client';

import { useState } from 'react';
import { Loader2, TrendingUp, Receipt, Wallet, Store, DollarSign, BarChart3, RotateCcw, Banknote, AlertCircle, PiggyBank, CreditCard, Landmark } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ReportPeriod } from '@/types/reports';
import { useReportData, formatCurrency, formatNumber } from '@/hooks/useReportData';

import { KPICard } from '@/components/reports/KPICard';
import { PeriodSelector } from '@/components/reports/PeriodSelector';
import { ProfitSummaryCard } from '@/components/reports/ProfitSummaryCard';
import { CashDrawerDetailCard } from '@/components/reports/CashDrawerDetailCard';
import { TopProductsTable } from '@/components/reports/TopProductsTable';
import { StoreUsageTable } from '@/components/reports/StoreUsageTable';
import { CategoryBreakdownTable } from '@/components/reports/CategoryBreakdownTable';
import { PaymentMethodsBreakdown } from '@/components/reports/PaymentMethodsBreakdown';
import { DiscountDetailsCard } from '@/components/reports/DiscountDetailsCard';

export default function ReportsPage() {
  const [period, setPeriod] = useState<ReportPeriod>('today');
  const [dateFrom, setDateFrom] = useState(new Date().toISOString().split('T')[0]);
  const [dateTo, setDateTo] = useState(new Date().toISOString().split('T')[0]);

  const { stats, loading, error } = useReportData({ period, dateFrom, dateTo });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary ml-2" />
        <span className="text-muted-foreground">جاري تحميل التقارير...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-red-100 text-red-600 mb-4">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-bold mb-2">تعذر تحميل التقارير</h2>
        <p className="text-sm text-muted-foreground mb-4 bg-red-50 dark:bg-red-950/30 p-3 rounded border border-red-200 dark:border-red-800 max-w-xl mx-auto">{error}</p>
        <Button variant="outline" onClick={() => window.location.reload()}>
          إعادة المحاولة
        </Button>
        <p className="mt-4 text-xs text-muted-foreground">
          إذا استمرت المشكلة، تأكد من صلاحيات RLS في Supabase على جدول invoices و wallet_transactions.
        </p>
      </div>
    );
  }

  const hasData = stats.invoiceCount > 0;

  return (
    <div className="space-y-6" dir="rtl">
      <PeriodSelector
        period={period}
        onPeriodChange={setPeriod}
        dateFrom={dateFrom}
        onDateFromChange={setDateFrom}
        dateTo={dateTo}
        onDateToChange={setDateTo}
      />

      {!hasData && (
        <Card className="shadow-sm">
          <CardContent className="py-12 text-center">
            <BarChart3 className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground font-medium">لا توجد بيانات في الفترة المحددة</p>
            <p className="text-xs text-muted-foreground/70 mt-1">جرب تغيير الفترة أو اختيار فترة أخرى</p>
          </CardContent>
        </Card>
      )}

      {/* الصف الأول: المبيعات الأساسية */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KPICard
          icon={DollarSign}
          iconColor="text-primary"
          bgColor="from-primary/5"
          label="صافي المبيعات"
          value={`${formatCurrency(stats.totalSales)} ج.م`}
          tooltip="يشمل مبيعات المحفظة (قيمة البضاعة الفعلية المباعة)"
        />
        <KPICard
          icon={Receipt}
          iconColor="text-blue-500"
          bgColor="from-blue-500/5"
          label="عدد الفواتير"
          value={formatNumber(stats.invoiceCount)}
        />
        <KPICard
          icon={TrendingUp}
          iconColor="text-green-600"
          bgColor="from-green-500/5"
          label="إجمالي الربح"
          value={`${formatCurrency(stats.grossProfit)} ج.م`}
        />
        <KPICard
          icon={Wallet}
          iconColor="text-emerald-500"
          bgColor="from-emerald-500/5"
          label="صافي الربح"
          value={`${formatCurrency(stats.netProfit)} ج.م`}
          valueColor={stats.netProfit >= 0 ? 'text-green-600' : 'text-destructive'}
        />
      </div>

      {/* الصف الثاني: المرتجعات والمصروفات والمحفظة */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KPICard
          icon={RotateCcw}
          iconColor="text-rose-500"
          bgColor="from-rose-500/5"
          label="المرتجعات"
          value={`${formatCurrency(stats.totalReturnsValue)} ج.م`}
          sub={`${formatNumber(stats.totalReturnsQuantity)} وحدة`}
        />
        <KPICard
          icon={Store}
          iconColor="text-orange-500"
          bgColor="from-orange-500/5"
          label="استخدام المحل"
          value={`${formatCurrency(stats.storeUsageTotalValue)} ج.م`}
          sub={`${formatNumber(stats.storeUsageTotalQuantity)} وحدة`}
        />
        <KPICard
          icon={DollarSign}
          iconColor="text-red-500"
          bgColor="from-red-500/5"
          label="المصروفات"
          value={`${formatCurrency(stats.totalExpenses)} ج.م`}
        />
        <KPICard
          icon={Banknote}
          iconColor="text-amber-600"
          bgColor="from-amber-500/5"
          label="المبلغ الفعلي في الدرج"
          value={`${formatCurrency(stats.cashInDrawer)} ج.م`}
          valueColor={stats.cashInDrawer >= 0 ? 'text-amber-700' : 'text-destructive'}
          tooltip="نقدي من فواتير + إيداعات محافظ - مصروفات - مرتجعات نقدية - سحوبات محافظ"
        />
      </div>

      {/* الصف الثالث: تفاصيل المحفظة */}
      {(stats.totalWalletDeduction > 0 || stats.totalWalletDeposits > 0 || stats.totalWalletWithdrawals > 0) && (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          <KPICard
            icon={PiggyBank}
            iconColor="text-violet-500"
            bgColor="from-violet-500/5"
            label="إيداعات المحفظة"
            value={`${formatCurrency(stats.totalWalletDeposits)} ج.م`}
            sub="فلوس دخلت الدرج (إيداع عملاء)"
            valueColor="text-violet-600"
          />
          <KPICard
            icon={CreditCard}
            iconColor="text-cyan-500"
            bgColor="from-cyan-500/5"
            label="مبيعات بالمحفظة"
            value={`${formatCurrency(stats.totalWalletDeduction)} ج.م`}
            sub="مبيعات حُسبت من رصيد المحفظة"
            valueColor="text-cyan-600"
          />
          <KPICard
            icon={Landmark}
            iconColor="text-indigo-500"
            bgColor="from-indigo-500/5"
            label="سحوبات المحفظة"
            value={`${formatCurrency(stats.totalWalletWithdrawals)} ج.م`}
            sub="فلوس خرجت من الدرج (سحب عملاء)"
            valueColor={stats.totalWalletWithdrawals > 0 ? 'text-indigo-600' : undefined}
          />
        </div>
      )}

      <ProfitSummaryCard stats={stats} />
      <CashDrawerDetailCard stats={stats} />

      {/* المنتجات واستخدام المحل */}
      <div className="grid lg:grid-cols-2 gap-6">
        <TopProductsTable products={stats.topProducts} />
        <StoreUsageTable
          details={stats.storeUsageDetails}
          totalQuantity={stats.storeUsageTotalQuantity}
          totalValue={stats.storeUsageTotalValue}
        />
      </div>

      <CategoryBreakdownTable categories={stats.categoryBreakdown} />
      <PaymentMethodsBreakdown stats={stats} />
      <DiscountDetailsCard
        totalManualDiscount={stats.totalManualDiscount}
        totalPointsDiscount={stats.totalPointsDiscount}
      />
    </div>
  );
}
