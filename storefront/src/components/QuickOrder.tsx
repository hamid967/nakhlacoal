'use client';
import { useState } from 'react';
import { orderUrl } from '@/data/product';

const WaIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 20.5l1.6-5.4A8.4 8.4 0 1 1 21 11.5Z" />
  </svg>
);

/** الطلب السريع: كمية + رسالة واتساب جاهزة. الشريط العائم يظهر على الجوال فقط عند sticky=true */
export function QuickOrder({ tone = 'dark', sticky = false }: { tone?: 'dark' | 'light'; sticky?: boolean }) {
  const [qty, setQty] = useState(1);
  const href = orderUrl(qty);
  return (
    <>
      <div className="qo">
        <div className="qty" role="group" aria-label="الكمية">
          <button type="button" aria-label="تقليل الكمية" onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
          <output aria-live="polite">{qty}</output>
          <button type="button" aria-label="زيادة الكمية" onClick={() => setQty((q) => Math.min(99, q + 1))}>+</button>
        </div>
        <a className="btn btn-gold btn-lg" href={href} target="_blank" rel="noopener noreferrer">اطلب فحم النخلة الآن</a>
        <span className="note" data-tone={tone}>رسالة واتساب جاهزة · السعر والتوفر يؤكدهما فريق المبيعات</span>
      </div>
      {sticky && (
        <div className="float">
          <a className="btn btn-wa btn-lg" href={href} target="_blank" rel="noopener noreferrer"><WaIcon />اطلب عبر واتساب · {qty}</a>
        </div>
      )}
    </>
  );
}
