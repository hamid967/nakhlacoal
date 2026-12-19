import { useTranslation } from 'react-i18next';
import { Truck, ShieldCheck, Percent } from 'lucide-react';
import { Link } from 'react-router-dom';

/** شريط عروض تجاري أعلى الموقع — يتحرك مع الصفحة (لا يثبت). */
export function PromoBar() {
  const { i18n } = useTranslation();
  const ar = i18n.language?.startsWith('ar');
  const items = [
    { Icon: Truck, text: ar ? 'شحن سريع لجميع مدن المملكة' : 'Fast delivery across Saudi Arabia' },
    { Icon: Percent, text: ar ? 'خصومات تلقائية على الكميات والجملة' : 'Automatic volume & wholesale discounts' },
    { Icon: ShieldCheck, text: ar ? 'ضمان جودة · فاتورة ضريبية' : 'Quality guarantee · VAT invoice' },
  ];
  return (
    <div className="bg-primary text-primary-foreground text-[13px]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-8 gap-y-1 px-4 py-2">
        {items.map(({ Icon, text }) => (
          <span key={text} className="inline-flex items-center gap-2">
            <Icon className="h-4 w-4 text-gold-hi" aria-hidden />
            {text}
          </span>
        ))}
        <Link to="/quote" className="font-semibold underline underline-offset-4 hover:text-gold-hi">
          {ar ? 'اطلب عرض سعر' : 'Get a quote'}
        </Link>
      </div>
    </div>
  );
}
