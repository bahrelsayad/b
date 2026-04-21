/* ══════════════════════════════════════════════════════════
   BICO — Store Utility Functions
   Shared helpers for the storefront (extracted from StorePage).
   ══════════════════════════════════════════════════════════ */
import type { Product, StockStatus, DiscountInfo } from '@/types/store';
import i18n from '@/i18n';

/* ── Icon Map ── */
const iconModules: Record<string, any> = {};
/* We'll lazily import icons as needed. The StorePage already imports all needed icons.
   This map is populated at module level in the components that use it. */
export function getIconComponent(name: string) {
  // Icons are imported directly in components that need them.
  // This is a reference placeholder.
  return null;
}

/* ── Stock Status ── */
export function getStockStatus(p: Product): StockStatus {
  const t = (key: string) => i18n.t(key);
  if (p.type === 'service') {
    return { label: t('store.stock.service'), color: 'text-emerald-700', bg: 'bg-emerald-100' };
  }
  if (p.quantity <= 0) {
    return { label: t('store.stock.outOfStock'), color: 'text-red-700', bg: 'bg-red-100' };
  }
  if (p.quantity <= p.min_quantity) {
    return { label: t('store.stock.lowStock'), color: 'text-amber-700', bg: 'bg-amber-100' };
  }
  return { label: t('store.stock.available'), color: 'text-emerald-700', bg: 'bg-emerald-100' };
}

/* ── Discount Info ── */
export function getDiscountInfo(p: Product): DiscountInfo {
  if (p.discount_price && p.discount_price > 0 && p.discount_price < p.sell_price) {
    const pct = Math.round(((p.sell_price - p.discount_price) / p.sell_price) * 100);
    return {
      hasDiscount: true,
      discountPct: Math.max(pct, 5),
      originalPrice: p.sell_price,
      salePrice: p.discount_price,
    };
  }
  return { hasDiscount: false, discountPct: 0, originalPrice: p.sell_price, salePrice: p.sell_price };
}

/* ── WhatsApp ── */
export function getWhatsAppLink(phone: string, items: { product: Product; qty: number }[]): string {
  const c = phone.replace(/[^0-9]/g, '');
  const n = c.startsWith('0') ? '20' + c.slice(1) : c;
  let msg = '🛒 *' + i18n.t('store.order.newOrder') + '*\n\n';
  let total = 0;
  items.forEach((item, i) => {
    const price = item.product.discount_price || item.product.sell_price;
    const sub = price * item.qty;
    total += sub;
    msg += `${i + 1}. ${item.product.name} × ${item.qty} = ${sub.toFixed(2)} ${i18n.t('common.currency')}\n`;
  });
  msg += `\n*${i18n.t('store.order.totalLabel')}: ${total.toFixed(2)} ${i18n.t('common.currency')}*`;
  return `https://wa.me/${n}?text=${encodeURIComponent(msg)}`;
}

export function openWhatsApp(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer');
}

/* ── Countdown Timer ── */
export function formatCountdown(diff: number): { h: string; m: string; s: string } {
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  return {
    h: String(h).padStart(2, '0'),
    m: String(m).padStart(2, '0'),
    s: String(s).padStart(2, '0'),
  };
}

export function getTimeUntilMidnight(): number {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  return midnight.getTime() - now.getTime();
}

/* ── Meta Tags ── */
export function updateStoreMetaTags(settings: { store_name: string; store_description: string }) {
  document.title = settings.store_name || i18n.t('common.appName');
  const desc = document.querySelector('meta[name="description"]');
  if (desc) desc.setAttribute('content', settings.store_description || '');
}

/* ── Price Formatting ── */
export function formatPrice(price: number): string {
  return price.toFixed(2);
}
