// ==================== أنواع المحرر المرئي ====================
// تمثل بنود جدول page_blocks في قاعدة البيانات

export interface PageBlock {
  id: string;
  page_key: string;
  block_type: BlockType;
  title: string | null;
  props: Record<string, any>;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type BlockType =
  | 'announcement_bar'
  | 'hero_banner'
  | 'features_strip'
  | 'categories_grid'
  | 'flash_deals'
  | 'product_section'
  | 'newsletter'
  | 'custom_html';

export const BLOCK_TYPE_LABELS: Record<BlockType, string> = {
  announcement_bar: '📢 شريط الإعلانات',
  hero_banner: '🖼️ بانر رئيسي',
  features_strip: '✨ مميزات المتجر',
  categories_grid: '📂 الأقسام',
  flash_deals: '⚡ عروض خاطفة',
  product_section: '📦 قسم منتجات',
  newsletter: '📧 النشرة البريدية',
  custom_html: '🧩 HTML مخصص',
};

export const BLOCK_TYPE_ICONS: Record<BlockType, string> = {
  announcement_bar: 'Megaphone',
  hero_banner: 'Image',
  features_strip: 'Sparkles',
  categories_grid: 'LayoutGrid',
  flash_deals: 'Zap',
  product_section: 'Package',
  newsletter: 'Mail',
  custom_html: 'Code',
};

export const AVAILABLE_PAGES = [
  { key: 'store_home', label: '🏠 الصفحة الرئيسية' },
  { key: 'store_category', label: '📂 صفحة القسم' },
  { key: 'store_product', label: '📦 صفحة المنتج' },
] as const;

export type PageKey = (typeof AVAILABLE_PAGES)[number]['key'];

export const DEFAULT_BLOCK_PROPS: Partial<Record<BlockType, Record<string, any>>> = {
  announcement_bar: { text: '', bgColor: 'primary', textColor: 'white' },
  hero_banner: { bannerIds: [], autoplay: true, interval: 5000 },
  features_strip: {
    features: [
      { icon: 'Truck', text: 'توصيل سريع' },
      { icon: 'Shield', text: 'ضمان الجودة' },
      { icon: 'RotateCcw', text: 'إرجاع مجاني' },
      { icon: 'Headphones', text: 'دعم 24/7' },
    ],
    bgColor: 'slate',
  },
  categories_grid: { layout: 'grid', columns: 4, showCount: true },
  flash_deals: { title: 'عروض خاطفة', productFilter: { is_flash_deal: true, show_in_store: true }, limit: 8, columns: 2 },
  product_section: { title: 'وصل حديثاً', subtitle: 'أحدث المنتجات', productFilter: { show_in_store: true }, orderBy: 'created_at', limit: 8, columns: 2 },
  newsletter: { title: 'اشترك في نشرتنا', subtitle: 'احصل على آخر العروض', btnText: 'اشترك الآن' },
};
