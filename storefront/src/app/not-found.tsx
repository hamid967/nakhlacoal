import Link from 'next/link';
import { PageHead } from '@/components/PageHead';

export default function NotFound() {
  return (
    <>
      <PageHead eyebrow="404" title="الصفحة غير موجودة" text="ربما تغيّر الرابط. ابدأ من الصفحة الرئيسية أو من صفحة المنتج." />
      <div className="qo"><Link className="btn btn-palm btn-lg" href="/">الرئيسية</Link><Link className="btn btn-gold btn-lg" href="/products/al-nakhla-coal">المنتج</Link></div>
    </>
  );
}
