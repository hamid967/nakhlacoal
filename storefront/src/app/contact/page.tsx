import type { Metadata } from 'next';
import { PageHead } from '@/components/PageHead';
import { contact, inquiryUrl } from '@/data/product';

export const metadata: Metadata = {
  title: 'تواصل معنا',
  description: 'تواصل مع فحم النخلة عبر واتساب أو الهاتف أو البريد. سوق الفحم، البلد، جدة.',
  alternates: { canonical: '/contact' },
};

export default function Contact() {
  return (
    <>
      <PageHead eyebrow="تواصل" title="يسعدنا خدمتك" text="أسرع وسيلة للطلب أو الاستفسار هي واتساب، وسيرد عليك فريق المبيعات." />
      <section className="grid">
        <div className="panel light c6 stack">
          <h2 className="title" style={{ fontSize: 30 }}>وسائل التواصل</h2>
          <a className="btn btn-wa btn-lg" href={inquiryUrl()} target="_blank" rel="noopener noreferrer">راسلنا عبر واتساب</a>
          <table className="specs"><tbody>
            <tr><th scope="row">الهاتف</th><td><a href={contact.phoneHref} dir="ltr">{contact.phoneDisplay}</a></td></tr>
            <tr><th scope="row">البريد</th><td><a href={`mailto:${contact.email}`}>{contact.email}</a></td></tr>
            <tr><th scope="row">العنوان</th><td>{contact.address}</td></tr>
          </tbody></table>
        </div>
        <div className="panel light c6 stack">
          <h2 className="title" style={{ fontSize: 30 }}>البيانات النظامية</h2>
          <table className="specs"><tbody>
            <tr><th scope="row">الاسم</th><td>{contact.legalName}</td></tr>
            <tr><th scope="row">السجل التجاري</th><td dir="ltr" style={{ textAlign: 'start' }}>{contact.cr}</td></tr>
            <tr><th scope="row">الرقم الضريبي</th><td dir="ltr" style={{ textAlign: 'start' }}>{contact.vat}</td></tr>
          </tbody></table>
        </div>
      </section>
    </>
  );
}
