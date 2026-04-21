/* ══════════════════════════════════════════════════════════
   BICO — useStoreSections Hook
   Fetches visible store sections from Supabase with realtime updates.
   ══════════════════════════════════════════════════════════ */

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { RealtimeChannel } from '@supabase/supabase-js';
import type { StoreSection } from '@/types/store';

async function fetchStoreSections(): Promise<StoreSection[]> {
  const { data, error } = await supabase
    .from('store_sections')
    .select('*')
    .eq('is_visible', true)
    .order('sort_order', { ascending: true });

  if (error) {
    console.error('Failed to fetch store sections:', error.message);
    return [];
  }

  return (data ?? []) as StoreSection[];
}

export function useStoreSections() {
  const queryClient = useQueryClient();

  const {
    data: sections = [],
    isLoading: loading,
  } = useQuery<StoreSection[]>({
    queryKey: ['store', 'sections'],
    queryFn: fetchStoreSections,
    staleTime: 1000 * 60 * 5,
  });

  // Supabase realtime subscription for section changes
  useEffect(() => {
    const channel: RealtimeChannel = supabase
      .channel('store-sections-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'store_sections',
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['store', 'sections'] });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return { sections, loading };
}
