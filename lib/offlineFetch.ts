import { cacheTable, getCachedTable } from '@/lib/offlineDb';

type StoreName = 'products' | 'customers' | 'invoices' | 'invoice_items' | 'expenses' | 'reservations' | 'notifications' | 'discount_codes' | 'suppliers' | 'sale_returns' | 'store_usage';

/**
 * Wraps a Supabase fetch: tries network first, caches result, falls back to IndexedDB cache on failure.
 */
export async function fetchWithOffline<T>(
  storeName: StoreName,
  fetchFn: () => Promise<T[]>
): Promise<T[]> {
  if (navigator.onLine) {
    try {
      const data = await fetchFn();
      // Cache in background (don't await to keep it fast)
      cacheTable(storeName, data as any[]).catch(() => {});
      return data;
    } catch {
      // Network failed despite onLine - try cache
      const cached = await getCachedTable(storeName);
      return cached as T[];
    }
  } else {
    const cached = await getCachedTable(storeName);
    return cached as T[];
  }
}
