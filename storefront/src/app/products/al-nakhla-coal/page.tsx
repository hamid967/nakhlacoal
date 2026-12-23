import type { Metadata } from 'next';
import Link from 'next/link';
import { Gallery } from '@/components/Gallery';
import { QuickOrder } from '@/components/QuickOrder';
import { PRODUCT_PATH, faq, faqJsonLd, product, productJsonLd, safetyNote, seo, specsTable, visibleImages } from '@/data/product';

export const metadata: Metadata = {
  title: seo.title.ar,
  description: seo.description.ar,
  alternates: { canonical: PRODUCT_PATH },
  openGraph: { title: seo.title.ar, description: seo.description.ar, url: PRODUCT_PATH, type: 'website' },
};

export default function ProductPage() {
  const ld = [productJsonLd('ar'), faqJsonLd('ar')];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <nav className="crumbs" aria-label="مسار التنقل"><Link href="/">الرئيسية</Link> › <span>{product.name.ar}</span></nav>
      <section className="grid" aria-labelledby="p">
        <div className="c6"><Gallery images={visibleImages()} /></div>
        <div className="panel dark c6 stack">
          <span className="pill">{product.category.ar}</span>
          <h1 id="p" className="display" style={{ fontSize: 'clamp(36px,4.4vw,60px)' }}>{product.name.ar}</h1>
          <p className="lead">{product.description.ar}</p>
          <QuickOrder sticky />
        </div>
      </section>

      <section className="grid" aria-label="المواصفات والأسئلة">
        <div className="panel light c6 stack">
          <h2 className="title" style={{ fontSize: 32 }}>المواصفات</h2>
          <table className="specs"><tbody>
            {specsTable.map((r) => (<tr key={r.label.ar}><th scope="row">{r.label.ar}</th><td>{r.value.ar}</td></tr>))}
          </tbody></table>
          <div className="warn" role="note"><strong>{safetyNote.title.ar}: </strong>{safetyNote.text.ar}</div>
        </div>
        <div id="faq" className="panel light c6 stack">
          <h2 className="title" style={{ fontSize: 32 }}>أسئلة شائعة</h2>
          <div>{faq.map((f) => (<details key={f.q.ar}><summary>{f.q.ar}</summary><p>{f.a.ar}</p></details>))}</div>
        </div>
      </section>
    </>
  );
}
