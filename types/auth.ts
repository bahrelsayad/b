// ==================== أنواع المصادقة والأدوار ====================

export type AppRole = 'admin' | 'manager' | 'cashier' | 'customer';

export const ROLE_LABELS: Record<AppRole, string> = {
  admin: 'مدير',
  manager: 'مدير متجر',
  cashier: 'كاشير',
  customer: 'عميل',
};

export const ROLE_COLORS: Record<AppRole, string> = {
  admin: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400',
  manager: 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400',
  cashier: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400',
  customer: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400',
};

export const ROLE_PERMISSIONS: Record<AppRole, string[]> = {
  admin: ['dashboard', 'pos', 'products', 'customers', 'invoices', 'returns', 'reservations', 'expenses', 'suppliers', 'inventory', 'discounts', 'reports', 'notifications', 'settings', 'store', 'users', 'audit'],
  manager: ['dashboard', 'pos', 'products', 'customers', 'invoices', 'returns', 'reservations', 'expenses', 'reports', 'notifications', 'store'],
  cashier: ['pos', 'products', 'reservations', 'notifications'],
  customer: ['store'],
};

export interface AppUserData {
  name: string;
  username: string;
  role: AppRole | null;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  username: string;
  role: AppRole | null;
  created_at: string;
  last_sign_in_at: string | null;
}

export interface AuditLogEntry {
  id: string;
  user_id: string | null;
  user_email: string | null;
  action: string;
  table_name: string | null;
  record_id: string | null;
  old_data: Record<string, any> | null;
  new_data: Record<string, any> | null;
  ip_address: string | null;
  created_at: string;
}
