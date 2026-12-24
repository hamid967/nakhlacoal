import { useState } from 'react';
import { Loader2, Lock, User } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { isValidLoginId, loginIdToEmail } from '@/lib/loginId';
import { useTranslation } from 'react-i18next';
import { tx } from '@/i18n/tx';

type Props = {
  isAr: boolean;
  onSuccess: () => void;
  submitLabel?: string;
};

/** Sign-in only. There is no self sign-up: accounts are issued by the admin. */
export function UsernameLoginForm({ isAr, onSuccess, submitLabel }: Props) {
  useTranslation(); // re-render when the language changes
  const t = (ar: string, en: string) => (isAr ? ar : tx(en));
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (!isValidLoginId(id)) { setErr(t(tx('اسم المستخدم غير صحيح'), 'Invalid username')); return; }
    if (password.length < 6) { setErr(t(tx('أدخل كلمة المرور'), 'Enter your password')); return; }
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email: loginIdToEmail(id), password });
      if (error) throw error;
      if (!data.session) throw new Error('no-session');
      toast.success(t(tx('تم تسجيل الدخول'), 'Signed in'));
      onSuccess();
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      setErr(
        /invalid login|invalid credentials/i.test(msg)
          ? t(tx('اسم المستخدم أو كلمة المرور غير صحيحة'), 'Wrong username or password')
          : /banned|disabled/i.test(msg)
            ? t(tx('الحساب موقوف، تواصل مع الإدارة'), 'Account disabled — contact us')
            : t(tx('تعذّر تسجيل الدخول، حاول مرة أخرى'), 'Sign-in failed, try again'),
      );
    } finally {
      setBusy(false);
    }
  };

  const input = 'w-full rounded-lg border border-border bg-background ps-10 pe-3 py-3 text-[15px] outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/30';

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <label className="block">
        <span className="mb-1 block text-xs font-semibold text-muted-foreground">{t(tx('اسم المستخدم'), 'Username')}</span>
        <span className="relative block">
          <User className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-ink" aria-hidden />
          <input value={id} onChange={(e) => setId(e.target.value)} dir="ltr" autoComplete="username" autoCapitalize="characters" required className={input} placeholder={t(tx('اسم المستخدم'), 'Username')} />
        </span>
      </label>
      <label className="block">
        <span className="mb-1 block text-xs font-semibold text-muted-foreground">{t(tx('كلمة المرور'), 'Password')}</span>
        <span className="relative block">
          <Lock className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-ink" aria-hidden />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr" autoComplete="current-password" required className={input} placeholder="••••••••" />
        </span>
      </label>
      {err && <p role="alert" className="text-sm text-destructive">{tx(err)}</p>}
      <button type="submit" disabled={busy} className="btn-gold w-full disabled:opacity-60">
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        {submitLabel ?? t(tx('تسجيل الدخول'), 'Sign in')}
      </button>
    </form>
  );
}
