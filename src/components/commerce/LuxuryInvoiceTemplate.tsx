import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { BrandLogo } from '@/components/BrandLogo';
import { InvoiceBarcode } from '@/components/commerce/InvoiceBarcode';
import { buildZatcaQr } from '@/lib/zatca';
import {
  INVOICE_THEME_PRESETS,
  type InvoiceBrandingSettings,
  useInvoiceSettings,
} from '@/lib/invoiceSettings';

export interface LuxuryInvoiceLine {
  description: string;
  descriptionEn?: string;
  quantity: number;
  unit?: string;
  unitPrice: number;
  lineTotal?: number;
}

export interface LuxuryInvoiceSeller {
  nameAr?: string;
  legalEntityAr?: string;
  nameEn?: string;
  cr?: string;
  vatNumber?: string;
  addressAr?: string;
  addressEn?: string;
  website?: string;
  phone?: string;
  email?: string;
  bankName?: string;
  iban?: string;
}

export interface LuxuryInvoiceCustomer {
  name?: string;
  company?: string;
  vatNumber?: string;
  crNumber?: string;
  phone?: string;
  email?: string;
  city?: string;
  address?: string;
}

export interface LuxuryInvoiceProps {
  invoiceNo: string;
  orderRef?: string;
  issueDate: string;
  dueDate?: string | null;
  status?: 'draft' | 'issued' | 'paid' | 'pending' | 'void';
  paymentMethodLabel?: string;
  isAr?: boolean;
  seller?: LuxuryInvoiceSeller;
  customer?: LuxuryInvoiceCustomer;
  items: LuxuryInvoiceLine[];
  subtotal: number;
  discount?: number;
  couponCode?: string;
  shippingFee?: number;
  vatRate?: number;
  vatAmount: number;
  grandTotal: number;
  qrPayload?: string | null;
  notes?: string | null;
  containerId?: string;
  /** Optional live override used inside the Admin Invoice Branding Studio */
  settingsOverride?: Partial<InvoiceBrandingSettings>;
}

const STATUS_LABELS: Record<
  NonNullable<LuxuryInvoiceProps['status']>,
  { ar: string; en: string; color: string }
> = {
  paid: { ar: 'مدفوعة', en: 'Paid', color: '#14532D' },
  issued: { ar: 'مُصدرة ومعتمدة', en: 'Issued', color: '#1E3A5F' },
  pending: { ar: 'بانتظار السداد', en: 'Pending Payment', color: '#854D0E' },
  draft: { ar: 'مسودة', en: 'Draft', color: '#4B5563' },
  void: { ar: 'ملغاة', en: 'Void', color: '#991B1B' },
};

/**
 * LuxuryInvoiceTemplate — museum-grade branded Saudi VAT invoice for Palm Charcoal.
 * Dynamically reflects Establishment & Invoice Branding settings configured in Admin Settings.
 */
export function LuxuryInvoiceTemplate({
  invoiceNo,
  orderRef,
  issueDate,
  dueDate,
  status = 'issued',
  paymentMethodLabel,
  isAr = true,
  seller,
  customer,
  items,
  subtotal,
  discount,
  couponCode,
  shippingFee,
  vatRate,
  vatAmount,
  grandTotal,
  qrPayload,
  notes,
  containerId = 'luxury-invoice-sheet',
  settingsOverride,
}: LuxuryInvoiceProps) {
  const savedSettings = useInvoiceSettings();
  const cfg: InvoiceBrandingSettings = settingsOverride
    ? { ...savedSettings, ...settingsOverride }
    : savedSettings;

  const theme = INVOICE_THEME_PRESETS[cfg.headerTheme] ?? INVOICE_THEME_PRESETS['obsidian-emerald'];
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const s = {
    nameAr: seller?.nameAr || cfg.nameAr,
    legalEntityAr: seller?.legalEntityAr || cfg.legalEntityAr,
    nameEn: seller?.nameEn || cfg.nameEn,
    cr: seller?.cr || cfg.cr,
    vatNumber: seller?.vatNumber || cfg.vatNumber,
    addressAr: seller?.addressAr || cfg.addressAr,
    addressEn: seller?.addressEn || cfg.addressEn,
    website: seller?.website || cfg.website,
    phone: (seller?.phone ?? cfg.phone).trim(),
    email: (seller?.email ?? cfg.email).trim(),
    bankName: (seller?.bankName ?? cfg.bankName).trim(),
    iban: (seller?.iban ?? cfg.iban).trim(),
  };

  useEffect(() => {
    if (!cfg.showZatcaQr) {
      setQrDataUrl('');
      return;
    }
    let active = true;
    const timestamp = (() => {
      const d = new Date(issueDate);
      return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
    })();
    const payload =
      qrPayload ||
      buildZatcaQr({
        sellerName: s.nameAr,
        vatNumber: s.vatNumber,
        timestamp,
        total: Number(grandTotal) || 0,
        vatAmount: Number(vatAmount) || 0,
      });

    QRCode.toDataURL(payload, {
      margin: 1,
      width: 156,
      color: { dark: '#0E1A15', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [cfg.showZatcaQr, qrPayload, s.nameAr, s.vatNumber, issueDate, grandTotal, vatAmount]);

  const fmt = (n: number) =>
    new Intl.NumberFormat(isAr ? 'ar-SA' : 'en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Math.round((Number(n) || 0) * 100) / 100);

  const formattedDate = (() => {
    const d = new Date(issueDate);
    if (Number.isNaN(d.getTime())) return issueDate;
    return d.toLocaleDateString(isAr ? 'ar-SA' : 'en-GB', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  })();

  const formattedDueDate = dueDate
    ? (() => {
        const d = new Date(dueDate);
        if (Number.isNaN(d.getTime())) return dueDate;
        return d.toLocaleDateString(isAr ? 'ar-SA' : 'en-GB', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        });
      })()
    : null;

  const statusMeta = STATUS_LABELS[status] ?? STATUS_LABELS.issued;
  const currency = isAr ? 'ر.س' : 'SAR';
  const effectiveVatRate = typeof vatRate === 'number' ? vatRate : cfg.vatRatePct / 100;
  const vatPct = Math.round(effectiveVatRate <= 1 ? effectiveVatRate * 100 : effectiveVatRate);
  const resolvedNotes = (notes ?? cfg.defaultNotesAr).trim();

  return (
    <div
      id={containerId}
      dir={isAr ? 'rtl' : 'ltr'}
      className="luxury-invoice-sheet bg-[#FCFBF7] text-[#17241E] p-3 sm:p-5 print:p-0 print:bg-white"
      style={{
        WebkitPrintColorAdjust: 'exact',
        printColorAdjust: 'exact',
      }}
    >
      {/* Architectural Double Gold Frame */}
      <div
        className="border-2 bg-white p-1.5 shadow-[0_24px_60px_-28px_rgba(14,26,21,0.35)] print:shadow-none"
        style={{ borderColor: theme.accentHex }}
      >
        <div className="border border-[#E6D7B6] bg-white overflow-hidden">
          {/* ═══════════ 1. LUXURY LETTERHEAD ═══════════ */}
          <header
            className="relative px-6 py-6 sm:px-8 sm:py-7 text-[#FBF8F0] border-b-[3px]"
            style={{
              background: theme.headerGradient,
              borderColor: theme.accentHex,
            }}
          >
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-[2px]"
              style={{
                background: `linear-gradient(90deg, transparent, ${theme.accentHex} 30%, ${theme.accentSoftHex} 50%, ${theme.accentHex} 70%, transparent)`,
              }}
            />

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
              {/* Brand Logo & Establishment Title */}
              <div className="flex items-center gap-4">
                {cfg.showLogo && (
                  <div
                    className="shrink-0 rounded-full p-1 shadow-lg"
                    style={{
                      background: `linear-gradient(135deg, ${theme.accentSoftHex}, ${theme.accentHex}, #8C6D2F)`,
                    }}
                  >
                    {cfg.customLogoDataUrl ? (
                      <img
                        src={cfg.customLogoDataUrl}
                        alt={s.nameAr}
                        className="h-16 w-16 sm:h-[70px] sm:w-[70px] rounded-full object-cover bg-white"
                      />
                    ) : (
                      <BrandLogo
                        variant="badge"
                        width={68}
                        height={68}
                        eager
                        alt={s.nameAr}
                        className="h-16 w-16 sm:h-[70px] sm:w-[70px] ring-0 shadow-none"
                      />
                    )}
                  </div>
                )}
                <div className="space-y-1">
                  <h1 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight text-[#FBF7EC] leading-tight">
                    {s.nameAr}
                  </h1>
                  <p
                    className="text-xs font-medium tracking-[0.14em] uppercase"
                    style={{ color: theme.accentSoftHex }}
                    dir="ltr"
                  >
                    {s.nameEn}
                  </p>
                  <p className="text-[11px] text-[#D2CEC0]/90">
                    {isAr
                      ? `س.ت ${s.cr} · الرقم الضريبي ${s.vatNumber} · ${s.website}`
                      : `CR ${s.cr} · VAT ${s.vatNumber} · ${s.website}`}
                  </p>
                </div>
              </div>

              {/* Invoice Title & Number Block */}
              <div className="sm:text-end space-y-1.5 border-t border-white/15 pt-4 sm:border-t-0 sm:pt-0">
                <div
                  className="text-[11px] font-semibold tracking-[0.22em] uppercase"
                  style={{ color: theme.accentSoftHex }}
                >
                  {isAr ? 'فاتورة ضريبية مبسطة' : 'SIMPLIFIED TAX INVOICE'}
                </div>
                <div className="text-[10px] tracking-[0.2em] text-[#CFC9B9] uppercase">
                  {isAr ? 'SIMPLIFIED TAX INVOICE · ZATCA' : 'فاتورة ضريبية معتمدة · ZATCA'}
                </div>
                <div
                  className="pt-1 font-mono text-lg sm:text-xl font-bold tracking-[0.1em] tabular-nums"
                  style={{ color: theme.accentSoftHex }}
                  dir="ltr"
                >
                  #{invoiceNo}
                </div>
                <div className="flex flex-wrap items-center sm:justify-end gap-x-2.5 gap-y-1 text-[11px] text-[#DED9CB]">
                  <span>
                    {isAr ? 'التاريخ:' : 'Date:'} {formattedDate}
                  </span>
                  <span aria-hidden="true" style={{ color: theme.accentHex }}>
                    ·
                  </span>
                  <span className="font-semibold" style={{ color: theme.accentSoftHex }}>
                    {isAr ? statusMeta.ar : statusMeta.en}
                  </span>
                </div>
              </div>
            </div>
          </header>

          {/* ═══════════ 2. ESTABLISHMENT & CUSTOMER IDENTITY GRID ═══════════ */}
          <div className="p-6 sm:p-8 space-y-7">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
              {/* Establishment / Seller Panel */}
              <section
                className="rounded-sm border border-[#E5DEC9] p-5 flex flex-col justify-between space-y-3"
                style={{ background: theme.surfaceHex }}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between border-b border-[#E7DFC8] pb-2">
                    <h2 className="text-xs font-bold tracking-[0.12em] text-[#7D6027]">
                      {isAr ? 'بيانات المنشأة (البائع)' : 'Establishment Details (Seller)'}
                    </h2>
                    <span className="text-[10px] font-medium text-[#8B7D65]">
                      {isAr ? 'المملكة العربية السعودية' : 'KSA'}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-[#2B352F]">
                    <p className="text-sm font-bold text-[#0F1E17]">{s.nameAr}</p>
                    <p className="text-[11px] text-[#5B635D]">
                      {isAr ? s.legalEntityAr : s.nameEn}
                    </p>

                    <dl className="pt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-xs">
                      <dt className="text-[#6F6A5D]">{isAr ? 'السجل التجاري:' : 'CR No.:'}</dt>
                      <dd className="font-mono font-semibold text-[#17241E] tabular-nums" dir="ltr">
                        {s.cr}
                      </dd>

                      <dt className="text-[#6F6A5D]">{isAr ? 'الرقم الضريبي:' : 'VAT No.:'}</dt>
                      <dd className="font-mono font-semibold text-[#17241E] tabular-nums" dir="ltr">
                        {s.vatNumber}
                      </dd>

                      <dt className="text-[#6F6A5D]">{isAr ? 'العنوان الوطني:' : 'Address:'}</dt>
                      <dd className="text-[#232F28] leading-relaxed">
                        {isAr ? s.addressAr : s.addressEn}
                      </dd>

                      <dt className="text-[#6F6A5D]">{isAr ? 'الموقع الإلكتروني:' : 'Website:'}</dt>
                      <dd className="font-mono text-[#232F28]" dir="ltr">
                        {s.website}
                      </dd>

                      {s.phone ? (
                        <>
                          <dt className="text-[#6F6A5D]">{isAr ? 'الهاتف:' : 'Phone:'}</dt>
                          <dd className="font-mono text-[#232F28] tabular-nums" dir="ltr">
                            {s.phone}
                          </dd>
                        </>
                      ) : null}

                      {s.email ? (
                        <>
                          <dt className="text-[#6F6A5D]">{isAr ? 'البريد:' : 'Email:'}</dt>
                          <dd className="font-mono text-[#232F28]" dir="ltr">
                            {s.email}
                          </dd>
                        </>
                      ) : null}
                    </dl>
                  </div>
                </div>
              </section>

              {/* Customer / Buyer Panel */}
              <section
                className="rounded-sm border border-[#E5DEC9] p-5 flex flex-col justify-between space-y-3"
                style={{ background: theme.surfaceHex }}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between border-b border-[#E7DFC8] pb-2">
                    <h2 className="text-xs font-bold tracking-[0.12em] text-[#7D6027]">
                      {isAr ? 'بيانات العميل (المشتري)' : 'Customer Details (Billed To)'}
                    </h2>
                    {orderRef ? (
                      <span className="font-mono text-[10px] text-[#6F6A5D] tabular-nums" dir="ltr">
                        {isAr ? `طلب ${orderRef}` : `Order ${orderRef}`}
                      </span>
                    ) : null}
                  </div>

                  <div className="space-y-1.5 text-xs text-[#2B352F]">
                    <p className="text-sm font-bold text-[#0F1E17]">
                      {customer?.name ||
                        customer?.company ||
                        (isAr ? 'عميل نقدي / متجر إلكتروني' : 'Valued Customer')}
                    </p>
                    {customer?.company && customer.name && customer.company !== customer.name ? (
                      <p className="text-[11px] font-medium text-[#5B635D]">{customer.company}</p>
                    ) : null}

                    <dl className="pt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-xs">
                      {customer?.phone ? (
                        <>
                          <dt className="text-[#6F6A5D]">{isAr ? 'جوال العميل:' : 'Phone:'}</dt>
                          <dd className="font-mono font-medium text-[#17241E] tabular-nums" dir="ltr">
                            {customer.phone}
                          </dd>
                        </>
                      ) : null}

                      {customer?.vatNumber ? (
                        <>
                          <dt className="text-[#6F6A5D]">{isAr ? 'الرقم الضريبي / س.ت:' : 'VAT / CR:'}</dt>
                          <dd className="font-mono font-medium text-[#17241E] tabular-nums" dir="ltr">
                            {customer.vatNumber}
                          </dd>
                        </>
                      ) : null}

                      {customer?.city || customer?.address ? (
                        <>
                          <dt className="text-[#6F6A5D]">{isAr ? 'العنوان:' : 'Address:'}</dt>
                          <dd className="text-[#232F28] leading-relaxed">
                            {[customer?.city, customer?.address].filter(Boolean).join(' — ')}
                          </dd>
                        </>
                      ) : null}

                      {paymentMethodLabel ? (
                        <>
                          <dt className="text-[#6F6A5D]">{isAr ? 'طريقة الدفع:' : 'Payment:'}</dt>
                          <dd className="font-medium text-[#17241E]">{paymentMethodLabel}</dd>
                        </>
                      ) : null}

                      {formattedDueDate ? (
                        <>
                          <dt className="text-[#6F6A5D]">{isAr ? 'تاريخ الاستحقاق:' : 'Due Date:'}</dt>
                          <dd className="font-medium text-[#17241E]">{formattedDueDate}</dd>
                        </>
                      ) : null}
                    </dl>
                  </div>
                </div>
              </section>
            </div>

            {/* ═══════════ 3. EDITORIAL LINE-ITEMS TABLE ═══════════ */}
            <div className="overflow-x-auto border border-[#DFD5BC]">
              <table className="w-full border-collapse text-xs sm:text-sm">
                <thead>
                  <tr
                    style={{
                      background: theme.tableHeadBg,
                      color: theme.accentSoftHex,
                    }}
                  >
                    <th className="py-3 px-3 text-center font-semibold w-10">#</th>
                    <th className="py-3 px-3.5 text-start font-semibold">
                      {isAr ? 'البيان / الصنف' : 'Item Description'}
                    </th>
                    <th className="py-3 px-3 text-center font-semibold whitespace-nowrap">
                      {isAr ? 'الكمية' : 'Qty'}
                    </th>
                    <th className="py-3 px-3 text-center font-semibold whitespace-nowrap">
                      {isAr ? 'سعر الوحدة' : 'Unit Price'}
                    </th>
                    <th className="py-3 px-3.5 text-end font-semibold whitespace-nowrap">
                      {isAr ? 'الإجمالي' : 'Amount'}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, idx) => {
                    const lineTotal =
                      typeof item.lineTotal === 'number'
                        ? item.lineTotal
                        : item.unitPrice * item.quantity;
                    return (
                      <tr
                        key={`${item.description}-${idx}`}
                        className={
                          idx % 2 === 1
                            ? 'bg-[#FAF7F0] border-t border-[#EAE2CE]'
                            : 'bg-white border-t border-[#EAE2CE]'
                        }
                      >
                        <td className="py-3 px-3 text-center font-mono text-xs text-[#7D6027] tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </td>
                        <td className="py-3 px-3.5 font-medium text-[#111D17]">
                          <div>{item.description}</div>
                          {item.descriptionEn ? (
                            <div className="text-[11px] text-[#6B706C]" dir="ltr">
                              {item.descriptionEn}
                            </div>
                          ) : null}
                        </td>
                        <td className="py-3 px-3 text-center font-mono text-[#232F28] tabular-nums whitespace-nowrap">
                          {item.quantity} {item.unit || ''}
                        </td>
                        <td className="py-3 px-3 text-center font-mono text-[#232F28] tabular-nums whitespace-nowrap">
                          {fmt(item.unitPrice)}{' '}
                          <span className="text-[11px] text-[#6F6A5D]">{currency}</span>
                        </td>
                        <td className="py-3 px-3.5 text-end font-mono font-semibold text-[#0F1E17] tabular-nums whitespace-nowrap">
                          {fmt(lineTotal)}{' '}
                          <span className="text-[11px] font-normal text-[#6F6A5D]">{currency}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* ═══════════ 4. VERIFICATION (QR + BARCODE) & TOTALS LEDGER ═══════════ */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              {/* ZATCA QR + Invoice Barcode Panel */}
              {(cfg.showZatcaQr || cfg.showBarcode) && (
                <div
                  className="md:col-span-7 flex flex-col sm:flex-row items-center sm:items-stretch gap-4 rounded-sm border border-[#E5DEC9] p-4"
                  style={{ background: theme.surfaceHex }}
                >
                  {cfg.showZatcaQr && (
                    <div className="shrink-0 flex flex-col items-center justify-center rounded-sm border border-[#DFD5BC] bg-white p-2.5">
                      {qrDataUrl ? (
                        <img
                          src={qrDataUrl}
                          alt="ZATCA QR Code"
                          className="h-[104px] w-[104px] object-contain"
                        />
                      ) : (
                        <div className="h-[104px] w-[104px] grid place-items-center text-[10px] text-[#6F6A5D]">
                          ZATCA QR
                        </div>
                      )}
                      <span className="mt-1 text-[9px] font-semibold tracking-[0.14em] text-[#7D6027] uppercase">
                        ZATCA PHASE-1
                      </span>
                    </div>
                  )}

                  {cfg.showBarcode && (
                    <div className="flex-1 w-full flex flex-col items-center justify-center rounded-sm border border-[#DFD5BC] bg-white px-4 py-3 text-center">
                      <InvoiceBarcode
                        value={invoiceNo}
                        height={52}
                        label={
                          isAr ? 'باركود رقم الفاتورة · Invoice Barcode' : 'Invoice Number Barcode'
                        }
                      />
                      <span className="mt-1 text-[10px] text-[#6F6A5D]">
                        {isAr
                          ? 'رمز شريطي معتمد للمطابقة السريعة والأرشفة'
                          : 'Scannable Code 128B for verification & archiving'}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Financial Summary Ledger */}
              <div
                className={`${
                  cfg.showZatcaQr || cfg.showBarcode ? 'md:col-span-5' : 'md:col-span-12'
                } rounded-sm border border-[#DFD5BC] overflow-hidden`}
                style={{ background: theme.surfaceHex }}
              >
                <div className="p-4 space-y-2.5 text-xs sm:text-sm">
                  <div className="flex items-center justify-between text-[#48524C]">
                    <span>{isAr ? 'المجموع قبل الضريبة' : 'Subtotal (Excl. VAT)'}</span>
                    <span className="font-mono tabular-nums font-medium text-[#17241E]">
                      {fmt(subtotal)} {currency}
                    </span>
                  </div>

                  {discount && discount > 0 ? (
                    <div className="flex items-center justify-between text-[#14532D]">
                      <span>
                        {isAr ? 'الخصم' : 'Discount'}
                        {couponCode ? ` (${couponCode})` : ''}
                      </span>
                      <span className="font-mono tabular-nums font-medium">
                        -{fmt(discount)} {currency}
                      </span>
                    </div>
                  ) : null}

                  {typeof shippingFee === 'number' ? (
                    <div className="flex items-center justify-between text-[#48524C]">
                      <span>{isAr ? 'الشحن والتوصيل' : 'Shipping'}</span>
                      <span className="font-mono tabular-nums font-medium text-[#17241E]">
                        {shippingFee === 0
                          ? isAr
                            ? 'مجاني'
                            : 'Free'
                          : `${fmt(shippingFee)} ${currency}`}
                      </span>
                    </div>
                  ) : null}

                  <div className="flex items-center justify-between text-[#48524C]">
                    <span>
                      {isAr ? `ضريبة القيمة المضافة (${vatPct}%)` : `VAT (${vatPct}%)`}
                    </span>
                    <span className="font-mono tabular-nums font-medium text-[#17241E]">
                      {fmt(vatAmount)} {currency}
                    </span>
                  </div>
                </div>

                {/* Grand Total Band */}
                <div
                  className="px-4 py-3.5 flex items-center justify-between text-[#FBF7EC] border-t-2"
                  style={{ background: theme.totalBg, borderColor: theme.accentHex }}
                >
                  <div>
                    <div className="text-xs font-bold">
                      {isAr ? 'الإجمالي المستحق' : 'Grand Total'}
                    </div>
                    <div className="text-[10px] text-[#CFC9B9]">
                      {isAr ? 'شامل ضريبة القيمة المضافة' : 'Inclusive of VAT'}
                    </div>
                  </div>
                  <div
                    className="font-mono text-lg sm:text-xl font-bold tabular-nums whitespace-nowrap"
                    style={{ color: theme.accentSoftHex }}
                  >
                    {fmt(grandTotal)} <span className="text-xs font-semibold">{currency}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Optional Bank / IBAN Strip */}
            {(s.bankName || s.iban) && (
              <div
                className="rounded-sm border border-[#E5DEC9] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#2B352F]"
                style={{ background: theme.surfaceHex }}
              >
                <span className="font-bold text-[#7D6027]">
                  {isAr ? 'بيانات التحويل البنكي:' : 'Bank Transfer Details:'}
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  {s.bankName ? <span>{s.bankName}</span> : null}
                  {s.iban ? (
                    <span className="font-mono font-semibold text-[#0F1E17] tabular-nums" dir="ltr">
                      IBAN: {s.iban}
                    </span>
                  ) : null}
                </div>
              </div>
            )}

            {resolvedNotes ? (
              <div
                className="rounded-sm border border-[#E5DEC9] px-4 py-3 text-xs text-[#3B443E]"
                style={{ background: theme.surfaceHex }}
              >
                <span className="font-bold text-[#7D6027]">{isAr ? 'ملاحظات: ' : 'Notes: '}</span>
                {resolvedNotes}
              </div>
            ) : null}

            {/* ═══════════ 5. OFFICIAL SIGNATURE & FOOTER ATTESTATION ═══════════ */}
            <footer className="pt-5 border-t border-[#E5DEC9] flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-[11px] text-[#615C51]">
              <div className="space-y-1 leading-relaxed max-w-lg">
                <p className="font-semibold text-[#1A2820]">
                  {isAr
                    ? cfg.footerHeadlineAr
                    : 'Thank you for choosing Palm Charcoal — Authentic Saudi Quality'}
                </p>
                <p>
                  {isAr
                    ? cfg.footerLegalAr
                    : 'This tax invoice is electronically generated in compliance with ZATCA 15% VAT regulations and requires no manual signature.'}
                </p>
              </div>

              {cfg.showStamp && (
                <div className="shrink-0 flex items-center gap-3 self-end sm:self-auto">
                  <div
                    className="rounded-sm border px-3.5 py-2 text-center"
                    style={{ borderColor: theme.accentHex, background: theme.surfaceHex }}
                  >
                    <div className="text-[10px] font-bold tracking-[0.12em] text-[#7D6027]">
                      {isAr ? cfg.stampTitleAr : 'VERIFIED E-INVOICE'}
                    </div>
                    <div className="text-[10px] font-mono text-[#17241E] mt-0.5 tabular-nums">
                      {s.nameAr}
                    </div>
                  </div>
                </div>
              )}
            </footer>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LuxuryInvoiceTemplate;
