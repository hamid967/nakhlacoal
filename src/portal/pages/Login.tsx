import { useEffect } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ArrowLeft, MessageCircle, Shield } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { BrandLogo } from '@/components/BrandLogo';
import { UsernameLoginForm } from '@/features/auth/UsernameLoginForm';
import { sanitizeFrom } from '@/features/auth/useRoleRedirect';
import { WHATSAPP_NUMBER, waLink } from '@/lib/brand';
import { useTranslation } from 'react-i18next';
import { isArabicUi, tx } from '@/i18n/tx';

/**
 * بوابة العملاء — دخول فقط.
 * لا يوجد تسجيل ذاتي: حسابات العملاء تُنشأ من لوحة التحكم بواسطة الإدارة.
 */
export default function PortalLogin() {
  useTranslation(); // re-render when the language changes
  const { user, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const from = sanitizeFrom(new URLSearchParams(location.search).get('from')) ?? '/portal';

  useEffect(() => { document.title = tx('بوابة العملاء — دخول | فحم النخلة'); }, []);

  if (!loading && user) return <Navigate to={from} replace />;

  const waText = tx('السلام عليكم، أرغب بفتح حساب عميل في بوابة فحم النخلة.');

  return (
    <>
      <Helmet>
        <title>{tx("بوابة العملاء — دخول | فحم النخلة")}</title>
        <meta name="description" content={tx("بوابة عملاء فحم النخلة: سجّل الدخول لإدارة طلباتك وشحناتك وفواتيرك.")} />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <main
        dir={isArabicUi() ? 'rtl' : 'ltr'}
        className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10"
        style={{ background: 'radial-gradient(circle at 20% 10%, hsl(var(--gold) / 0.12), transparent 55%), radial-gradient(circle at 85% 90%, hsl(var(--palm-deep) / 0.08), transparent 60%), hsl(var(--background))' }}
      >
        <Link to="/" className="absolute start-4 top-4 inline-flex items-center gap-1.5 text-xs text-muted-foreground transition hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden />{' '}{tx("العودة للرئيسية")}</Link>

        <div className="w-full max-w-md overflow-hidden rounded-2xl border border-border bg-card shadow-luxe">
          <div className="bg-surface-2 px-6 py-6 text-center">
            <BrandLogo alt={tx("فحم النخلة")} className="mx-auto h-16 w-16 object-contain" />
            <h1 className="mt-2 text-2xl">{tx("بوابة العملاء")}</h1>
            <p className="mt-1 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
              <Shield className="h-3.5 w-3.5 text-gold-ink" aria-hidden />{' '}{tx("دخول آمن لإدارة طلباتك وشحناتك وفواتيرك")}</p>
          </div>

          <div className="p-6">
            <UsernameLoginForm isAr={isArabicUi()} onSuccess={() => navigate(from, { replace: true })} submitLabel={tx("دخول إلى البوابة")} />

            <div className="mt-6 rounded-lg border border-dashed border-gold/50 bg-surface p-4 text-center text-sm">
              <p className="font-semibold">{tx("ليس لديك حساب؟")}</p>
              <p className="mt-1 text-xs text-muted-foreground">{tx("يتم إنشاء حسابات العملاء من قبل الإدارة. تواصل معنا وسنفتح لك حساباً.")}</p>
              {WHATSAPP_NUMBER ? (
                <a
                  href={waLink(waText)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-2 rounded-md bg-whatsapp px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-whatsapp-hover"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden />{' '}{tx("طلب فتح حساب عبر واتساب")}</a>
              ) : (
                <Link
                  to="/contact"
                  className="mt-3 inline-flex items-center gap-2 rounded-md bg-gold-ink px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden />{' '}{tx("طلب فتح حساب عبر نموذج التواصل")}</Link>
              )}
            </div>

            <p className="mt-4 text-center text-[11px] text-muted-foreground">{tx("نسيت كلمة المرور؟ تواصل مع الإدارة لإعادة تعيينها.")}</p>
          </div>
        </div>
      </main>
    </>
  );
}
