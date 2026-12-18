import { useTranslation } from 'react-i18next';
import { SectionHeader, SectionLead } from './primitives';
import { BrandIcon } from '@/components/brand/BrandIcon';
import type { BrandIconName } from '@/lib/brandTokens';
import { headlineSpecs, type Spec } from '@/data/specs';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

const ICONS: Record<Spec['key'], BrandIconName> = {
  carbon: 'charcoalPiece',
  moisture: 'labFlask',
  burn: 'flame',
  ash: 'qualityShield',
};

/**
 * Specs — "مواصفات تُقاس.. لا تُقال"
 * Numbers come from one data source (src/data/specs.ts) and render LTR in <bdi>
 * so "< 8%" never flips to "8%>" in Arabic.
 */
export function QualityLabSection() {
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');

  return (
    <section className="relative bg-background overflow-hidden">
      <div className="container grid grid-cols-12 gap-10 lg:gap-16 items-center" dir={isAr ? 'rtl' : 'ltr'}>
        <div className="col-span-12 lg:col-span-5 space-y-6">
          <SectionHeader eyebrow={isAr ? 'الجودة' : 'Quality'} size="md">
            {isAr ? (
              <>مواصفات تُقاس<br /><span className="text-gold-ink">لا تُقال</span></>
            ) : (
              <>Measured,<br /><span className="italic text-gold-ink">not promised</span></>
            )}
          </SectionHeader>
          <SectionLead>
            {isAr
              ? 'نفرز كل دفعة بالمقاس ونفحص رطوبتها ورمادها قبل التعبئة. اطلب بطاقة مواصفات الدفعة مع طلبك.'
              : 'Every batch is sized and checked for moisture and ash before packing. Ask for the batch spec sheet with your order.'}
          </SectionLead>
          <Link to="/quality" className="inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-gold-ink hover:underline underline-offset-4">
            {isAr ? 'تفاصيل الجودة' : 'Quality details'} <ArrowUpRight className="h-4 w-4 rtl:-scale-x-100" />
          </Link>
        </div>

        <div className="col-span-12 lg:col-span-7">
          <div className="grid grid-cols-2 border-t border-s border-border">
            {headlineSpecs.map((s) => (
              <div key={s.key} className="border-b border-e border-border p-6 lg:p-8">
                <BrandIcon name={ICONS[s.key]} size={30} color="hsl(var(--gold-ink))" />
                <div className="mt-5 font-display text-4xl lg:text-5xl font-semibold text-foreground">
                  <bdi dir="ltr" className="tabular-nums">{s.value}</bdi>
                </div>
                <div className="mt-2 text-[15px] font-semibold text-foreground">{isAr ? s.labelAr : s.labelEn}</div>
                <div className="text-sm text-muted-foreground">{isAr ? s.noteAr : s.noteEn}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default QualityLabSection;
