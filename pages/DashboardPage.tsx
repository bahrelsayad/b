import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { getCachedTable } from '@/lib/offlineDb';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Link } from 'react-router-dom';
import {
  ShoppingCart, Users, Package, TrendingUp,
  AlertTriangle, Star
} from 'lucide-react';

interface DashboardData {
  todaySales: number;
  todayInvoices: number;
  customersCount: number;
  pointsUsedToday: number;
  lowStockProducts: { id: string; name: string; quantity: number; min_quantity: number }[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData>({
    todaySales: 0, todayInvoices: 0, customersCount: 0,
    pointsUsedToday: 0, lowStockProducts: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      const today = new Date().toISOString().split('T')[0];
      try {
        if (navigator.onLine) {
          const [invoicesRes, customersRes, productsRes] = await Promise.all([
            supabase.from('invoices').select('final_total, points_used').gte('created_at', today),
            supabase.from('customers').select('id', { count: 'exact', head: true }),
            supabase.from('products').select('id, name, quantity, min_quantity').eq('type', 'product'),
          ]);
          const invoices = invoicesRes.data ?? [];
          const lowStock = (productsRes.data ?? []).filter(p => p.quantity <= p.min_quantity);
          setData({
            todaySales: invoices.reduce((s, i) => s + Number(i.final_total), 0),
            todayInvoices: invoices.length,
            customersCount: customersRes.count ?? 0,
            pointsUsedToday: invoices.reduce((s, i) => s + (i.points_used ?? 0), 0),
            lowStockProducts: lowStock,
          });
        } else {
          // Offline: use cached data
          const [products, customers] = await Promise.all([
            getCachedTable('products'),
            getCachedTable('customers'),
          ]);
          const lowStock = products.filter((p: any) => p.type === 'product' && p.quantity <= (p.min_quantity ?? 0));
          setData({
            todaySales: 0, todayInvoices: 0,
            customersCount: customers.length,
            pointsUsedToday: 0,
            lowStockProducts: lowStock as any,
          });
        }
      } catch {
        // Fallback to cache on error
        const products = await getCachedTable('products');
        const lowStock = products.filter((p: any) => p.type === 'product' && p.quantity <= (p.min_quantity ?? 0));
        setData(prev => ({ ...prev, lowStockProducts: lowStock as any }));
      }
      setLoading(false);
    };
    fetchData();
  }, []);

  const stats = [
    { label: 'مبيعات اليوم', value: `${data.todaySales.toFixed(2)} ج.م`, icon: TrendingUp, color: 'text-primary' },
    { label: 'فواتير اليوم', value: data.todayInvoices, icon: ShoppingCart, color: 'text-accent' },
    { label: 'العملاء', value: data.customersCount, icon: Users, color: 'text-primary' },
    { label: 'نقاط مستخدمة اليوم', value: data.pointsUsedToday, icon: Star, color: 'text-accent' },
  ];

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>;

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(s => (
          <Card key={s.label}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{s.label}</p>
                  <p className="text-2xl font-bold mt-1">{s.value}</p>
                </div>
                <s.icon className={`h-8 w-8 ${s.color} opacity-80`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { to: '/pos', label: 'نقطة البيع', icon: ShoppingCart },
          { to: '/products', label: 'المنتجات', icon: Package },
          { to: '/customers', label: 'العملاء', icon: Users },
          { to: '/reports', label: 'التقارير', icon: TrendingUp },
        ].map(link => (
          <Link key={link.to} to={link.to}>
            <Card className="hover:border-primary/50 transition-colors cursor-pointer">
              <CardContent className="p-4 flex items-center gap-3">
                <link.icon className="h-5 w-5 text-primary" />
                <span className="text-sm font-medium">{link.label}</span>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Low Stock */}
      {data.lowStockProducts.length > 0 && (
        <Card className="border-destructive/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              تنبيهات المخزون المنخفض ({data.lowStockProducts.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {data.lowStockProducts.slice(0, 10).map(p => (
                <div key={p.id} className="flex items-center justify-between text-sm">
                  <span>{p.name}</span>
                  <Badge variant="destructive">{p.quantity} / {p.min_quantity}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
