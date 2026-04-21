import { lazy, Suspense } from 'react';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HashRouter, Route, Routes, Navigate, useLocation } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import AppLayout from "@/components/AppLayout";
import StoreThemeProvider from "@/providers/StoreThemeProvider";
import StoreLayout from "@/layouts/StoreLayout";
import RouteErrorBoundary from "@/components/RouteErrorBoundary";
import NotFound from "@/pages/NotFound";
import OfflineIndicator from "@/components/OfflineIndicator";
import { OLD_TO_NEW_REDIRECTS } from "@/config/routes";

/* ── Lazy-loaded pages (code splitting) ── */
const LoginPage = lazy(() => import("@/pages/LoginPage").then(m => ({ default: m.default })));
const DashboardPage = lazy(() => import("@/pages/DashboardPage").then(m => ({ default: m.default })));
const ProductsPage = lazy(() => import("@/pages/ProductsPage").then(m => ({ default: m.default })));
const POSPage = lazy(() => import("@/pages/POSPage").then(m => ({ default: m.default })));
const CustomersPage = lazy(() => import("@/pages/CustomersPage").then(m => ({ default: m.default })));
const CustomerDetailPage = lazy(() => import("@/pages/CustomerDetailPage").then(m => ({ default: m.default })));
const SuppliersPage = lazy(() => import("@/pages/SuppliersPage").then(m => ({ default: m.default })));
const InventoryPage = lazy(() => import("@/pages/InventoryPage").then(m => ({ default: m.default })));
const ReportsPage = lazy(() => import("@/pages/ReportsPage").then(m => ({ default: m.default })));
const SettingsPage = lazy(() => import("@/pages/SettingsPage").then(m => ({ default: m.default })));
const DiscountCodesPage = lazy(() => import("@/pages/DiscountCodesPage").then(m => ({ default: m.default })));
const InvoicesPage = lazy(() => import("@/pages/InvoicesPage").then(m => ({ default: m.default })));
const ReservationsPage = lazy(() => import("@/pages/ReservationsPage").then(m => ({ default: m.default })));
const SaleReturnsPage = lazy(() => import("@/pages/SaleReturnsPage").then(m => ({ default: m.default })));
const ExpensesPage = lazy(() => import("@/pages/ExpensesPage").then(m => ({ default: m.default })));
const NotificationsPage = lazy(() => import("@/pages/NotificationsPage").then(m => ({ default: m.default })));
const StoreBannersPage = lazy(() => import("@/pages/StoreBannersPage").then(m => ({ default: m.default })));
const StoreSectionsPage = lazy(() => import("@/pages/StoreSectionsPage").then(m => ({ default: m.default })));
const VisualBuilderPage = lazy(() => import("@/pages/VisualBuilderPage").then(m => ({ default: m.default })));
const UsersPage = lazy(() => import("@/pages/UsersPage").then(m => ({ default: m.default })));
const AuditLogPage = lazy(() => import("@/pages/AuditLogPage").then(m => ({ default: m.default })));

const StorePage = lazy(() => import("@/pages/StorePage").then(m => ({ default: m.default })));
const StorefrontProductPage = lazy(() => import("@/storefront/ProductPage").then(m => ({ default: m.default })));
const StorefrontCategoryPage = lazy(() => import("@/storefront/CategoryPage").then(m => ({ default: m.default })));
const StorefrontCartPage = lazy(() => import("@/storefront/CartPage").then(m => ({ default: m.default })));
const StorefrontCheckoutPage = lazy(() => import("@/storefront/CheckoutPage").then(m => ({ default: m.default })));
const StorefrontOrdersPage = lazy(() => import("@/storefront/OrdersPage").then(m => ({ default: m.default })));
const StorefrontAccountPage = lazy(() => import("@/storefront/AccountPage").then(m => ({ default: m.default })));

const queryClient = new QueryClient();

/* ── Shared loading spinner ── */
function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[100dvh]">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
    </div>
  );
}

/* ── Auth guard (granular permission support) ── */
function ProtectedRoute({
  children,
  adminOnly = false,
  permission,
}: {
  children: React.ReactNode;
  adminOnly?: boolean;
  /** دقيق: يتحقق من hasPermission(permission) بدلاً من isAdmin فقط */
  permission?: string;
}) {
  const { user, loading, isAdmin, hasPermission } = useAuth();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/admin/pos" replace />;
  if (permission && !hasPermission(permission)) return <Navigate to="/admin/pos" replace />;
  return <AppLayout>{children}</AppLayout>;
}

/* ── Legacy route redirects (backward compatibility) ── */
function LegacyRedirect({ fromPath }: { fromPath: string }) {
  const newPath = OLD_TO_NEW_REDIRECTS[fromPath];
  if (newPath) {
    return <Navigate to={newPath} replace />;
  }
  return <NotFound />;
}

function AppRoutes() {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();

  // Show loading only for non-store routes
  if (loading && !location.pathname.startsWith('/store') && !location.pathname.startsWith('/login')) {
    return <PageLoader />;
  }

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* ═══════ STORE (public, wrapped in StoreThemeProvider) ═══════ */}
        <Route path="/store" element={
          <StoreThemeProvider>
            <StoreLayout>
              <RouteErrorBoundary>
                <StorePage />
              </RouteErrorBoundary>
            </StoreLayout>
          </StoreThemeProvider>
        } />
        <Route path="/store/product/:id" element={
          <StoreThemeProvider>
            <StoreLayout>
              <RouteErrorBoundary><StorefrontProductPage /></RouteErrorBoundary>
            </StoreLayout>
          </StoreThemeProvider>
        } />
        <Route path="/store/category/:slug" element={
          <StoreThemeProvider>
            <StoreLayout>
              <RouteErrorBoundary><StorefrontCategoryPage /></RouteErrorBoundary>
            </StoreLayout>
          </StoreThemeProvider>
        } />
        <Route path="/store/cart" element={
          <StoreThemeProvider>
            <StoreLayout>
              <RouteErrorBoundary><StorefrontCartPage /></RouteErrorBoundary>
            </StoreLayout>
          </StoreThemeProvider>
        } />
        <Route path="/store/checkout" element={
          <StoreThemeProvider>
            <StoreLayout>
              <RouteErrorBoundary><StorefrontCheckoutPage /></RouteErrorBoundary>
            </StoreLayout>
          </StoreThemeProvider>
        } />
        <Route path="/store/orders" element={
          <StoreThemeProvider>
            <StoreLayout>
              <RouteErrorBoundary><StorefrontOrdersPage /></RouteErrorBoundary>
            </StoreLayout>
          </StoreThemeProvider>
        } />
        <Route path="/store/account" element={
          <StoreThemeProvider>
            <StoreLayout>
              <RouteErrorBoundary><StorefrontAccountPage /></RouteErrorBoundary>
            </StoreLayout>
          </StoreThemeProvider>
        } />

        {/* ═══════ AUTH ═══════ */}
        <Route path="/login" element={
          user ? <Navigate to={isAdmin ? "/admin" : "/admin/pos"} replace /> : (
            <RouteErrorBoundary><LoginPage /></RouteErrorBoundary>
          )
        } />

        {/* ═══════ ADMIN (protected) ═══════ */}
        <Route path="/admin" element={
          <ProtectedRoute permission="dashboard">
            <RouteErrorBoundary><DashboardPage /></RouteErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/admin/pos" element={
          <ProtectedRoute permission="pos">
            <RouteErrorBoundary><POSPage /></RouteErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/admin/products" element={
          <ProtectedRoute permission="products">
            <RouteErrorBoundary><ProductsPage /></RouteErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/admin/customers" element={
          <ProtectedRoute permission="customers">
            <RouteErrorBoundary><CustomersPage /></RouteErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/admin/customers/:id" element={
          <ProtectedRoute permission="customers">
            <RouteErrorBoundary><CustomerDetailPage /></RouteErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/admin/invoices" element={
          <ProtectedRoute permission="invoices">
            <RouteErrorBoundary><InvoicesPage /></RouteErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/admin/sale-returns" element={
          <ProtectedRoute permission="returns">
            <RouteErrorBoundary><SaleReturnsPage /></RouteErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/admin/reservations" element={
          <ProtectedRoute permission="reservations">
            <RouteErrorBoundary><ReservationsPage /></RouteErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/admin/expenses" element={
          <ProtectedRoute permission="expenses">
            <RouteErrorBoundary><ExpensesPage /></RouteErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/admin/suppliers" element={
          <ProtectedRoute permission="suppliers">
            <RouteErrorBoundary><SuppliersPage /></RouteErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/admin/inventory" element={
          <ProtectedRoute permission="inventory">
            <RouteErrorBoundary><InventoryPage /></RouteErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/admin/reports" element={
          <ProtectedRoute permission="reports">
            <RouteErrorBoundary><ReportsPage /></RouteErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/admin/discount-codes" element={
          <ProtectedRoute permission="discounts">
            <RouteErrorBoundary><DiscountCodesPage /></RouteErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/admin/notifications" element={
          <ProtectedRoute permission="notifications">
            <RouteErrorBoundary><NotificationsPage /></RouteErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/admin/settings" element={
          <ProtectedRoute permission="settings">
            <RouteErrorBoundary><SettingsPage /></RouteErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/admin/store-banners" element={
          <ProtectedRoute permission="store">
            <RouteErrorBoundary><StoreBannersPage /></RouteErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/admin/store-sections" element={
          <ProtectedRoute permission="store">
            <RouteErrorBoundary><StoreSectionsPage /></RouteErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/admin/visual-builder" element={
          <ProtectedRoute permission="store">
            <RouteErrorBoundary><VisualBuilderPage /></RouteErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/admin/users" element={
          <ProtectedRoute permission="users">
            <RouteErrorBoundary><UsersPage /></RouteErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/admin/audit-log" element={
          <ProtectedRoute permission="audit">
            <RouteErrorBoundary><AuditLogPage /></RouteErrorBoundary>
          </ProtectedRoute>
        } />

        {/* ═══════ LEGACY REDIRECTS (backward compat) ═══════ */}
        <Route path="/" element={<LegacyRedirect fromPath="/" />} />
        <Route path="/pos" element={<LegacyRedirect fromPath="/pos" />} />
        <Route path="/products" element={<LegacyRedirect fromPath="/products" />} />
        <Route path="/customers" element={<LegacyRedirect fromPath="/customers" />} />
        <Route path="/invoices" element={<LegacyRedirect fromPath="/invoices" />} />
        <Route path="/sale-returns" element={<LegacyRedirect fromPath="/sale-returns" />} />
        <Route path="/reservations" element={<LegacyRedirect fromPath="/reservations" />} />
        <Route path="/expenses" element={<LegacyRedirect fromPath="/expenses" />} />
        <Route path="/suppliers" element={<LegacyRedirect fromPath="/suppliers" />} />
        <Route path="/inventory" element={<LegacyRedirect fromPath="/inventory" />} />
        <Route path="/reports" element={<LegacyRedirect fromPath="/reports" />} />
        <Route path="/discount-codes" element={<LegacyRedirect fromPath="/discount-codes" />} />
        <Route path="/notifications" element={<LegacyRedirect fromPath="/notifications" />} />
        <Route path="/settings" element={<LegacyRedirect fromPath="/settings" />} />
        <Route path="/store-banners" element={<LegacyRedirect fromPath="/store-banners" />} />
        <Route path="/store-sections" element={<LegacyRedirect fromPath="/store-sections" />} />

        {/* ═══════ 404 ═══════ */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <OfflineIndicator />
      <HashRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </HashRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
