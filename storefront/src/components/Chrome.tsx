import Link from 'next/link';
import { PRODUCT_PATH, inquiryUrl } from '@/data/product';

export function Header() {
  return (
    <header className="nav">
      <Link className="brand" href="/">فحم النخلة</Link>
      <nav aria-label="القائمة الرئيسية">
        <ul>
          <li><Link href={PRODUCT_PATH}>المنتج</Link></li>
          <li><Link href="/#features">المميزات</Link></li>
          <li><Link href="/wholesale">الجملة</Link></li>
          <li><Link href="/faq">الأسئلة</Link></li>
          <li><Link href="/contact">تواصل</Link></li>
        </ul>
      </nav>
      <a className="btn btn-palm" href={inquiryUrl()} target="_blank" rel="noopener noreferrer">اطلب عبر واتساب</a>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="foot">
      <span>© شركة فحم النخلة · السجل التجاري 7011423162 · الرقم الضريبي 314632743400003</span>
      <span>alnakhlacoal.com</span>
    </footer>
  );
}
