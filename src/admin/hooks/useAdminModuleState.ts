import { useCallback, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface ModuleStateRow<T> {
  module_key: string;
  payload: T[];
  version: number;
  updated_at: string;
}

export interface AdminModuleStateResult<T> {
  rows: T[];
  version: number;
  updatedAt: string | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
  conflict: boolean;
  isConfigured: boolean;
  reload: () => Promise<void>;
  persist: (next: T[], successMessage?: string) => Promise<boolean>;
}

/**
 * Supabase-backed state hook for enterprise admin modules.
 * - Zero localStorage business persistence.
 * - Zero automatic seeding of mock records as real database rows.
 * - Optimistic concurrency control via save_admin_module_state RPC.
 */
export function useAdminModuleState<T>(moduleKey: string): AdminModuleStateResult<T> {
  const [rows, setRows] = useState<T[]>([]);
  const [version, setVersion] = useState(0);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);

  const reload = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      setError(null);
      setConflict(false);
      return;
    }

    setLoading(true);
    setError(null);
    setConflict(false);

    try {
      const res = await supabase
        .from('admin_module_state' as never)
        .select('module_key, payload, version, updated_at')
        .eq('module_key', moduleKey)
        .maybeSingle();

      if (res.error) {
        setError(res.error.message);
        return;
      }

      const data = res.data as ModuleStateRow<T> | null;
      if (data && Array.isArray(data.payload)) {
        setRows(data.payload);
        setVersion(Number(data.version) || 0);
        setUpdatedAt(data.updated_at ?? null);
      } else {
        setRows([]);
        setVersion(0);
        setUpdatedAt(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل البيانات من قاعدة البيانات');
    } finally {
      setLoading(false);
    }
  }, [moduleKey]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const persist = useCallback(
    async (next: T[], successMessage?: string): Promise<boolean> => {
      if (!isSupabaseConfigured) {
        setRows(next);
        toast.warning('وضع العرض المحلي: قاعدة البيانات غير متصلة، لم تُحفظ التعديلات على الخادم.');
        return true;
      }

      setSaving(true);
      setError(null);
      setConflict(false);

      try {
        const res = await supabase.rpc('save_admin_module_state' as never, {
          _module_key: moduleKey,
          _payload: next,
          _expected_version: version,
        } as never);

        if (res.error) {
          const msg = res.error.message || '';
          if (msg.includes('version_conflict') || res.error.code === '40001') {
            setConflict(true);
            setError('تم تعديل هذه البيانات من جلسة أخرى. أعد التحميل قبل الحفظ لتجنب الكتابة فوق التغييرات.');
            toast.error('تعارض في النسخة — يرجى إعادة تحميل البيانات ثم المحاولة مجدداً.');
          } else {
            setError(msg || 'فشل الحفظ في قاعدة البيانات');
            toast.error(`تعذر الحفظ في قاعدة البيانات: ${msg}`);
          }
          return false;
        }

        const saved = res.data as ModuleStateRow<T> | null;
        setRows(Array.isArray(saved?.payload) ? saved.payload : next);
        setVersion(typeof saved?.version === 'number' ? saved.version : version + 1);
        setUpdatedAt(saved?.updated_at ?? new Date().toISOString());
        if (successMessage) toast.success(successMessage);
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'خطأ غير متوقع أثناء الحفظ';
        setError(msg);
        toast.error(msg);
        return false;
      } finally {
        setSaving(false);
      }
    },
    [moduleKey, version],
  );

  return {
    rows,
    version,
    updatedAt,
    loading,
    saving,
    error,
    conflict,
    isConfigured: isSupabaseConfigured,
    reload,
    persist,
  };
}
