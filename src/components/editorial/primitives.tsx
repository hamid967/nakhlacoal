import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import type { ReactNode } from 'react';

/**
 * Editorial primitives — تُستعمل عبر كل أقسام الواجهة الرئيسية.
 * مرتبطة بخطة التصميم: docs/DESIGN_PLAN.md (Emerald Prestige × Bold Editorial × Broken Grid)
 */

/** شارة علوية — ذهبي آمن التباين (gold-ink على الفاتح، gold على الداكن) */
export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <span className="eyebrow inline-flex items-center gap-3">
      <span aria-hidden className="h-px w-8 bg-current opacity-60" />
      {children}
    </span>
  );
}

/** رقم زخرفي خافت خلف المحتوى (زخرفة فقط) */
export function BigNumber({ n }: { n: string }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none select-none font-display text-gold/[0.07] leading-none"
      style={{ fontSize: 'clamp(120px, 18vw, 260px)' }}
    >
      {n}
    </div>
  );
}

/** زر CTA أساسي — ذهبي معدني بلمعة عند المرور */
export function GoldCTA({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="btn-gold group">
      {children}
      <ArrowUpRight aria-hidden className="h-4 w-4 transition-transform duration-300 rtl:-scale-x-100 group-hover:-translate-y-0.5" />
    </Link>
  );
}

/** زر CTA ثانوي — حد ذهبي رفيع ونص مقروء على الخلفيتين */
export function GhostCTA({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="btn-ghost-gold">
      {children}
    </Link>
  );
}

/** عنوان قسم: شارة + عنوان h2 واحد (بلا سطور شبحية أو مائلة) */
export function SectionHeader({
  eyebrow,
  children,
  size = 'md',
  dir,
}: {
  eyebrow?: ReactNode;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  dir?: 'ltr' | 'rtl';
}) {
  const sizes: Record<string, string> = {
    sm: 'clamp(28px, 3vw, 40px)',
    md: 'clamp(30px, 3.6vw, 52px)',
    lg: 'clamp(34px, 4.4vw, 64px)',
    xl: 'clamp(38px, 5.4vw, 80px)',
  };
  return (
    <div className="space-y-5" dir={dir}>
      {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
      <h2 className="font-display text-foreground" style={{ fontSize: sizes[size] }}>
        {children}
      </h2>
    </div>
  );
}

/** فقرة توضيحية موحّدة تلي عنوان القسم — قياس ونمط ثابت عبر كل الأقسام */
export function SectionLead({
  children,
  tone = 'light',
  className = '',
}: {
  children: ReactNode;
  tone?: 'light' | 'dark';
  className?: string;
}) {
  const color = tone === 'dark' ? 'text-dark-muted' : 'text-muted-foreground';
  return (
    <p className={`${color} text-base lg:text-lg leading-relaxed max-w-xl ${className}`}>
      {children}
    </p>
  );
}

/** بطاقة إحصائية — تُستعمل في Quality lab */
export function StatCard({
  value,
  label,
  icon,
}: {
  value: string;
  label: string;
  icon?: ReactNode;
}) {
  return (
    <div className="group relative border-t border-gold/40 pt-brand-md transition-[transform,border-color] duration-base ease-brand hover:-translate-y-0.5 hover:border-gold">
      <span aria-hidden className="absolute -top-px start-0 h-px w-0 bg-gold transition-[width] duration-slow ease-brand-in group-hover:w-16" />
      {icon ? <div className="mb-brand-sm text-gold-ink transition-colors duration-base ease-brand group-hover:text-gold-hi">{icon}</div> : null}
      <div className="font-display text-4xl lg:text-5xl text-foreground tabular-nums" dir="ltr">{value}</div>
      <div className="mt-brand-sm text-sm text-muted-foreground">{label}</div>
    </div>
  );
}

/** بطاقة خطوة عملية — Craft Process */
export function ProcessStepCard({
  n,
  title,
  description,
  icon,
}: {
  n: string;
  title: string;
  description: string;
  icon?: ReactNode;
}) {
  return (
    <div className="relative border-t border-gold/30 pt-8 space-y-3">
      <div className="flex items-center justify-between">
        <div className="font-editorial-bold text-gold-ink text-5xl">{n}</div>
        {icon ? <div className="text-gold/80">{icon}</div> : null}
      </div>
      <h3 className="font-editorial-bold text-2xl text-dark-foreground">{title}</h3>
      <p className="text-dark-muted text-sm leading-relaxed">{description}</p>
    </div>
  );
}

/** بطاقة ميزة — أيقونة + عنوان قصير */
export function FeatureCard({
  icon,
  title,
}: {
  icon: ReactNode;
  title: string;
}) {
  return (
    <div className="flex flex-col items-start gap-4 border-t border-gold/30 pt-6">
      {icon}
      <p className="font-editorial-bold text-2xl text-dark-foreground">{title}</p>
    </div>
  );
}
