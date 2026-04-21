/* ══════════════════════════════════════════════════════════
   BICO — Storefront Home Page
   Thin orchestrator using extracted components.
   Was 946 lines, now ~260 lines.
   ══════════════════════════════════════════════════════════ */
'use client';

import { useState, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Loader2, Store, Truck, Shield, CreditCard } from 'lucide-react';
import type { Product, StoreNavTab, ProductTypeTab } from '@/types/store';
import { useStoreSettings } from '@/hooks/store/useStoreSettings';
import { useStoreBanners } from '@/hooks/store/useStoreBanners';
import { useStoreSections } from '@/hooks/store/useStoreSections';
import { useStoreProducts } from '@/hooks/store/useStoreProducts';
import { useFavorites } from '@/hooks/store/useFavorites';
import { useScrollState } from '@/hooks/store/useScrollState';
import { useCartStore } from '@/lib/cart-store';
import { getWhatsAppLink } from '@/lib/store-utils';
import { StoreJsonLd } from '@/lib/use-document-meta';

/* ── Store Components ── */
import { AnnouncementBar } from '@/components/store/AnnouncementBar';
import { BannerCarousel } from '@/components/store/BannerCarousel';
import { StoreHeader } from '@/components/store/StoreHeader';
import { QuickActions } from '@/components/store/QuickActions';
import { FlashDealTimer } from '@/components/store/FlashDealTimer';
import { ProductScroller } from '@/components/store/ProductScroller';
import { ProductGrid } from '@/components/store/ProductGrid';
import { ProductDetailDialog } from '@/components/store/ProductDetailDialog';
import { CartDrawer } from '@/components/store/CartDrawer';
import { BottomNavBar } from '@/components/store/BottomNavBar';
import { FloatingActions } from '@/components/store/FloatingActions';
import { LanguageSwitcher } from '@/components/store/LanguageSwitcher';
import { FavoritesView, CategoriesView } from '@/components/store/StoreViews';

/* ═══════ MAIN COMPONENT ═══════ */
export default function StorePage() {
  const { t } = useTranslation();

  /* ── Data hooks ── */
  const { settings, enabled, loading: settingsLoading } = useStoreSettings();
  const { banners } = useStoreBanners();
  const { sections } = useStoreSections();
  const { products, loading: productsLoading } = useStoreProducts();
  const { favorites, toggleFavorite, isFavorite } = useFavorites();
  const { headerScrolled, showScrollTop, scrollToTop } = useScrollState();

  /* ── Cart ── */
  const cartItems = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const cartOpen = useCartStore((s) => s.isOpen);
  const setCartOpen = useCartStore((s) => s.setOpen);
  const cartCount = useCartStore((s) => s.getItemCount());

  /* ── UI State ── */
  const [navTab, setNavTab] = useState<StoreNavTab>('home');
  const [search, setSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [activeTypeTab, setActiveTypeTab] = useState<ProductTypeTab>('all');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  /* ── Derived data ── */
  const featuredProducts = useMemo(() => products.filter((p) => p.is_featured), [products]);
  const flashDeals = useMemo(() => products.filter((p) => p.is_flash_deal && p.quantity > 0), [products]);

  const filteredProducts = useMemo(() => {
    let result = products;
    if (categoryFilter) result = result.filter((p) => p.category === categoryFilter);
    if (activeTypeTab !== 'all') result = result.filter((p) => p.type === activeTypeTab);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter((p) => p.name.toLowerCase().includes(q) || (p.barcode && p.barcode.includes(q)));
    }
    return result;
  }, [products, categoryFilter, activeTypeTab, search]);

  /* ── Handlers ── */
  const handleAddToCart = useCallback((product: Product) => {
    addItem(product);
    setCartOpen(true);
  }, [addItem, setCartOpen]);

  const handleSelectCategory = useCallback((key: string) => {
    setCategoryFilter((prev) => (prev === key ? null : key));
    setNavTab('home');
    setActiveTypeTab('all');
  }, []);

  const whatsappUrl = settings.store_whatsapp ? getWhatsAppLink(settings.store_whatsapp, cartItems) : '';

  /* ── Shared header props ── */
  const headerProps = {
    settings, scrolled: headerScrolled, search, onSearchChange: setSearch,
    searchFocused, onSearchFocus: setSearchFocused, activeTab: activeTypeTab,
    onTabChange: setActiveTypeTab, cartCount, onCartClick: () => setCartOpen(true),
  };

  /* ── Loading ── */
  if (settingsLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-store-primary mx-auto" />
          <p className="text-sm text-muted-foreground">{t('store.loading')}</p>
        </div>
      </div>
    );
  }

  /* ── Store disabled ── */
  if (!enabled) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4 p-6">
        <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center">
          <Store className="h-10 w-10 text-muted-foreground" />
        </div>
        <h2 className="text-xl font-bold">{t('store.storeClosed')}</h2>
        <p className="text-sm text-muted-foreground text-center max-w-xs">{t('store.storeClosedDesc')}</p>
      </div>
    );
  }

  /* ── Favorites view ── */
  if (navTab === 'favorites') {
    const favProducts = products.filter((p) => isFavorite(p.id));
    return (
      <FavoritesView
        products={favProducts} onAdd={handleAddToCart} onToggleFav={toggleFavorite}
        favorites={favorites} onSelect={setSelectedProduct} categoryFilter={categoryFilter}
        onSelectCategory={handleSelectCategory} sections={sections} {...headerProps}
      />
    );
  }

  /* ── Categories view ── */
  if (navTab === 'categories') {
    return (
      <CategoriesView
        products={products} sections={sections} categoryFilter={categoryFilter}
        onSelectCategory={handleSelectCategory} onAdd={handleAddToCart}
        onToggleFav={toggleFavorite} favorites={favorites} onSelect={setSelectedProduct}
        {...headerProps}
      />
    );
  }

  /* ═══════ MAIN HOME VIEW ═══════ */
  return (
    <div className="min-h-screen bg-store-bg" style={{ touchManipulation: 'auto' }}>
      {settings.store_announcement && <AnnouncementBar text={settings.store_announcement} />}

      <StoreJsonLd
        name={settings.store_name || t('common.appName')}
        description={settings.store_description}
        phone={settings.store_phone}
        address={settings.store_address}
        image={settings.store_logo}
      />

      <StoreHeader {...headerProps} />
      <LanguageSwitcher compact />

      <div className="pt-4 pb-24 px-4 space-y-6">
        <BannerCarousel banners={banners} />

        {sections.length > 0 && (
          <QuickActions categories={sections} onSelectCategory={handleSelectCategory} />
        )}

        {/* Feature strip */}
        <div className="flex items-center justify-around py-3 bg-store-card rounded-xl border border-store-border">
          <div className="flex flex-col items-center gap-1">
            <Truck className="h-5 w-5 text-store-primary" />
            <span className="text-[10px] text-store-muted-foreground">{t('store.features.fastDelivery')}</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <Shield className="h-5 w-5 text-store-primary" />
            <span className="text-[10px] text-store-muted-foreground">{t('store.features.qualityGuarantee')}</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <CreditCard className="h-5 w-5 text-store-primary" />
            <span className="text-[10px] text-store-muted-foreground">{t('store.features.securePayment')}</span>
          </div>
        </div>

        {flashDeals.length > 0 && (
          <div className="space-y-3">
            <FlashDealTimer />
            <ProductScroller title={t('store.flashDeals')} products={flashDeals} onAdd={handleAddToCart} onToggleFav={toggleFavorite} favorites={favorites} onSelect={setSelectedProduct} />
          </div>
        )}

        {featuredProducts.length > 0 && (
          <ProductScroller title={t('store.featuredProducts')} products={featuredProducts} onAdd={handleAddToCart} onToggleFav={toggleFavorite} favorites={favorites} onSelect={setSelectedProduct} />
        )}

        {sections.filter((s) => s.is_visible).map((section) => {
          const sp = products.filter((p) => p.category === section.section_key);
          if (sp.length === 0) return null;
          return <ProductScroller key={section.section_key} title={section.title} products={sp} onAdd={handleAddToCart} onToggleFav={toggleFavorite} favorites={favorites} onSelect={setSelectedProduct} />;
        })}

        <ProductGrid products={filteredProducts} loading={productsLoading} onAdd={handleAddToCart} onToggleFav={toggleFavorite} favorites={favorites} onSelect={setSelectedProduct} />

        {/* Footer */}
        <div className="text-center py-6 space-y-2">
          <p className="font-bold text-store-fg">{settings.store_name || t('common.appName')}</p>
          {settings.store_address && <p className="text-xs text-store-muted-foreground">{settings.store_address}</p>}
          {settings.store_phone && <p className="text-xs text-store-muted-foreground">{settings.store_phone}</p>}
        </div>
      </div>

      <ProductDetailDialog product={selectedProduct} open={!!selectedProduct} onClose={() => setSelectedProduct(null)} onAdd={handleAddToCart} />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} whatsappPhone={settings.store_whatsapp} />
      <BottomNavBar activeTab={navTab} onTabChange={setNavTab} cartCount={cartCount} />
      <FloatingActions whatsappUrl={whatsappUrl} showScrollTop={showScrollTop} onScrollTop={scrollToTop} cartCount={cartCount} onCartClick={() => setCartOpen(true)} />
    </div>
  );
}
