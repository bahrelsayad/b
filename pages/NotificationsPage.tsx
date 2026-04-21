import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { fetchWithOffline } from '@/lib/offlineFetch';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Loader2, Bell, Package, CalendarCheck, Star, CheckCheck, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Notification {
  id: string;
  title: string;
  body: string | null;
  type: string;
  is_read: boolean;
  link: string | null;
  created_at: string;
}

const typeIcons: Record<string, any> = {
  low_stock: Package,
  reservation: CalendarCheck,
  points: Star,
  info: Bell,
};

const typeColors: Record<string, string> = {
  low_stock: 'text-destructive',
  reservation: 'text-blue-500',
  points: 'text-amber-500',
  info: 'text-primary',
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async () => {
    const data = await fetchWithOffline('notifications', async () => {
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      return (data as any) ?? [];
    });
    setNotifications(data as any);
    setLoading(false);
  }, []);

  const generateNotifications = useCallback(async () => {
    // Check low stock products
    const { data: lowStockProducts } = await supabase
      .from('products')
      .select('id, name, quantity, min_quantity')
      .eq('type', 'product');

    const lowStock = (lowStockProducts ?? []).filter(p => p.quantity <= p.min_quantity);

    for (const p of lowStock) {
      // Check if notification already exists today
      const today = new Date().toISOString().split('T')[0];
      const { data: existing } = await supabase
        .from('notifications')
        .select('id')
        .eq('type', 'low_stock')
        .ilike('title', `%${p.name}%`)
        .gte('created_at', today)
        .limit(1);

      if (!existing || existing.length === 0) {
        await supabase.from('notifications').insert({
          title: `مخزون منخفض: ${p.name}`,
          body: `الكمية الحالية (${p.quantity}) أقل من أو تساوي الحد الأدنى (${p.min_quantity})`,
          type: 'low_stock',
        });
      }
    }

    // Check reservations close to pickup date
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];
    const todayStr = new Date().toISOString().split('T')[0];

    const { data: upcomingReservations } = await supabase
      .from('reservations')
      .select('id, customer_name, pickup_date')
      .in('status', ['pending', 'confirmed'])
      .lte('pickup_date', tomorrowStr)
      .gte('pickup_date', todayStr);

    for (const r of (upcomingReservations ?? [])) {
      const { data: existing } = await supabase
        .from('notifications')
        .select('id')
        .eq('type', 'reservation')
        .ilike('title', `%${r.customer_name}%`)
        .gte('created_at', todayStr)
        .limit(1);

      if (!existing || existing.length === 0) {
        await supabase.from('notifications').insert({
          title: `حجز قريب: ${r.customer_name}`,
          body: `موعد الاستلام: ${new Date(r.pickup_date!).toLocaleDateString('ar-EG')}`,
          type: 'reservation',
          link: '/reservations',
        });
      }
    }

    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    generateNotifications();
  }, [generateNotifications]);

  const markRead = async (id: string) => {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
  };

  const markAllRead = async () => {
    const unread = notifications.filter(n => !n.is_read).map(n => n.id);
    if (unread.length === 0) return;
    for (const id of unread) {
      await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    }
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    toast.success('تم تحديد الكل كمقروء');
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        {unreadCount > 0 && (
          <Badge variant="destructive" className="text-xs">{unreadCount} غير مقروء</Badge>
        )}
        <Button variant="outline" size="sm" onClick={markAllRead} className="gap-1.5 mr-auto">
          <CheckCheck className="h-3.5 w-3.5" />تحديد الكل كمقروء
        </Button>
      </div>

      <div className="space-y-2">
        {notifications.map(n => {
          const Icon = typeIcons[n.type] || Bell;
          return (
            <div
              key={n.id}
              onClick={() => !n.is_read && markRead(n.id)}
              className={cn(
                "bg-card border rounded-lg p-3 flex items-start gap-3 cursor-pointer transition-colors",
                !n.is_read && "bg-primary/5 border-primary/20"
              )}
            >
              <div className={cn("h-8 w-8 rounded-full flex items-center justify-center shrink-0 mt-0.5", !n.is_read ? "bg-primary/10" : "bg-muted")}>
                <Icon className={cn("h-4 w-4", typeColors[n.type] || 'text-muted-foreground')} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className={cn("text-sm font-medium", !n.is_read && "font-bold")}>{n.title}</p>
                  {!n.is_read && <div className="h-2 w-2 rounded-full bg-primary shrink-0" />}
                </div>
                {n.body && <p className="text-xs text-muted-foreground mt-0.5">{n.body}</p>}
                <p className="text-[10px] text-muted-foreground mt-1">
                  {new Date(n.created_at).toLocaleDateString('ar-EG')} • {new Date(n.created_at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          );
        })}
        {notifications.length === 0 && <p className="text-center text-muted-foreground py-8">لا توجد إشعارات</p>}
      </div>
    </div>
  );
}
