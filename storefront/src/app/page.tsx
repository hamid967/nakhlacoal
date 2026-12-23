import Link from 'next/link';
import { QuickOrder } from '@/components/QuickOrder';
import { PRODUCT_PATH, features, hospitality, imgUrl, inquiryUrl, product, productImages, specCards, trade } from '@/data/product';

const img = (id: string) => productImages.find((i) => i.id === id)!;

export default function Home() {
  const main = img('main');
  const life = img(hospitality.imageId);
  return (
    <>
      <section className="grid" aria-labelledby="h1">
        <div className="panel dark c7 stack hero">
          <div className="stack">
            <span className="pill">{product.eyebrow.ar}</span>
            <h1 id="h1" className="display">{product.headline.ar[0]}<br /><span className="gold">{product.headline.ar[1]}</span></h1>
            <p className="lead">{product.heroText.ar}</p>
          </div>
          <QuickOrder sticky />
        </div>
        <Link href={PRODUCT_PATH} className="photo c5" aria-label="تفاصيل فحم النخلة للبخور">
          <img src={imgUrl(main.file, 1024)} alt={main.alt.ar} width={1024} height={1024} fetchPriority="high" style={{ objectPosition: '30% 50%' }} />
          <span className="tag">{product.badge.ar}</span>
        </Link>
      </section>

      <section className="grid" aria-label="مواصفات سريعة">
        {specCards.map((s) => (
          <div key={s.id} className="stat light c3"><b>{s.value.ar}</b><span>{s.label.ar}</span></div>
        ))}
      </section>

      <section id="features" className="grid" aria-labelledby="why">
        <div className="panel goldbg c4" style={{ gridRow: 'span 2', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 32 }}>
          <h2 id="why" className="title">لماذا فحم النخلة؟</h2>
          <p style={{ fontSize: 18, color: '#2b3a33' }}>تفاصيل صغيرة تصنع فرقًا في تجربة البخور</p>
        </div>
        {features.map((f, n) => (
          <article key={f.id} className={`card light ${n === features.length - 1 ? 'c12' : 'c4'}`}>
            <span className="n" aria-hidden="true">{n + 1}</span>
            <h3>{f.title.ar}</h3>
            <p>{f.text.ar}</p>
          </article>
        ))}
      </section>

      <section id="wholesale" className="grid" aria-label="الضيافة والجملة">
        <div className="photo c7" style={{ minHeight: 520 }}>
          <img src={imgUrl(life.file, 1024)} alt={life.alt.ar} width={1024} height={1024} loading="lazy" />
          <div className="overlay" />
          <div className="caption"><h2 className="title">{hospitality.title.ar}</h2><p>{hospitality.text.ar}</p></div>
        </div>
        <div className="panel dark c5 stack" style={{ justifyContent: 'space-between' }}>
          <div className="stack">
            <span className="pill">للتجار والموزعين</span>
            <h2 className="title">{trade.title.ar}</h2>
            <p className="lead">{trade.text.ar}</p>
          </div>
          <div className="qo">
            <a className="btn btn-gold" href={inquiryUrl()} target="_blank" rel="noopener noreferrer">طلب عرض سعر</a>
            <a className="btn btn-ghost" href={inquiryUrl()} target="_blank" rel="noopener noreferrer">تواصل مع المبيعات</a>
          </div>
        </div>
      </section>
    </>
  );
}
