import { useEffect, useRef, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { trademarks as fallback, type Trademark } from '@/data/trademarks';
import tm0 from '@/assets/trademarks/trademark-0.webp';
import tm1 from '@/assets/trademarks/trademark-1.webp';
import tm2 from '@/assets/trademarks/trademark-2.webp';
import tm3 from '@/assets/trademarks/trademark-3.webp';
import tm4 from '@/assets/trademarks/trademark-4.webp';

type TrademarkRow = {
  id: string;
  registration_no: string;
  name_ar: string;
  name_en: string;
  nice_class: string;
  filed_hijri?: string | null;
  registered_hijri?: string | null;
  expires_hijri?: string | null;
  owner_ar?: string | null;
  address_ar?: string | null;
  country_ar?: string | null;
  description_ar?: string | null;
  goods_ar?: string | null;
  colors?: string[] | null;
  image_url?: string | null;
  is_active?: boolean | null;
  sort_order?: number | null;
  updated_at?: string | null;
};

const imageById: Record<string, string> = {
  'palm-charcoal': tm0,
  nakhlan: tm1,
  'al-markaz': tm2,
  'al-nakhlatain': tm3,
  baashen: tm4,
};

const mapRow = (r: TrademarkRow): Trademark => ({
  id: r.id,
  registrationNo: r.registration_no,
  nameAr: r.name_ar,
  nameEn: r.name_en,
  niceClass: r.nice_class,
  filedHijri: r.filed_hijri ?? '',
  registeredHijri: r.registered_hijri ?? '',
  expiresHijri: r.expires_hijri ?? '',
  ownerAr: r.owner_ar ?? '',
  addressAr: r.address_ar ?? '',
  countryAr: r.country_ar ?? '',
  descriptionAr: r.description_ar ?? '',
  goodsAr: r.goods_ar ?? '',
  colors: r.colors ?? [],
  image: r.image_url || imageById[r.id] || tm0,
});

export type SyncStatus = 'idle' | 'connecting' | 'live' | 'reconnecting' | 'offline';

type PublicQueryClient = {
  from: (table: string) => {
    select: (columns: string) => {
      order: (column: string, opts: { ascending: boolean }) => Promise<{
        data: TrademarkRow[] | null;
        error: { message: string } | null;
      }>;
    };
  };
};

export function useTrademarks() {
  const [items, setItems] = useState<Trademark[]>(fallback);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [status, setStatus] = useState<SyncStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  // Track row versions to resolve out-of-order realtime events (last-write-wins by updated_at).
  const versionsRef = useRef<Map<string, number>>(new Map());
  const rowsRef = useRef<Map<string, { row: TrademarkRow; sort: number }>>(new Map());

  const commit = useCallback(() => {
    const list = Array.from(rowsRef.current.values())
      .filter((v) => v.row.is_active !== false)
      .sort((a, b) => a.sort - b.sort || String(a.row.id).localeCompare(String(b.row.id)))
      .map((v) => mapRow(v.row));
    if (list.length) setItems(list);
  }, []);

  const versionOf = (r: TrademarkRow) =>
    r?.updated_at ? new Date(r.updated_at).getTime() : Date.now();

  const upsertRow = useCallback((r: TrademarkRow) => {
    const v = versionOf(r);
    const prev = versionsRef.current.get(r.id) ?? 0;
    if (v < prev) return; // stale event — ignore (conflict resolution)
    versionsRef.current.set(r.id, v);
    rowsRef.current.set(r.id, { row: r, sort: r.sort_order ?? 0 });
    commit();
  }, [commit]);

  const deleteRow = useCallback((id: string) => {
    rowsRef.current.delete(id);
    versionsRef.current.delete(id);
    commit();
  }, [commit]);

  const load = useCallback(async () => {
    setSyncing(true);
    // Read from the public-safe view; sensitive owner/address fields are
    // intentionally excluded for anonymous visitors (RLS-protected on base table).
    const { data, error: loadErr } = await (supabase as unknown as PublicQueryClient)
      .from('trademarks_public')
      .select('*')
      .order('sort_order', { ascending: true });
    setSyncing(false);
    if (loadErr) {
      setError(loadErr.message);
      setLoading(false);
      return;
    }
    rowsRef.current.clear();
    versionsRef.current.clear();
    (data ?? []).forEach((r: TrademarkRow) => {
      versionsRef.current.set(r.id, versionOf(r));
      rowsRef.current.set(r.id, { row: r, sort: r.sort_order ?? 0 });
    });
    setError(null);
    commit();
    setLoading(false);
  }, [commit]);

  useEffect(() => {
    let cancelled = false;
    setStatus('connecting');
    load().catch((e: unknown) => {
      if (!cancelled) setError(e instanceof Error ? e.message : String(e));
    });

    const channel = supabase
      .channel('trademarks-changes')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'trademarks' },
        (p) => upsertRow(p.new as TrademarkRow))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'trademarks' },
        (p) => upsertRow(p.new as TrademarkRow))
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'trademarks' },
        (p) => deleteRow(String((p.old as { id?: string })?.id ?? '')))
      .subscribe((s) => {
        if (cancelled) return;
        if (s === 'SUBSCRIBED') setStatus('live');
        else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') {
          setStatus('reconnecting');
          setError('انقطع الاتصال — جاري إعادة المزامنة');
          load().catch(() => {});
        } else if (s === 'CLOSED') setStatus('offline');
      });

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [load, upsertRow, deleteRow]);

  return { trademarks: items, loading, syncing, status, error, refetch: load };
}
