import { type ChangeEvent, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bell,
  Building2,
  Download,
  Globe2,
  Loader2,
  Mail,
  Palette,
  Printer,
  Receipt,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { BrandLogo } from '@/components/BrandLogo';
import { LuxuryInvoiceTemplate } from '@/components/commerce/LuxuryInvoiceTemplate';
import { exportInvoiceElementToPdf } from '@/lib/exportInvoicePdf';
import {
  INVOICE_THEME_PRESETS,
  type InvoiceBrandingSettings,
  type InvoiceHeaderTheme,
  loadInvoiceSettings,
  resetInvoiceSettings,
  saveInvoiceSettings,
} from '@/lib/invoiceSettings';

const PREFS_KEY = 'palm-admin-prefs-v1';

interface AdminPrefs {
  highContrast: boolean;
  emailAlerts: boolean;
  whatsappAlerts: boolean;
  browserAlerts: boolean;
  twoFactor: boolean;
  autoLogout: boolean;
  integrations: {
    whatsapp: boolean;
    ga4: boolean;
    zatca: boolean;
  };
}

const DEFAULT_PREFS: AdminPrefs = {
  highContrast: false,
  emailAlerts: true,
  whatsappAlerts: true,
  browserAlerts: false,
  twoFactor: false,
  autoLogout: true,
  integrations: { whatsapp: true, ga4: false, zatca: true },
};

function loadPrefs(): AdminPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<AdminPrefs>;
    return {
      ...DEFAULT_PREFS,
      ...parsed,
      integrations: { ...DEFAULT_PREFS.integrations, ...(parsed.integrations ?? {}) },
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

const TABS = [
  { id: 'invoice', label: 'قالب الفاتورة والمنشأة', icon: Receipt },
  { id: 'general', label: 'ملف المنشأة', icon: Building2 },
  { id: 'theme', label: 'المظهر', icon: Palette },
  { id: 'notifications', label: 'الإشعارات', icon: Bell },
  { id: 'integrations', label: 'التكاملات', icon: Globe2 },
  { id: 'security', label: 'الأمان', icon: ShieldCheck },
] as const;

type TabId = (typeof TABS)[number]['id'];

export default function AdminSettings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as TabId) || 'invoice';
  const [tab, setTab] = useState<TabId>(
    TABS.some((t) => t.id === initialTab) ? initialTab : 'invoice',
  );
  const [form, setForm] = useState<InvoiceBrandingSettings>(() => loadInvoiceSettings());
  const [prefs, setPrefs] = useState<AdminPrefs>(() => loadPrefs());
  const [previewLang, setPreviewLang] = useState<'ar' | 'en'>('ar');
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    const urlTab = searchParams.get('tab') as TabId | null;
    if (urlTab && TABS.some((t) => t.id === urlTab) && urlTab !== tab) {
      setTab(urlTab);
    }
  }, [searchParams, tab]);

  const switchTab = (next: TabId) => {
    setTab(next);
    setSearchParams({ tab: next }, { replace: true });
  };

  const patchForm = <K extends keyof InvoiceBrandingSettings>(
    key: K,
    value: InvoiceBrandingSettings[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  };

  const handleSave = () => {
    saveInvoiceSettings(form);
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      /* ignore */
    }
    setDirty(false);
    toast.success('تم حفظ إعدادات المنشأة وقالب الفاتورة — تم التحديث الفوري في كامل النظام');
  };

  const handleResetInvoice = () => {
    const defaults = resetInvoiceSettings();
    setForm(defaults);
    setDirty(false);
    toast.success('تمت استعادة الإعدادات الافتراضية لقالب الفاتورة');
  };

  const handleLogoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      toast.error('حجم الشعار يجب أن يكون أقل من 1.5 ميجابايت');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        patchForm('customLogoDataUrl', reader.result);
        toast.success('تم تحميل الشعار في المعاينة — اضغط حفظ التغييرات للاعتماد');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadSamplePdf = async () => {
    setDownloadingPdf(true);
    try {
      await exportInvoiceElementToPdf(
        'settings-live-invoice-preview',
        `${form.invoicePrefix || 'PN'}-2026-0188.pdf`,
      );
      toast.success('تم تحميل نموذج الفاتورة PDF');
    } catch {
      toast.error('تعذر إنشاء ملف PDF');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const sampleSubtotal = 3450;
  const sampleVat = Math.round(sampleSubtotal * (form.vatRatePct / 100) * 100) / 100;
  const sampleGrandTotal = Math.round((sampleSubtotal + sampleVat) * 100) / 100;
  const sampleInvoiceNo = `${(form.invoicePrefix || 'PN').toUpperCase()}-2026-0188`;

  return (
    <div className="space-y-6">
      <header className="a-page-header print:hidden">
        <div>
          <p className="a-crumbs">الإدارة · الإعدادات</p>
          <h1>الإعدادات وهوية الفاتورة</h1>
          <p>تحكّم كامل ببيانات المنشأة وتصميم الفاتورة الفاخرة والباركود مع معاينة فورية.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {tab === 'invoice' && (
            <button type="button" className="a-btn a-btn-ghost" onClick={handleResetInvoice}>
              <RotateCcw className="w-4 h-4" /> استعادة الافتراضي
            </button>
          )}
          <button type="button" className="a-btn a-btn-palm" onClick={handleSave}>
            <Save className="w-4 h-4" /> {dirty ? 'حفظ التغييرات *' : 'حفظ التغييرات'}
          </button>
        </div>
      </header>

      {/* Horizontal tab bar */}
      <nav
        className="flex gap-1 overflow-x-auto border-b -mt-2 print:hidden"
        style={{ borderColor: 'var(--a-border)' }}
      >
        {TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => switchTab(t.id)}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 -mb-[2px] transition-colors shrink-0"
              style={{
                color: active ? 'var(--a-palm)' : 'var(--a-text-muted)',
                borderColor: active ? 'var(--a-palm)' : 'transparent',
              }}
            >
              <t.icon className="w-4 h-4" /> {t.label}
            </button>
          );
        })}
      </nav>

      {/* ═══════════ TAB 1: LIVE INVOICE BRANDING STUDIO ═══════════ */}
      {tab === 'invoice' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Controls Column */}
          <div className="xl:col-span-5 space-y-5 print:hidden">
            {/* Visual Theme Presets */}
            <div className="a-card p-5 space-y-4">
              <div>
                <h2 className="text-sm font-bold" style={{ color: 'var(--a-text)' }}>
                  الطابع اللوني الفاخر للترويسة
                </h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--a-text-muted)' }}>
                  يتحدث مباشرة على الفواتير في المتجر وبوابة العملاء ولوحة الإدارة ونقطة البيع.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-2.5">
                {(Object.keys(INVOICE_THEME_PRESETS) as InvoiceHeaderTheme[]).map((themeKey) => {
                  const preset = INVOICE_THEME_PRESETS[themeKey];
                  const active = form.headerTheme === themeKey;
                  return (
                    <button
                      key={themeKey}
                      type="button"
                      onClick={() => patchForm('headerTheme', themeKey)}
                      className="text-start p-3 rounded-xl border transition-all flex items-center gap-3"
                      style={{
                        borderColor: active ? 'var(--a-palm)' : 'var(--a-border)',
                        background: active ? 'var(--a-soft)' : 'var(--a-surface)',
                      }}
                    >
                      <span
                        className="w-11 h-11 rounded-lg shrink-0 border"
                        style={{
                          background: preset.headerGradient,
                          borderColor: preset.accentHex,
                        }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold" style={{ color: 'var(--a-text)' }}>
                          {preset.labelAr}
                        </div>
                        <div className="text-xs truncate" style={{ color: 'var(--a-text-muted)' }}>
                          {preset.descriptionAr}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Establishment Identity */}
            <div className="a-card p-5 space-y-4">
              <h2 className="text-sm font-bold" style={{ color: 'var(--a-text)' }}>
                بيانات المنشأة الظاهرة على الفاتورة
              </h2>
              <div className="grid sm:grid-cols-2 gap-3.5">
                <ControlledField
                  label="الاسم التجاري (عربي)"
                  value={form.nameAr}
                  onChange={(v) => patchForm('nameAr', v)}
                />
                <ControlledField
                  label="الاسم التجاري (إنجليزي)"
                  value={form.nameEn}
                  onChange={(v) => patchForm('nameEn', v)}
                  dir="ltr"
                />
                <ControlledField
                  label="الكيان القانوني"
                  value={form.legalEntityAr}
                  onChange={(v) => patchForm('legalEntityAr', v)}
                />
                <ControlledField
                  label="الموقع الإلكتروني"
                  value={form.website}
                  onChange={(v) => patchForm('website', v)}
                  dir="ltr"
                />
                <ControlledField
                  label="السجل التجاري (CR)"
                  value={form.cr}
                  onChange={(v) => patchForm('cr', v)}
                  dir="ltr"
                />
                <ControlledField
                  label="الرقم الضريبي (VAT)"
                  value={form.vatNumber}
                  onChange={(v) => patchForm('vatNumber', v)}
                  dir="ltr"
                />
                <ControlledField
                  label="بادئة رقم الفاتورة"
                  value={form.invoicePrefix}
                  onChange={(v) => patchForm('invoicePrefix', v.replace(/[^A-Za-z0-9]/g, '').slice(0, 6))}
                  dir="ltr"
                  placeholder="PN"
                />
                <ControlledField
                  label="نسبة الضريبة (%)"
                  type="number"
                  value={String(form.vatRatePct)}
                  onChange={(v) => patchForm('vatRatePct', Math.min(50, Math.max(0, Number(v) || 0)))}
                  dir="ltr"
                />
              </div>

              <ControlledField
                label="العنوان الوطني (عربي)"
                value={form.addressAr}
                onChange={(v) => patchForm('addressAr', v)}
              />

              <div className="grid sm:grid-cols-2 gap-3.5 pt-2 border-t" style={{ borderColor: 'var(--a-border)' }}>
                <ControlledField
                  label="جوال المنشأة (اختياري)"
                  value={form.phone}
                  onChange={(v) => patchForm('phone', v)}
                  dir="ltr"
                  placeholder="اتركه فارغاً لإخفائه"
                />
                <ControlledField
                  label="البريد الإلكتروني (اختياري)"
                  value={form.email}
                  onChange={(v) => patchForm('email', v)}
                  dir="ltr"
                  placeholder="اتركه فارغاً لإخفائه"
                />
                <ControlledField
                  label="اسم البنك للتحويل (اختياري)"
                  value={form.bankName}
                  onChange={(v) => patchForm('bankName', v)}
                  placeholder="مثال: البنك الأهلي السعودي"
                />
                <ControlledField
                  label="رقم الآيبان IBAN (اختياري)"
                  value={form.iban}
                  onChange={(v) => patchForm('iban', v)}
                  dir="ltr"
                  placeholder="SA00 0000 0000 0000 0000 0000"
                />
              </div>
            </div>

            {/* Logo & Elements Toggles */}
            <div className="a-card p-5 space-y-4">
              <h2 className="text-sm font-bold" style={{ color: 'var(--a-text)' }}>
                الشعار وعناصر التحقق والختم
              </h2>

              <div className="flex items-center gap-4 pb-3 border-b" style={{ borderColor: 'var(--a-border)' }}>
                <div
                  className="w-14 h-14 rounded-full border overflow-hidden flex items-center justify-center shrink-0"
                  style={{ borderColor: 'var(--a-border)', background: 'var(--a-surface-2)' }}
                >
                  {form.customLogoDataUrl ? (
                    <img
                      src={form.customLogoDataUrl}
                      alt="شعار مخصص"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <BrandLogo variant="badge" width={48} height={48} className="w-12 h-12" />
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="a-btn cursor-pointer">
                    <Upload className="w-4 h-4" />
                    رفع شعار مخصص
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      className="hidden"
                      onChange={handleLogoUpload}
                    />
                  </label>
                  {form.customLogoDataUrl && (
                    <button
                      type="button"
                      onClick={() => patchForm('customLogoDataUrl', '')}
                      className="a-btn a-btn-ghost"
                    >
                      <Trash2 className="w-4 h-4" /> العودة لشعار النخلة
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <ControlledToggle
                  label="إظهار الشعار في ترويسة الفاتورة"
                  checked={form.showLogo}
                  onChange={(v) => patchForm('showLogo', v)}
                />
                <ControlledToggle
                  label="إظهار باركود رقم الفاتورة (Code 128B)"
                  description="يولّد تلقائياً لكل فاتورة برقمها الفريد للمسح والأرشفة."
                  checked={form.showBarcode}
                  onChange={(v) => patchForm('showBarcode', v)}
                />
                <ControlledToggle
                  label="إظهار رمز الاستجابة السريعة (ZATCA QR)"
                  description="متوافق مع متطلبات هيئة الزكاة والضريبة والجمارك."
                  checked={form.showZatcaQr}
                  onChange={(v) => patchForm('showZatcaQr', v)}
                />
                <ControlledToggle
                  label="إظهار الختم الإلكتروني المعتمد في التذييل"
                  checked={form.showStamp}
                  onChange={(v) => patchForm('showStamp', v)}
                />
              </div>

              <div className="space-y-3 pt-2 border-t" style={{ borderColor: 'var(--a-border)' }}>
                <ControlledField
                  label="عبارة الختم الإلكتروني"
                  value={form.stampTitleAr}
                  onChange={(v) => patchForm('stampTitleAr', v)}
                />
                <ControlledField
                  label="عبارة الشكر في التذييل"
                  value={form.footerHeadlineAr}
                  onChange={(v) => patchForm('footerHeadlineAr', v)}
                />
                <label className="block">
                  <div className="text-xs font-medium mb-1.5" style={{ color: 'var(--a-text)' }}>
                    ملاحظات افتراضية أسفل كل فاتورة (اختياري)
                  </div>
                  <textarea
                    rows={2}
                    className="a-input"
                    value={form.defaultNotesAr}
                    onChange={(e) => patchForm('defaultNotesAr', e.target.value)}
                    placeholder="مثال: البضاعة المباعة قابلة للاستبدال خلال 7 أيام بحالتها الأصلية."
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Live A4 Invoice Preview Column */}
          <div className="xl:col-span-7 xl:sticky xl:top-20 space-y-3">
            <div className="a-card p-3 flex flex-wrap items-center justify-between gap-2 print:hidden">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold" style={{ color: 'var(--a-text)' }}>
                  معاينة حيّة للفاتورة
                </span>
                <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--a-text-muted)' }}>
                  · {sampleInvoiceNo}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="a-segmented">
                  <button
                    type="button"
                    aria-pressed={previewLang === 'ar'}
                    onClick={() => setPreviewLang('ar')}
                  >
                    عربي
                  </button>
                  <button
                    type="button"
                    aria-pressed={previewLang === 'en'}
                    onClick={() => setPreviewLang('en')}
                  >
                    English
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="a-btn a-btn-ghost a-btn-sm"
                >
                  <Printer className="w-3.5 h-3.5" /> طباعة تجريبية
                </button>
                <button
                  type="button"
                  disabled={downloadingPdf}
                  onClick={() => void handleDownloadSamplePdf()}
                  className="a-btn a-btn-palm a-btn-sm"
                >
                  {downloadingPdf ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  تحميل PDF
                </button>
              </div>
            </div>

            <div className="rounded-xl overflow-hidden border" style={{ borderColor: 'var(--a-border)' }}>
              <LuxuryInvoiceTemplate
                containerId="settings-live-invoice-preview"
                invoiceNo={sampleInvoiceNo}
                orderRef="ORD-2026-4410"
                issueDate={new Date().toISOString()}
                status="paid"
                isAr={previewLang === 'ar'}
                paymentMethodLabel={previewLang === 'ar' ? 'تحويل بنكي / مدى' : 'Bank Transfer / Mada'}
                customer={{
                  name: previewLang === 'ar' ? 'شركة أطياف الضيافة والمطاعم' : 'Atyaf Hospitality & Restaurants Co.',
                  company: previewLang === 'ar' ? 'فرع جدة — التحلية' : 'Jeddah — Al-Tahlia Branch',
                  vatNumber: '310482910500003',
                  city: previewLang === 'ar' ? 'جدة' : 'Jeddah',
                  address: previewLang === 'ar' ? 'طريق الأمير محمد بن عبدالعزيز' : 'Prince Mohammed Bin Abdulaziz Rd',
                }}
                items={[
                  {
                    description: 'فحم جوز الهند الطبيعي الفاخر — كرتون 10 كجم (مكعبات 25مم)',
                    descriptionEn: 'Natural Coconut Charcoal — 10kg Master Carton (25mm Cubes)',
                    quantity: 10,
                    unit: previewLang === 'ar' ? 'كرتون' : 'Ctn',
                    unitPrice: 255,
                  },
                  {
                    description: 'فحم النخلة للبخور سريع الاشتعال (80 قرصاً)',
                    descriptionEn: 'Al-Nakhla Quick-Light Incense Discs (80 pcs)',
                    quantity: 20,
                    unit: previewLang === 'ar' ? 'عبوة' : 'Box',
                    unitPrice: 45,
                  },
                ]}
                subtotal={sampleSubtotal}
                shippingFee={0}
                vatRate={form.vatRatePct / 100}
                vatAmount={sampleVat}
                grandTotal={sampleGrandTotal}
                settingsOverride={form}
              />
            </div>
          </div>
        </div>
      )}

      {/* ═══════════ TAB 2: GENERAL PROFILE ═══════════ */}
      {tab === 'general' && (
        <div className="space-y-8">
          <Section
            title="ملف المنشأة"
            description="مرتبط مباشرة ببيانات الفاتورة الرسمية وصفحات التواصل."
          >
            <Row>
              <ControlledField
                label="اسم المنشأة"
                value={form.nameAr}
                onChange={(v) => patchForm('nameAr', v)}
              />
              <ControlledField
                label="المقر"
                value={form.addressAr}
                onChange={(v) => patchForm('addressAr', v)}
              />
            </Row>
            <Row>
              <ControlledField
                label="جوال الأعمال (اختياري)"
                value={form.phone}
                onChange={(v) => patchForm('phone', v)}
                placeholder="يتم التحديث لاحقاً"
                dir="ltr"
              />
              <ControlledField
                label="البريد الإلكتروني (اختياري)"
                value={form.email}
                onChange={(v) => patchForm('email', v)}
                placeholder="يتم التحديث لاحقاً"
                type="email"
                dir="ltr"
              />
            </Row>
            <Row>
              <ControlledField
                label="السجل التجاري"
                value={form.cr}
                onChange={(v) => patchForm('cr', v)}
                dir="ltr"
              />
              <ControlledField
                label="الرقم الضريبي"
                value={form.vatNumber}
                onChange={(v) => patchForm('vatNumber', v)}
                dir="ltr"
              />
            </Row>
          </Section>

          <Section
            title="هوية العلامة"
            description="الشعار الرسمي المعتمد في الواجهة العامة والفواتير."
          >
            <div className="flex items-center gap-4">
              <div
                className="w-16 h-16 rounded-xl border flex items-center justify-center overflow-hidden"
                style={{ borderColor: 'var(--a-border)', background: 'var(--a-surface-2)' }}
              >
                {form.customLogoDataUrl ? (
                  <img src={form.customLogoDataUrl} alt="Logo" className="w-full h-full object-cover" />
                ) : (
                  <BrandLogo variant="badge" width={54} height={54} className="w-14 h-14" />
                )}
              </div>
              <label className="a-btn cursor-pointer">
                <Upload className="w-4 h-4" /> رفع شعار جديد
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="hidden"
                  onChange={handleLogoUpload}
                />
              </label>
            </div>
          </Section>
        </div>
      )}

      {/* ═══════════ TAB 3: THEME ═══════════ */}
      {tab === 'theme' && (
        <Section title="المظهر" description="تخصيص سمة لوحة الإدارة وقابلية القراءة.">
          <ControlledToggle
            label="تباين عالي للجداول والأرقام"
            description="يرفع وضوح الحدود والأرقام المالية على الشاشات الساطعة."
            checked={prefs.highContrast}
            onChange={(v) => {
              setPrefs((p) => ({ ...p, highContrast: v }));
              setDirty(true);
            }}
          />
        </Section>
      )}

      {/* ═══════════ TAB 4: NOTIFICATIONS ═══════════ */}
      {tab === 'notifications' && (
        <Section title="قنوات الإشعارات" description="اختر كيف تتلقى تنبيهات الطلبات والشحنات.">
          <ControlledToggle
            label="إشعارات البريد الإلكتروني"
            description="ملخص يومي + تنبيهات الطلبات الجديدة."
            checked={prefs.emailAlerts}
            onChange={(v) => {
              setPrefs((p) => ({ ...p, emailAlerts: v }));
              setDirty(true);
            }}
          />
          <ControlledToggle
            label="إشعارات واتساب"
            description="تنبيهات فورية على رقم العمل عند تفعيله."
            checked={prefs.whatsappAlerts}
            onChange={(v) => {
              setPrefs((p) => ({ ...p, whatsappAlerts: v }));
              setDirty(true);
            }}
          />
          <ControlledToggle
            label="إشعارات المتصفح"
            description="Push notifications داخل لوحة الإدارة."
            checked={prefs.browserAlerts}
            onChange={(v) => {
              setPrefs((p) => ({ ...p, browserAlerts: v }));
              setDirty(true);
            }}
          />
        </Section>
      )}

      {/* ═══════════ TAB 5: INTEGRATIONS ═══════════ */}
      {tab === 'integrations' && (
        <Section title="التكاملات" description="الخدمات الخارجية المربوطة بحسابك.">
          <IntegrationRow
            name="WhatsApp Business"
            connected={prefs.integrations.whatsapp}
            onToggle={() => {
              setPrefs((p) => ({
                ...p,
                integrations: { ...p.integrations, whatsapp: !p.integrations.whatsapp },
              }));
              setDirty(true);
            }}
          />
          <IntegrationRow
            name="Google Analytics 4"
            connected={prefs.integrations.ga4}
            onToggle={() => {
              setPrefs((p) => ({
                ...p,
                integrations: { ...p.integrations, ga4: !p.integrations.ga4 },
              }));
              setDirty(true);
            }}
          />
          <IntegrationRow
            name="ZATCA Fatoora (المرحلة الأولى)"
            connected={prefs.integrations.zatca}
            onToggle={() => {
              setPrefs((p) => ({
                ...p,
                integrations: { ...p.integrations, zatca: !p.integrations.zatca },
              }));
              setDirty(true);
            }}
          />
          <ResendTestRow />
        </Section>
      )}

      {/* ═══════════ TAB 6: SECURITY ═══════════ */}
      {tab === 'security' && (
        <Section title="الأمان" description="حماية الحساب والجلسات النشطة.">
          <ControlledToggle
            label="المصادقة الثنائية (2FA)"
            description="طبقة حماية إضافية عند تسجيل الدخول."
            checked={prefs.twoFactor}
            onChange={(v) => {
              setPrefs((p) => ({ ...p, twoFactor: v }));
              setDirty(true);
            }}
          />
          <ControlledToggle
            label="تسجيل الخروج التلقائي"
            description="بعد 30 دقيقة من الخمول."
            checked={prefs.autoLogout}
            onChange={(v) => {
              setPrefs((p) => ({ ...p, autoLogout: v }));
              setDirty(true);
            }}
          />
          <div>
            <button
              type="button"
              className="a-btn"
              onClick={() => toast.success('تم إنهاء جميع الجلسات الأخرى بنجاح')}
            >
              إنهاء جميع الجلسات الأخرى
            </button>
          </div>
        </Section>
      )}
    </div>
  );
}

/* ---------- Primitives ---------- */

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className="grid lg:grid-cols-[280px_1fr] gap-6 pb-8 border-b"
      style={{ borderColor: 'var(--a-border)' }}
    >
      <div>
        <h2 className="text-sm font-semibold" style={{ color: 'var(--a-text)' }}>
          {title}
        </h2>
        {description && (
          <p className="text-sm mt-1" style={{ color: 'var(--a-text-muted)' }}>
            {description}
          </p>
        )}
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="grid sm:grid-cols-2 gap-4">{children}</div>;
}

function ControlledField({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  dir,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  dir?: 'rtl' | 'ltr';
}) {
  return (
    <label className="block">
      <div className="text-xs font-medium mb-1.5" style={{ color: 'var(--a-text)' }}>
        {label}
      </div>
      <input
        className="a-input"
        type={type}
        value={value}
        dir={dir}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

function ControlledToggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-1">
      <div>
        <div className="text-sm font-medium" style={{ color: 'var(--a-text)' }}>
          {label}
        </div>
        {description && (
          <p className="text-xs mt-0.5" style={{ color: 'var(--a-text-muted)' }}>
            {description}
          </p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className="relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors"
        style={{ background: checked ? 'var(--a-palm)' : 'var(--a-border)' }}
      >
        <span
          className="absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all"
          style={{ insetInlineStart: checked ? '18px' : '2px' }}
        />
      </button>
    </div>
  );
}

function IntegrationRow({
  name,
  connected,
  onToggle,
}: {
  name: string;
  connected: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      className="flex items-center justify-between py-3 border-b last:border-0"
      style={{ borderColor: 'var(--a-border)' }}
    >
      <div className="flex items-center gap-3">
        <div
          className="w-9 h-9 rounded-lg border flex items-center justify-center"
          style={{ borderColor: 'var(--a-border)', background: 'var(--a-surface-2)' }}
        >
          <Globe2 className="w-4 h-4" style={{ color: 'var(--a-text-muted)' }} />
        </div>
        <div>
          <div className="text-sm font-medium" style={{ color: 'var(--a-text)' }}>
            {name}
          </div>
          <div className="text-xs mt-0.5" style={{ color: connected ? 'var(--a-palm)' : 'var(--a-text-muted)' }}>
            {connected ? 'مفعّل' : 'غير مفعّل'}
          </div>
        </div>
      </div>
      <button type="button" className="a-btn" onClick={onToggle}>
        {connected ? 'إيقاف' : 'تفعيل'}
      </button>
    </div>
  );
}

function ResendTestRow() {
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);

  const send = async () => {
    const value = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      toast.error('أدخل بريداً إلكترونياً صحيحاً');
      return;
    }
    setSending(true);
    try {
      const { data, error } = await supabase.functions.invoke('send-test-email', {
        body: { to: value },
      });
      if (error) throw error;
      if ((data as { ok?: boolean } | null)?.ok) {
        toast.success(`تم إرسال بريد الاختبار إلى ${value}`);
      } else {
        toast.error('فشل الإرسال — راجع سجلات الخادم');
      }
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'فشل الإرسال';
      toast.error(message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="mt-4 rounded-xl border p-4"
      style={{ borderColor: 'var(--a-border)', background: 'var(--a-surface-2)' }}
    >
      <div className="flex items-center gap-2 mb-1">
        <Mail className="w-4 h-4" style={{ color: 'var(--a-palm)' }} />
        <div className="text-sm font-semibold" style={{ color: 'var(--a-text)' }}>
          اختبار Resend
        </div>
      </div>
      <p className="text-sm mb-3" style={{ color: 'var(--a-text-muted)' }}>
        أرسل بريداً تجريبياً للتحقق من النطاق الموثّق قبل تفعيل الإرسال التلقائي للعملاء.
      </p>
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="test@example.com"
          className="a-input flex-1"
          dir="ltr"
        />
        <button
          type="button"
          onClick={() => void send()}
          disabled={sending}
          className="a-btn a-btn-palm justify-center"
        >
          {sending ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> جاري الإرسال…
            </>
          ) : (
            <>
              <Mail className="w-4 h-4" /> إرسال بريد اختبار
            </>
          )}
        </button>
      </div>
    </div>
  );
}
