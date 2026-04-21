import { useState, useCallback, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { Customer } from '@/types/pos';
import { getCachedCustomers, updateCachedCustomer } from '@/lib/offlineDb';

// ==================== بحث العملاء ====================
// يدير البحث في قاعدة البيانات أو الكاش المحلي + إنشاء عميل جديد

export function useCustomerSearch(onlineStatus: boolean) {
  const [customerSearch, setCustomerSearch] = useState('');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [showCustomerDialog, setShowCustomerDialog] = useState(false);
  const [newCustomer, setNewCustomer] = useState({
    name: '',
    phone: '',
    address: '',
  });

  const searchCustomers = useCallback(
    async (q: string) => {
      if (!q.trim()) {
        setCustomers([]);
        return;
      }
      if (onlineStatus) {
        const { data } = await supabase
          .from('customers')
          .select('*')
          .or(`name.ilike.%${q}%,phone.ilike.%${q}%`)
          .limit(5);
        setCustomers((data as Customer[] | null) ?? []);
      } else {
        const cached = await getCachedCustomers();
        setCustomers(
          cached
            .filter(
              (c: Customer) =>
                c.name.includes(q) || (c.phone && c.phone.includes(q)),
            )
            .slice(0, 5) as Customer[],
        );
      }
    },
    [onlineStatus],
  );

  // بحث متأخر 300ms
  useEffect(() => {
    const t = setTimeout(() => searchCustomers(customerSearch), 300);
    return () => clearTimeout(t);
  }, [customerSearch, searchCustomers]);

  const createCustomer = useCallback(
    async (
      updateActiveTab: (updater: (tab: any) => any) => void,
      soundEffects: { playError: () => void; playSuccess: () => void },
    ) => {
      if (!newCustomer.name.trim()) {
        toast.error('يجب إدخال اسم العميل');
        soundEffects.playError();
        return;
      }
      try {
        const { data, error } = await supabase
          .from('customers')
          .insert({
            name: newCustomer.name.trim(),
            phone: newCustomer.phone.trim() || null,
            address: newCustomer.address.trim() || null,
          })
          .select()
          .single();

        if (error) {
          if (error.code === '23505') toast.error('رقم الهاتف مسجل بالفعل');
          else toast.error(`خطأ: ${error.message}`);
          soundEffects.playError();
          return;
        }

        if (!data) {
          toast.error('لم يتم الإنشاء');
          soundEffects.playError();
          return;
        }

        const customer = data as Customer;
        updateActiveTab((tab: any) => ({ ...tab, customer }));
        updateCachedCustomer(customer);
        setShowCustomerDialog(false);
        setNewCustomer({ name: '', phone: '', address: '' });
        toast.success('تم إنشاء العميل');
        soundEffects.playSuccess();
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : 'خطأ');
        soundEffects.playError();
      }
    },
    [newCustomer],
  );

  return {
    customerSearch,
    setCustomerSearch,
    customers,
    setCustomers,
    showCustomerDialog,
    setShowCustomerDialog,
    newCustomer,
    setNewCustomer,
    createCustomer,
  };
}
