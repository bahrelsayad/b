/* ══════════════════════════════════════════════════════════
   BICO — Store Types
   Shared TypeScript interfaces for the storefront.
   ══════════════════════════════════════════════════════════ */

/** Product as stored in Supabase `products` table */
export interface Product {
  id: string;
  name: string;
  barcode: string | null;
  buy_price: number;
  sell_price: number;
  quantity: number;
  min_quantity: number;
  category: string | null;
  type: string;           // 'product' | 'service'
  fixed_price: boolean;
  image_url: string | null;
  show_in_store?: boolean;
  /* Promotion fields */
  discount_price: number | null;
  is_flash_deal: boolean;
  is_featured: boolean;
  badge: string | null;
  /* Computed (not in DB) */
  slug?: string;
  description?: string | null;
  images?: string[] | null;
}

/** Store settings row (key-value from `settings` table) */
export interface StoreSettings {
  store_name: string;
  store_description: string;
  store_phone: string;
  store_address: string;
  store_enabled: string;
  store_logo: string;
  store_whatsapp: string;
  store_announcement?: string;
  store_theme_primary?: string;
  store_theme_secondary?: string;
  store_theme_accent?: string;
  store_theme_radius?: string;
  store_dark_mode?: string;
}

/** Banner for the hero carousel */
export interface StoreBanner {
  id: string;
  title: string;
  subtitle: string | null;
  image_url: string | null;
  gradient_from: string;
  gradient_via: string | null;
  gradient_to: string;
  badge_text: string | null;
  badge_color: string;
  badge_text_color: string;
  icon_name: string;
  is_active: boolean;
  sort_order: number;
}

/** Store section (category block) */
export interface StoreSection {
  id?: string;
  section_key: string;
  title: string;
  icon_name: string;
  icon_color: string;
  icon_bg: string;
  is_visible: boolean;
  sort_order: number;
}

/** Cart item */
export interface CartItem {
  product: Product;
  qty: number;
}

/** Stock status info */
export interface StockStatus {
  label: string;
  color: string;
  bg: string;
}

/** Discount info */
export interface DiscountInfo {
  hasDiscount: boolean;
  discountPct: number;
  originalPrice: number;
  salePrice: number;
}

/** Toast notification */
export interface StoreToast {
  id: number;
  message: string;
  icon: string;
  color: string;
}

/** Nav tab in the storefront */
export type StoreNavTab = 'home' | 'categories' | 'favorites' | 'cart';

/** Product type filter tab */
export type ProductTypeTab = 'all' | 'product' | 'service';
