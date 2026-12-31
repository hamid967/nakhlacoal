import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import type { Session, User } from '@supabase/supabase-js';

export type AppRole =
  | 'super_admin'
  | 'admin'
  | 'sales'
  | 'warehouse'
  | 'accountant'
  | 'distributor'
  | 'wholesale'
  | 'customer'
  | 'user';

interface AuthCtx {
  user: User | null;
  session: Session | null;
  roles: AppRole[];
  loading: boolean;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthCtx>({
  user: null,
  session: null,
  roles: [],
  loading: true,
  signOut: async () => {},
});

export const useAuth = () => useContext(Ctx);

const AUTH_ROUTE_PREFIXES = ['/auth', '/admin', '/portal', '/profile', '/studio', '/orders'];

function hasStoredSupabaseSession(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('sb-') && k.endsWith('-auth-token')) return true;
    }
  } catch {
    return false;
  }
  return false;
}

function isAuthRoute(pathname: string): boolean {
  return AUTH_ROUTE_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

function isSupabaseEnvReady(): boolean {
  const url = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
  const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim();
  return Boolean(url && key);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const shouldHydrateNow = isSupabaseEnvReady() && (hasStoredSupabaseSession() || isAuthRoute(pathname));
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState<boolean>(shouldHydrateNow);
  const [hydrated, setHydrated] = useState<boolean>(false);

  useEffect(() => {
    if (hydrated) return;
    if (!isSupabaseEnvReady()) {
      setLoading(false);
      return;
    }
    if (!hasStoredSupabaseSession() && !isAuthRoute(pathname)) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    let unsubscribe: (() => void) | null = null;
    setLoading(true);
    setHydrated(true);

    import('@/integrations/supabase/client').then(({ supabase }) => {
      if (cancelled) return;
      const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
        setSession(s);
        setUser(s?.user ?? null);
        if (s?.user) {
          setTimeout(async () => {
            const { data } = await supabase
              .from('user_roles')
              .select('role')
              .eq('user_id', s.user.id);
            setRoles((data ?? []).map((r: { role: AppRole }) => r.role));
          }, 0);
        } else {
          setRoles([]);
        }
      });
      unsubscribe = () => sub.subscription.unsubscribe();

      supabase.auth.getSession().then(({ data }) => {
        if (cancelled) return;
        setSession(data.session);
        setUser(data.session?.user ?? null);
        setLoading(false);
      });
    }).catch(() => {
      if (!cancelled) setLoading(false);
    });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [pathname, hydrated]);

  const signOut = async () => {
    if (isSupabaseEnvReady()) {
      const { supabase } = await import('@/integrations/supabase/client');
      await supabase.auth.signOut();
    }
    setSession(null);
    setUser(null);
    setRoles([]);
  };

  return <Ctx.Provider value={{ user, session, roles, loading, signOut }}>{children}</Ctx.Provider>;
}
