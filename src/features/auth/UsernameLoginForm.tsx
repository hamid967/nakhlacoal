import { useEffect, useState } from 'react';
import { Loader2, Lock, ShieldPlus, User } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth, type AppRole } from '@/contexts/AuthContext';
import { isValidLoginId, loginIdToEmail } from '@/lib/loginId';

type Props = {
  isAr: boolean;
  onSuccess: () => void;
  submitLabel?: string;
  allowAdminSetup?: boolean;
};

interface AdminAuthStatus {
  configured: boolean;
  source: 'env' | 'setup' | 'none';
}

interface AdminAuthResponse {
  ok?: boolean;
  token?: string;
  username?: string;
  roles?: AppRole[];
  error?: string;
  code?: string;
}

/** Staff/customer sign-in with one-time server-verified first-run admin setup on /auth. */
export function UsernameLoginForm({ isAr, onSuccess, submitLabel, allowAdminSetup = false }: Props) {
  const t = (ar: string, en: string) => (isAr ? ar : en);
  const { setServerAdminSession } = useAuth();
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [adminStatus, setAdminStatus] = useState<AdminAuthStatus | null>(null);
  const [setupMode, setSetupMode] = useState(false);

  useEffect(() => {
    if (!allowAdminSetup) return;
    let alive = true;
    fetch('/api/admin-auth/status')
      .then((r) => (r.ok ? (r.json() as Promise<AdminAuthStatus>) : null))
      .then((data) => {
        if (!alive || !data) return;
        setAdminStatus(data);
        if (!data.configured) setSetupMode(true);
      })
      .catch(() => {
        /* Fallback to standard login if status check is unavailable */
      });
    return () => {
      alive = false;
    };
  }, [allowAdminSetup]);

  const submitSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    const trimmedId = id.trim();
    if (!isValidLoginId(trimmedId)) {
      setErr(t('اسم المستخدم غير صحيح (3 أحرف إنجليزية أو أرقام على الأقل)', 'Invalid username (min 3 characters)'));
      return;
    }
    if (password.length < 8) {
      setErr(t('كلمة المرور يجب أن لا تقل عن 8 أحرف', 'Password must be at least 8 characters'));
      return;
    }
    if (password !== confirmPassword) {
      setErr(t('كلمتا المرور غير متطابقتين', 'Passwords do not match'));
      return;
    }

    setBusy(true);
    try {
      const resp = await fetch('/api/admin-auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: trimmedId, password }),
      });
      const data = (await resp.json().catch(() => ({}))) as AdminAuthResponse;
      if (!resp.ok || !data.token || !data.username) {
        if (resp.status === 409) {
          setSetupMode(false);
          setAdminStatus({ configured: true, source: 'setup' });
        }
        throw new Error(data.error || t('تعذّر إعداد حساب الإدارة', 'Failed to set up admin account'));
      }
      setServerAdminSession({
        token: data.token,
        username: data.username,
        roles: data.roles ?? ['admin', 'super_admin'],
      });
      toast.success(t('تم إنشاء حساب الإدارة وتسجيل الدخول بنجاح', 'Admin account configured and signed in'));
      onSuccess();
    } catch (error) {
      setErr(error instanceof Error ? error.message : t('تعذّر إنشاء الحساب', 'Setup failed'));
    } finally {
      setBusy(false);
    }
  };

  const submitLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    const trimmedId = id.trim();
    if (!isValidLoginId(trimmedId)) {
      setErr(t('اسم المستخدم غير صحيح', 'Invalid username'));
      return;
    }
    if (password.length < 6) {
      setErr(t('أدخل كلمة المرور', 'Enter your password'));
      return;
    }

    setBusy(true);
    try {
      // 1) Try server-verified admin authentication first when on /auth
      if (allowAdminSetup && adminStatus?.configured) {
        const resp = await fetch('/api/admin-auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: trimmedId, password }),
        });
        const data = (await resp.json().catch(() => ({}))) as AdminAuthResponse;
        if (resp.ok && data.token && data.username) {
          setServerAdminSession({
            token: data.token,
            username: data.username,
            roles: data.roles ?? ['admin', 'super_admin'],
          });
          toast.success(t('تم تسجيل الدخول إلى لوحة الإدارة', 'Signed in to admin dashboard'));
          onSuccess();
          return;
        }
        if (resp.status === 429) {
          setErr(data.error || t('محاولات دخول كثيرة، حاول لاحقاً', 'Too many login attempts'));
          return;
        }
      }

      // 2) Fallback to Supabase staff / customer authentication
      const { data, error } = await supabase.auth.signInWithPassword({ email: loginIdToEmail(trimmedId), password });
      if (error) throw error;
      if (!data.session) throw new Error('no-session');
      toast.success(t('تم تسجيل الدخول', 'Signed in'));
      onSuccess();
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      setErr(
        /invalid login|invalid credentials/i.test(msg)
          ? t('اسم المستخدم أو كلمة المرور غير صحيحة', 'Wrong username or password')
          : /banned|disabled/i.test(msg)
            ? t('الحساب موقوف، تواصل مع الإدارة', 'Account disabled — contact us')
            : t('تعذّر تسجيل الدخول، حاول مرة أخرى', 'Sign-in failed, try again'),
      );
    } finally {
      setBusy(false);
    }
  };

  const input = 'w-full rounded-lg border border-border bg-background ps-10 pe-3 py-3 text-[15px] outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/30';

  if (allowAdminSetup && setupMode && adminStatus && !adminStatus.configured) {
    return (
      <form onSubmit={submitSetup} className="space-y-4" noValidate>
        <div className="rounded-xl border border-gold/30 bg-gold/5 px-3.5 py-2.5 text-xs text-foreground leading-relaxed">
          <p className="font-semibold flex items-center gap-1.5 mb-1">
            <ShieldPlus className="h-4 w-4 text-gold-ink shrink-0" aria-hidden />
            {t('إعداد حساب الأدمن لأول مرة', 'First-run admin setup')}
          </p>
          <p className="text-muted-foreground">
            {t(
              'اختر اسم المستخدم وكلمة المرور لحساب المدير الأساسي. يتم حفظ كلمة المرور مشفّرة على الخادم ويُغلق الإعداد تلقائياً بعد الإنشاء.',
              'Choose the primary admin username and password. Credentials are hashed on the server and setup locks automatically.',
            )}
          </p>
        </div>

        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-muted-foreground">{t('اسم المستخدم', 'Admin username')}</span>
          <span className="relative block">
            <User className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-ink" aria-hidden />
            <input
              value={id}
              onChange={(e) => setId(e.target.value)}
              dir="ltr"
              autoComplete="username"
              required
              className={input}
              placeholder="admin"
            />
          </span>
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-muted-foreground">{t('كلمة المرور (8 أحرف فأكثر)', 'Password (8+ chars)')}</span>
          <span className="relative block">
            <Lock className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-ink" aria-hidden />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              dir="ltr"
              autoComplete="new-password"
              required
              className={input}
              placeholder="••••••••"
            />
          </span>
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-muted-foreground">{t('تأكيد كلمة المرور', 'Confirm password')}</span>
          <span className="relative block">
            <Lock className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-ink" aria-hidden />
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              dir="ltr"
              autoComplete="new-password"
              required
              className={input}
              placeholder="••••••••"
            />
          </span>
        </label>

        {err && <p role="alert" className="text-sm text-destructive">{err}</p>}

        <button type="submit" disabled={busy} className="btn-gold w-full disabled:opacity-60">
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {t('إنشاء حساب الأدمن والدخول', 'Create admin & open dashboard')}
        </button>

        <button
          type="button"
          onClick={() => {
            setErr(null);
            setSetupMode(false);
          }}
          className="w-full text-center text-xs text-muted-foreground hover:text-foreground transition"
        >
          {t('لدي حساب موظف حالي — تسجيل الدخول', 'Already have a staff account? Sign in')}
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={submitLogin} className="space-y-4" noValidate>
      <label className="block">
        <span className="mb-1 block text-xs font-semibold text-muted-foreground">{t('اسم المستخدم', 'Username')}</span>
        <span className="relative block">
          <User className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-ink" aria-hidden />
          <input value={id} onChange={(e) => setId(e.target.value)} dir="ltr" autoComplete="username" required className={input} placeholder={t('اسم المستخدم', 'Username')} />
        </span>
      </label>
      <label className="block">
        <span className="mb-1 block text-xs font-semibold text-muted-foreground">{t('كلمة المرور', 'Password')}</span>
        <span className="relative block">
          <Lock className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-ink" aria-hidden />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr" autoComplete="current-password" required className={input} placeholder="••••••••" />
        </span>
      </label>
      {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
      <button type="submit" disabled={busy} className="btn-gold w-full disabled:opacity-60">
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        {submitLabel ?? t('تسجيل الدخول', 'Sign in')}
      </button>
      {allowAdminSetup && adminStatus && !adminStatus.configured && (
        <button
          type="button"
          onClick={() => {
            setErr(null);
            setSetupMode(true);
          }}
          className="w-full text-center text-xs font-medium text-gold-ink hover:underline transition"
        >
          {t('إعداد حساب الأدمن لأول مرة', 'Set up admin account for the first time')}
        </button>
      )}
    </form>
  );
}
