import { useState } from 'react';
import { BadgeCheck, Printer, MessageCircle, ShieldCheck, FlaskConical, Globe2, Building2, X } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';

type CertCategory = 'all' | 'quality' | 'export' | 'commercial';

type CertificateDoc = {
  id: string;
  code: string;
  title: string;
  titleEn: string;
  category: Exclude<CertCategory, 'all'>;
  issuer: string;
  validUntil: string;
  summary: string;
  highlights: string[];
};

const CERTIFICATES: CertificateDoc[] = [
  {
    id: 'lab-coconut',
    code: 'PC-LAB-2026-01',
    title: 'شهادة التحليل المختبري — فحم جوز الهند الطبيعي 100%',
    titleEn: 'Laboratory Analysis Certificate — 100% Coconut Shell Charcoal',
    category: 'quality',
    issuer: 'مختبرات الجودة والمعايرة الصناعية — جدة',
    validUntil: '2027-12-31',
    summary: 'تؤكد خلو المنتج من المواد الكيميائية والروائح الدخيلة ونسبة رماد أقل من 2% وكربون ثابت 88%.',
    highlights: [
      'الكربون الثابت: 88% ± 1.5%',
      'نسبة الرماد الأبيض: أقل من 2.0%',
      'الرطوبة: أقل من 5.0%',
      'القيمة الحرارية: +650°C — احتراق مستقر +120 دقيقة',
    ],
  },
  {
    id: 'msds-safety',
    code: 'PC-MSDS-2026-04',
    title: 'شهادة السلامة الكيميائية (MSDS) والشحن البحري',
    titleEn: 'Material Safety Data Sheet (MSDS) & Non-DG Maritime Compliance',
    category: 'export',
    issuer: 'إدارة السلامة والتصدير — شركة فحم النخلة',
    validUntil: '2027-12-31',
    summary: 'معتمدة لشحن الحاويات البحرية والبرية ومطابقة لاشتراطات اختبار الاشتعال الذاتي (SHT).',
    highlights: [
      'اجتياز اختبار الاشتعال الذاتي (Self-Heating Test)',
      'تغليف مزدوج مقاوم للرطوبة داخل كراتين تصدير 10 كجم',
      'صالح للتخليص الجمركي بدول الخليج وأوروبا وأمريكا',
    ],
  },
  {
    id: 'origin-sa',
    code: 'PC-COO-2026-08',
    title: 'نموذج شهادة المنشأ السعودية للتصدير',
    titleEn: 'Saudi Chamber Certificate of Origin Specification',
    category: 'export',
    issuer: 'الغرفة التجارية الصناعية بجدة',
    validUntil: 'تصدر لكل شحنة',
    summary: 'تُصدر مصدّقة لكل طلب تصدير أو حاوية (20 أو 40 قدم) مع الفاتورة التجارية وقائمة التعبئة.',
    highlights: [
      'الرمز الجمركي الموحد (HS Code): 4402.90',
      'إصدار خلال 24 ساعة عمل بعد تأكيد الشحنة',
      'متوفرة بنسخة إلكترونية ومصدّقة ورقياً',
    ],
  },
  {
    id: 'cr-vat',
    code: 'SA-CR-7011423162',
    title: 'شهادة السجل التجاري وتسجيل ضريبة القيمة المضافة',
    titleEn: 'Commercial Registration & ZATCA VAT Registration',
    category: 'commercial',
    issuer: 'وزارة التجارة وهيئة الزكاة والضريبة والجمارك (ZATCA)',
    validUntil: 'سارية ومحدّثة',
    summary: 'البيانات النظامية الرسمية لشركة فحم النخلة المعتمدة للتعاقد مع المطاعم والفنادق والموزعين.',
    highlights: [
      'رقم السجل التجاري (CR): 7011423162',
      'الرقم الضريبي (VAT): 314632743400003',
      'المقر الرئيسي: جدة — المملكة العربية السعودية',
    ],
  },
];

const CATEGORY_LABEL: Record<CertCategory, string> = {
  all: 'الكل',
  quality: 'الجودة والمختبر',
  export: 'التصدير والشحن',
  commercial: 'البيانات النظامية',
};

export default function PortalCertificates() {
  const [cat, setCat] = useState<CertCategory>('all');
  const [preview, setPreview] = useState<CertificateDoc | null>(null);

  const visible = CERTIFICATES.filter((c) => cat === 'all' || c.category === cat);

  const iconFor = (c: CertificateDoc['category']) => {
    if (c === 'quality') return FlaskConical;
    if (c === 'export') return Globe2;
    return Building2;
  };

  return (
    <div className="space-y-6 a-fade-up">
      <div className="a-page-header print:hidden">
        <div>
          <h1>الشهادات والمستندات المعتمدة</h1>
          <p>استعرض واطبع شهادات الجودة والتحليل المختبري والبيانات الضريبية أو اطلب نسخة مختومة للتصدير.</p>
        </div>
        <a
          href={`https://wa.me/966540060085?text=${encodeURIComponent('مرحباً فحم النخلة، أرغب بطلب نسخ رسمية مختومة من شهادات الجودة والتصدير.')}`}
          target="_blank"
          rel="noopener noreferrer"
          className="a-btn"
        >
          <MessageCircle className="w-4 h-4" />
          طلب ملف الشهادات الكامل
        </a>
      </div>

      <div className="a-segmented print:hidden">
        {(['all', 'quality', 'export', 'commercial'] as const).map((k) => (
          <button key={k} type="button" aria-pressed={cat === k} onClick={() => setCat(k)}>
            {CATEGORY_LABEL[k]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 print:hidden">
        {visible.map((doc) => {
          const Icon = iconFor(doc.category);
          return (
            <article key={doc.id} className="a-card a-card-hover p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{ background: 'var(--a-surface-2)', color: 'var(--a-palm)' }}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <div>
                      <div className="text-[11px] font-mono" style={{ color: 'var(--a-text-muted)' }}>
                        {doc.code}
                      </div>
                      <h2 className="font-semibold text-base leading-snug">{doc.title}</h2>
                    </div>
                  </div>
                  <span className="a-pill a-pill-green shrink-0">معتمد</span>
                </div>

                <p className="text-sm leading-relaxed" style={{ color: 'var(--a-text-muted)' }}>
                  {doc.summary}
                </p>

                <ul className="space-y-1 text-xs">
                  {doc.highlights.map((h) => (
                    <li key={h} className="flex items-center gap-1.5">
                      <BadgeCheck className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--a-palm)' }} />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t" style={{ borderColor: 'var(--a-border)' }}>
                <span className="text-xs" style={{ color: 'var(--a-text-muted)' }}>
                  الصلاحية: <strong>{doc.validUntil}</strong>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreview(doc)}
                    className="a-btn a-btn-sm"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    معاينة وطباعة
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Printable Official Certificate Sheet */}
      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-6 overflow-y-auto print:static print:bg-transparent print:p-0">
          <div
            className="a-card w-full max-w-2xl p-6 sm:p-8 space-y-5 my-auto print:border-0 print:shadow-none print:max-w-none"
            role="dialog"
            aria-modal="true"
            aria-label={preview.title}
          >
            <div className="flex items-start justify-between gap-3 border-b pb-4" style={{ borderColor: 'var(--a-border)' }}>
              <div className="flex items-center gap-3">
                <BrandLogo alt="فحم النخلة" className="w-12 h-12 rounded-xl object-contain" />
                <div>
                  <div className="text-xs font-semibold" style={{ color: 'var(--a-palm)' }}>
                    شركة فحم النخلة — مستند مواصفات معتمد
                  </div>
                  <h2 className="a-display text-lg mt-0.5">{preview.title}</h2>
                  <p className="text-xs" style={{ color: 'var(--a-text-muted)' }} dir="ltr">
                    {preview.titleEn}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="a-icon-btn print:hidden"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid sm:grid-cols-3 gap-3 text-xs p-3.5 rounded-xl" style={{ background: 'var(--a-surface-2)' }}>
              <div>
                <div style={{ color: 'var(--a-text-muted)' }}>المرجع</div>
                <div className="font-mono font-semibold mt-0.5">{preview.code}</div>
              </div>
              <div>
                <div style={{ color: 'var(--a-text-muted)' }}>الجهة المصدرة</div>
                <div className="font-semibold mt-0.5">{preview.issuer}</div>
              </div>
              <div>
                <div style={{ color: 'var(--a-text-muted)' }}>الصلاحية</div>
                <div className="font-semibold mt-0.5">{preview.validUntil}</div>
              </div>
            </div>

            <p className="text-sm leading-relaxed">{preview.summary}</p>

            <div className="rounded-xl border p-4 space-y-2" style={{ borderColor: 'var(--a-border)' }}>
              <div className="flex items-center gap-1.5 text-sm font-semibold">
                <ShieldCheck className="w-4 h-4" style={{ color: 'var(--a-palm)' }} />
                المواصفات والاعتمادات المسجّلة
              </div>
              <ul className="space-y-2 text-sm">
                {preview.highlights.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <BadgeCheck className="w-4 h-4 shrink-0" style={{ color: 'var(--a-palm)' }} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="text-xs pt-2 border-t flex flex-wrap justify-between gap-2" style={{ borderColor: 'var(--a-border)', color: 'var(--a-text-muted)' }}>
              <span>س.ت: 7011423162 · الرقم الضريبي: 314632743400003</span>
              <span>جدة، المملكة العربية السعودية · +966 54 006 0085</span>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2 print:hidden">
              <a
                href={`https://wa.me/966540060085?text=${encodeURIComponent(
                  `مرحباً فحم النخلة، أرغب بنسخة رسمية مختومة من: ${preview.title} (${preview.code})`,
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="a-btn a-btn-ghost"
              >
                <MessageCircle className="w-4 h-4" />
                طلب نسخة مختومة
              </a>
              <button type="button" onClick={() => window.print()} className="a-btn">
                <Printer className="w-4 h-4" />
                طباعة / حفظ PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
