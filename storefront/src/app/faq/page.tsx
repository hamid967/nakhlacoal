import type { Metadata } from 'next';
import { PageHead } from '@/components/PageHead';
import { faq, faqJsonLd, safetyNote } from '@/data/product';

export const metadata: Metadata = {
  title: 'الأسئلة الشائعة',
  description: 'إجابات عن أسئلة فحم النخلة للبخور: عدد الأقراص، الاستخدام، الطلب والجملة.',
  alternates: { canonical: '/faq' },
};

export default function Faq() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd('ar')) }} />
      <PageHead eyebrow="مساعدة" title="الأسئلة الشائعة" />
      <section className="panel light stack">
        <div>{faq.map((f) => (<details key={f.q.ar}><summary>{f.q.ar}</summary><p>{f.a.ar}</p></details>))}</div>
        <div className="warn" role="note"><strong>{safetyNote.title.ar}: </strong>{safetyNote.text.ar}</div>
      </section>
    </>
  );
}
