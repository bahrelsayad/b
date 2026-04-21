/* ══════════════════════════════════════════════════════════
   BICO — useStoreProducts Hook
   Fetches storefront-visible products with optional filters.
   Supports realtime updates and client-side search/category filtering.
   ══════════════════════════════════════════════════════════ */

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { RealtimeChannel } from '@supabase/supabase-js';
import type { Product } from '@/types/store';

async function fetchStoreProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('show_in_store', true)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Failed to fetch store products:', error.message);
    return [];
  }

  return (data ?? []) as Product[];
}

export function useStoreProducts(filters?: { category?: string; search?: string }) {
  const queryClient = useQueryClient();
  const category = filters?.category;
  const search = filters?.search?.trim().toLowerCase();

  const {
    data: products = [],
    isLoading: loading,
  } = useQuery<Product[]>({
    // مفتاح ثابت — جلب كل المنتجات مرة واحدة فقط
    // التصفية تتم على العميل (useMemo أدناه)
    queryKey: ['store', 'products'],
    queryFn: fetchStoreProducts,
    staleTime: 1000 * 60 * 2,
    gcTime: 1000 * 60 * 10, // 10 دقائق في الكاش
    refetchOnWindowFocus: false,
  });

  // Client-side filtering with memoization
  const filtered = useMemo(() => {
    let result = products;

    if (category && category !== 'all') {
      result = result.filter(
        (p) => p.category?.toLowerCase() === category.toLowerCase(),
      );
    }

    if (search) {
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(search) ||
          p.barcode?.toLowerCase().includes(search),
      );
    }

    return result;
  }, [products, category, search]);

  // Supabase realtime subscription for product changes
  useEffect(() => {
    const channel: RealtimeChannel = supabase
      .channel('store-products-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'products',
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['store', 'products'] });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return { products: filtered, loading };
}
