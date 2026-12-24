import { motion, useReducedMotion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';
import { UsernameLoginForm } from './UsernameLoginForm';
import { useTranslation } from 'react-i18next';
import { tx } from '@/i18n/tx';

interface Props {
  isAr: boolean;
  redirectTo?: string;
  onSuccess: () => void;
}

/**
 * Staff / admin sign-in. Username + password only — no sign-up, no OAuth,
 * no magic links. New accounts are created from the admin dashboard.
 */
export function AuthCard({ isAr, onSuccess }: Props) {
  useTranslation(); // re-render when the language changes
  const t = (ar: string, en: string) => (isAr ? ar : tx(en));
  const reduce = useReducedMotion();

  return (
    <motion.div
      initial={{ opacity: 0, y: reduce ? 0 : 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }}
      className="relative w-full max-w-md"
    >
      <div
        className="relative rounded-2xl border border-border bg-card p-7 shadow-luxe sm:p-8"
        role="region"
        aria-label={t('نموذج دخول الإدارة', 'Admin sign-in form')}
      >
        <header className="mb-6 text-center">
          <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-gold-hi">
            <ShieldCheck className="h-6 w-6" aria-hidden />
          </span>
          <h1 className="text-3xl">{t('دخول الإدارة', 'Admin sign in')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('لوحة تحكم فحم النخلة — للمسؤولين والموظفين', 'Palm Charcoal dashboard — staff only')}
          </p>
        </header>
        <UsernameLoginForm isAr={isAr} onSuccess={onSuccess} submitLabel={t('دخول لوحة التحكم', 'Open dashboard')} />
        <p className="mt-5 text-center text-xs text-muted-foreground">
          {t('عميل؟ ', 'Customer? ')}
          <a href="/portal/login" className="font-semibold text-gold-ink hover:underline">{t('دخول بوابة العملاء', 'Customer portal sign in')}</a>
        </p>
      </div>
    </motion.div>
  );
}
