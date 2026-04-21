import { supabase } from '@/integrations/supabase/client';
import { getSyncQueue, removeSyncItem, incrementRetry, getSyncQueueCount } from './offlineDb';
import { toast } from 'sonner';

let syncing = false;

export async function syncOfflineData(): Promise<number> {
  if (syncing) return 0;
  syncing = true;
  let synced = 0;

  try {
    const queue = await getSyncQueue();
    if (queue.length === 0) return 0;

    for (const item of queue) {
      if (item.retries >= 5) {
        // Skip items that failed too many times
        continue;
      }
      try {
        let success = false;
        
        if (item.action === 'rpc') {
          const { error } = await (supabase.rpc as any)(item.table, item.payload);
          success = !error;
          if (error) console.error('Sync RPC error:', error);
        } else if (item.action === 'insert') {
          const { error } = await supabase.from(item.table as any).insert(item.payload);
          success = !error;
          if (error) console.error('Sync insert error:', error);
        } else if (item.action === 'update') {
          const { id: rowId, ...rest } = item.payload;
          const { error } = await supabase.from(item.table as any).update(rest).eq('id', rowId);
          success = !error;
          if (error) console.error('Sync update error:', error);
        }

        if (success && item.id !== undefined) {
          await removeSyncItem(item.id);
          synced++;
        } else if (item.id !== undefined) {
          await incrementRetry(item.id);
        }
      } catch (e) {
        console.error('Sync item error:', e);
        if (item.id !== undefined) await incrementRetry(item.id);
      }
    }

    if (synced > 0) {
      toast.success(`تمت مزامنة ${synced} عملية محفوظة أثناء عدم الاتصال ✅`);
    }
  } finally {
    syncing = false;
  }
  return synced;
}

export function setupOnlineSync() {
  window.addEventListener('online', () => {
    toast.info('عاد الاتصال بالإنترنت - جاري المزامنة...');
    syncOfflineData();
  });

  // Try sync periodically when online
  setInterval(async () => {
    if (navigator.onLine) {
      const count = await getSyncQueueCount();
      if (count > 0) {
        await syncOfflineData();
      }
    }
  }, 30000);
}

export function isOnline(): boolean {
  return navigator.onLine;
}
