import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { AuditLogEntry } from '@/types/auth';

// ==================== سجل التدقيق ====================
// يوفر جلب وتصفية سجل audit_log

interface UseAuditLogReturn {
  entries: AuditLogEntry[];
  loading: boolean;
  total: number;
  page: number;
  pageSize: number;
  setPage: (p: number) => void;
  actionFilter: string;
  setActionFilter: (a: string) => void;
  tableFilter: string;
  setTableFilter: (t: string) => void;
  dateFrom: string;
  setDateFrom: (d: string) => void;
  dateTo: string;
  setDateTo: (d: string) => void;
  refresh: () => void;
}

export function useAuditLog(): UseAuditLogReturn {
  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(50);
  const [actionFilter, setActionFilter] = useState('');
  const [tableFilter, setTableFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const fetchLog = useCallback(async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('audit_log')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range((page - 1) * pageSize, page * pageSize - 1);

      if (actionFilter.trim()) {
        query = query.ilike('action', `%${actionFilter}%`);
      }
      if (tableFilter.trim()) {
        query = query.ilike('table_name', `%${tableFilter}%`);
      }
      if (dateFrom) {
        query = query.gte('created_at', dateFrom);
      }
      if (dateTo) {
        const nextDay = new Date(new Date(dateTo).getTime() + 86400000).toISOString();
        query = query.lt('created_at', nextDay);
      }

      const { data, count, error } = await query;

      if (error) throw error;
      setEntries((data as AuditLogEntry[]) ?? []);
      setTotal(count ?? 0);
    } catch (err) {
      console.error('Error fetching audit log:', err);
    }
    setLoading(false);
  }, [page, pageSize, actionFilter, tableFilter, dateFrom, dateTo]);

  return {
    entries, loading, total, page, pageSize,
    setPage, actionFilter, setActionFilter,
    tableFilter, setTableFilter,
    dateFrom, setDateFrom, dateTo, setDateTo,
    refresh: fetchLog,
  };
}
