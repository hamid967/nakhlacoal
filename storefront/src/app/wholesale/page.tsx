import type { Metadata } from 'next';
import { PageHead } from '@/components/PageHead';
import { quoteUrl, trade } from '@/data/product';

export const metadata: Metadata = {
  title: 'الجملة والتوزيع',
  description: 'طلبات الجملة لأصحاب محلات العود والعطور والبخور والموزعين: اطلب عرض سعر عبر واتساب.',
  alternates: { canonical: '/wholesale' },
};

export default function Wholesale() {
  return (
    <>
      <PageHead eyebrow="للتجار والموزعين" title={trade.title.ar} text={trade.text.ar} />
      <section className="grid">
        <div className="panel light c7 stack">
          <h2 className="title" style={{ fontSize: 30 }}>كيف تطلب عرض سعر؟</h2>
          <ol style={{ margin: 0, paddingInlineStart: 22, fontSize: 18, lineHeight: 2 }}>
            <li>اضغط الزر أدناه ليفتح واتساب برسالة جاهزة.</li>
            <li>اكتب الكمية التقريبية ومدينتك واسم محلك أو شركتك.</li>
            <li>يرسل لك فريق المبيعات العرض والتوفر وخيارات التوصيل.</li>
          </ol>
          <div><a className="btn btn-palm btn-lg" href={quoteUrl()} target="_blank" rel="noopener noreferrer">اطلب عرض سعر عبر واتساب</a></div>
        </div>
        <div className="panel goldbg c5 stack">
          <h2 className="title" style={{ fontSize: 30 }}>المنتج المتاح</h2>
          <p style={{ fontSize: 18 }}>فحم النخلة للبخور سريع الاشتعال، عبوة 80 قرصًا متوسط الحجم.</p>
          <p style={{ fontSize: 15 }}>الأسعار والكميات وشروط التوصيل يحددها فريق المبيعات عند الطلب.</p>
        </div>
      </section>
    </>
  );
}
