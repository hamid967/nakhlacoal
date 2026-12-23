import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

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

interface ServerAdminSessionInput {
  token: string;
  username: string;
  roles: AppRole[];
}

interface AuthCtx {
  user: User | null;
  session: Session | null;
  roles: AppRole[];
  adminToken: string | null;
  loading: boolean;
  setServerAdminSession: (data: ServerAdminSessionInput) => void;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthCtx>({
  user: null,
  session: null,
  roles: [],
  adminToken: null,
  loading: true,
  setServerAdminSession: () => {},
  signOut: async () => {},
});

export const useAuth = () => useContext(Ctx);

function buildServerAdminUser(username: string): User {
  const email = username.includes('@') ? username : `${username}@users.alnakhlacoal.com`;
  return {
    id: 'server-admin',
    aud: 'authenticated',
    role: 'authenticated',
    email,
    app_metadata: { provider: 'server-admin' },
    user_metadata: { full_name: username, username },
    created_at: new Date().toISOString(),
  } as User;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [serverAdmin, setServerAdmin] = useState<{
    user: User;
    roles: AppRole[];
    token: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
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

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setUser(data.session?.user ?? null);
      setLoading(false);
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  const setServerAdminSession = (data: ServerAdminSessionInput) => {
    setServerAdmin({
      user: buildServerAdminUser(data.username),
      roles: data.roles,
      token: data.token,
    });
    setLoading(false);
  };

  const signOut = async () => {
    const tokenToRevoke = serverAdmin?.token;
    setServerAdmin(null);
    if (tokenToRevoke) {
      try {
        await fetch('/api/admin-auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${tokenToRevoke}` },
        });
      } catch {
        /* ignore network errors on logout */
      }
    }
    await supabase.auth.signOut();
    setRoles([]);
  };

  const effectiveUser = serverAdmin?.user ?? user;
  const effectiveRoles = serverAdmin ? serverAdmin.roles : roles;

  return (
    <Ctx.Provider
      value={{
        user: effectiveUser,
        session,
        roles: effectiveRoles,
        adminToken: serverAdmin?.token ?? null,
        loading,
        setServerAdminSession,
        signOut,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
