import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { UserProfile, AppRole } from '@/types/auth';

// ==================== إدارة المستخدمين ====================
// يستخدم RPC بدلاً من admin API للتوافق مع مفتاح anon

interface UseUsersReturn {
  users: UserProfile[];
  loading: boolean;
  total: number;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  roleFilter: AppRole | 'all';
  setRoleFilter: (r: AppRole | 'all') => void;
  changeRole: (userId: string, newRole: AppRole) => Promise<boolean>;
  refresh: () => Promise<void>;
}

export function useUsers(): UseUsersReturn {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<AppRole | 'all'>('all');

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      // استخدام RPC بدلاً من supabase.auth.admin.listUsers()
      // لأن الأخير يحتاج service_role key ولا يعمل من العميل
      const { data, error } = await supabase.rpc('list_users_with_roles', {
        p_role_filter: roleFilter === 'all' ? null : roleFilter,
        p_search: searchQuery.trim() || null,
      });

      if (error) throw error;

      const profiles = ((data ?? []) as UserProfile[]).map((u: any) => ({
        id: u.id || u.user_id,
        email: u.email || '',
        name: u.name || '',
        username: u.username || '',
        role: u.role as AppRole | null,
        created_at: u.created_at || '',
        last_sign_in_at: u.last_sign_in_at || null,
      }));

      setUsers(profiles);
      setTotal(profiles.length);
    } catch (err: any) {
      console.error('Error fetching users:', err);
      toast.error('خطأ في جلب المستخدمين');
    }
    setLoading(false);
  }, [searchQuery, roleFilter]);

  const changeRole = useCallback(async (userId: string, newRole: AppRole): Promise<boolean> => {
    try {
      // استخدام RPC لحماية العملية عبر RLS + SECURITY DEFINER
      const { error } = await supabase.rpc('change_user_role', {
        p_user_id: userId,
        p_new_role: newRole,
      });

      if (error) throw error;
      toast.success(`تم تغيير الدور إلى "${newRole}"`);
      await fetchUsers();
      return true;
    } catch (err: any) {
      toast.error(`خطأ: ${err.message}`);
      return false;
    }
  }, [fetchUsers]);

  return { users, loading, total, searchQuery, setSearchQuery, roleFilter, setRoleFilter, changeRole, refresh: fetchUsers };
}
