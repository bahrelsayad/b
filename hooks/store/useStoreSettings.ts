/* ══════════════════════════════════════════════════════════
   BICO — useStoreSettings Hook
   Fetches store settings from Supabase `settings` table.
   Calls updateStoreMetaTags on successful fetch.
   ══════════════════════════════════════════════════════════ */

import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { updateStoreMetaTags } from '@/lib/store-utils';
import type { StoreSettings } from '@/types/store';

const STORE_KEYS = [
  'store_name',
  'store_description',
  'store_phone',
  'store_address',
  'store_enabled',
  'store_logo',
  'store_whatsapp',
  'store_announcement',
] as const;

const DEFAULT_SETTINGS: StoreSettings = {
  store_name: 'بيكو',
  store_description: '',
  store_phone: '',
  store_address: '',
  store_enabled: 'true',
  store_logo: '',
  store_whatsapp: '',
  store_announcement: '',
};

async function fetchStoreSettings(): Promise<StoreSettings> {
  const { data, error } = await supabase
    .from('settings')
    .select('key, value')
    .in('key', [...STORE_KEYS]);

  if (error) {
    console.error('Failed to fetch store settings:', error.message);
    return DEFAULT_SETTINGS;
  }

  if (!data || data.length === 0) {
    return DEFAULT_SETTINGS;
  }

  const merged: StoreSettings = { ...DEFAULT_SETTINGS };

  for (const row of data) {
    const key = row.key as keyof StoreSettings;
    if (key in merged) {
      (merged as Record<string, string>)[key] = row.value;
    }
  }

  return merged;
}

export function useStoreSettings() {
  const {
    data: settings = DEFAULT_SETTINGS,
    isLoading: loading,
  } = useQuery<StoreSettings>({
    queryKey: ['store', 'settings'],
    queryFn: fetchStoreSettings,
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchOnWindowFocus: false,
  });

  // Update document meta tags whenever settings are fetched
  useEffect(() => {
    updateStoreMetaTags({
      store_name: settings.store_name,
      store_description: settings.store_description,
    });
  }, [settings.store_name, settings.store_description]);

  const enabled = settings.store_enabled === 'true';

  return { settings, enabled, loading };
}
