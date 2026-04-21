/* ══════════════════════════════════════════════════════════
   BICO — useStoreBanners Hook
   Fetches active banners from Supabase with realtime updates.
   ══════════════════════════════════════════════════════════ */

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { RealtimeChannel } from '@supabase/supabase-js';
import type { StoreBanner } from '@/types/store';

async function fetchStoreBanners(): Promise<StoreBanner[]> {
  const { data, error } = await supabase
    .from('store_banners')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  if (error) {
    console.error('Failed to fetch store banners:', error.message);
    return [];
  }

  return (data ?? []) as StoreBanner[];
}

export function useStoreBanners() {
  const queryClient = useQueryClient();

  const {
    data: banners = [],
    isLoading: loading,
  } = useQuery<StoreBanner[]>({
    queryKey: ['store', 'banners'],
    queryFn: fetchStoreBanners,
    staleTime: 1000 * 60 * 5,
  });

  // Supabase realtime subscription for banner changes
  useEffect(() => {
    const channel: RealtimeChannel = supabase
      .channel('store-banners-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'store_banners',
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['store', 'banners'] });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return { banners, loading };
}
