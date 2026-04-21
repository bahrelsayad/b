// ==================== POS Types ====================

export interface Product {
  id: string;
  name: string;
  barcode: string | null;
  sell_price: number;
  buy_price?: number;
  quantity: number;
  type: string;
  fixed_price: boolean;
  category: string | null;
}

export interface CartItem {
  product: Product;
  quantity: number;
  unit_price: number;
}

export interface Customer {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  points: number;
  total_spent: number;
  wallet_balance: number;
}

export interface Settings {
  points_earn_rate: number;
  points_redeem_rate: number;
  min_points_redeem: number;
  max_points_per_invoice: number;
}

export interface DiscountCode {
  id: string;
  code: string;
  type: string;
  value: number;
  min_order: number;
  max_uses: number | null;
  used_count: number;
  is_active: boolean;
  expires_at: string | null;
}

export interface MixedAmounts {
  cash: number;
  vodafone: number;
  transfer: number;
  card: number;
}

export interface InvoiceTab {
  id: number;
  label: string;
  cart: CartItem[];
  customer: Customer | null;
  discount: number;
  discountType: 'amount' | 'percent';
  pointsToUse: number;
  paymentMethod: string;
  appliedCodes: DiscountCode[];
  isStoreUse: boolean;
  storeUseReason: string;
  useWallet: boolean;
  mixedAmounts: MixedAmounts;
}

export interface InvoiceRecord {
  id: string;
  type: string;
  tab: InvoiceTab;
  subtotal: number;
  discountAmount: number;
  pointsDiscount: number;
  walletDeduction: number;
  finalTotal: number;
  pointsEarned: number;
  customerId: string | null;
  createdAt: string;
  userId?: string;
}

export interface LastInvoiceShareData {
  id: string;
  invoiceNumber: string;
  items: CartItem[];
  customer: Customer | null;
  subtotal: number;
  discountAmount: number;
  pointsDiscount: number;
  walletDeduction: number;
  finalTotal: number;
  pointsEarned: number;
  totalPoints: number;
  walletBalance: number;
  walletAdded: number;
}

export interface SupabaseSettingsRow {
  key: string;
  value: string;
}

export interface SupabaseInvoiceRow {
  final_total: number;
  subtotal: number;
  discount_amount: number;
  points_discount: number;
  invoice_number?: string;
}

export interface InvoiceRPCResponse {
  id: string;
  invoice_number: string;
}

export interface InvoiceFromDB {
  id: string;
  invoice_number: string | null;
}
