import type { SVGProps } from 'react';

/**
 * أيقونات SVG خطية مخصصة لصفحة فحم النخلة — تأخذ لونها من currentColor (ذهبي من الوالد).
 * مرسومة على شبكة 48×48 بسماكة خط 1.5 وأطراف دائرية.
 */
type P = SVGProps<SVGSVGElement>;
const base = (p: P) => ({
  viewBox: '0 0 48 48',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false,
  ...p,
});

/** ثلاثة أقراص متراصة — عدد الأقراص */
export const IconDiscStack = (p: P) => (
  <svg {...base(p)}>
    <ellipse cx="24" cy="30" rx="13" ry="5" />
    <path d="M11 30v4c0 2.8 5.8 5 13 5s13-2.2 13-5v-4" />
    <ellipse cx="24" cy="23" rx="13" ry="5" />
    <path d="M11 23v3M37 23v3" />
    <ellipse cx="24" cy="16" rx="13" ry="5" />
    <path d="M11 16v3M37 16v3" />
  </svg>
);

/** قرص واحد بحلقة داخلية — شكل الفحم */
export const IconDisc = (p: P) => (
  <svg {...base(p)}>
    <ellipse cx="24" cy="26" rx="15" ry="6.5" />
    <path d="M9 26v4.5c0 3.6 6.7 6.5 15 6.5s15-2.9 15-6.5V26" />
    <ellipse cx="24" cy="26" rx="8.5" ry="3.2" />
  </svg>
);

/** قرص بين سهمين — الحجم المتوسط */
export const IconSize = (p: P) => (
  <svg {...base(p)}>
    <circle cx="24" cy="24" r="9" />
    <path d="M6 24h5M37 24h5M8.5 21.5 6 24l2.5 2.5M39.5 21.5 42 24l-2.5 2.5" />
    <path d="M24 6v5M24 37v5" opacity=".5" />
  </svg>
);

/** مبخرة يتصاعد منها الدخان — الاستخدام */
export const IconCenser = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 22h24c0 6-5 10-12 10s-12-4-12-10Z" />
    <path d="M24 32v6M17 40h14M19 38h10" />
    <path d="M19 17c-2-2 2-3.5 0-6M25 17c-2-2 2-3.5 0-6M31 17c-2-2 2-3.5 0-6" />
  </svg>
);

/** لهب — اشتعال سريع */
export const IconFlame = (p: P) => (
  <svg {...base(p)}>
    <path d="M24 5c1 6-5 9-5 16 0 3 1.5 5 3.5 6-.5-3 .5-5 2.5-7 .5 3 4 5 4 9a8 8 0 0 1-9 7.8C14.5 35.3 12 31.5 12 27c0-9 9-12 12-22Z" />
    <path d="M24 43c-2.6 0-4.5-1.9-4.5-4.2 0-2.4 2-3.6 4.5-6.8 2.5 3.2 4.5 4.4 4.5 6.8 0 2.3-1.9 4.2-4.5 4.2Z" opacity=".55" />
  </svg>
);

/** خطوط هواء/دخان خفيف — احتراق نظيف */
export const IconClean = (p: P) => (
  <svg {...base(p)}>
    <path d="M6 17h22a5 5 0 1 0-5-5" />
    <path d="M6 25h31a5 5 0 1 1-5 5" />
    <path d="M6 33h15a4 4 0 1 1-4 4" />
  </svg>
);

/** نخلة وورقة — مكونات طبيعية */
export const IconPalm = (p: P) => (
  <svg {...base(p)}>
    <path d="M24 42V22" />
    <path d="M24 22c-3-6-9-8-15-6 5-1 9 1 11 5M24 22c3-6 9-8 15-6-5-1-9 1-11 5" />
    <path d="M24 22c-1-6-5-10-10-11 4 .5 7 3 9 7M24 22c1-6 5-10 10-11-4 .5-7 3-9 7" />
    <path d="M24 22V9c0-2 .8-3.5 0-4-.8.5 0 2 0 4" />
    <path d="M17 42h14" />
  </svg>
);

/** علبة — حجم عملي */
export const IconBox = (p: P) => (
  <svg {...base(p)}>
    <path d="M7 15 24 7l17 8v18L24 41 7 33V15Z" />
    <path d="M7 15l17 8 17-8M24 23v18" />
    <path d="M15.5 11 32.5 19" opacity=".55" />
  </svg>
);

/** أقراص مع علامة وفر — استخدام اقتصادي */
export const IconEconomy = (p: P) => (
  <svg {...base(p)}>
    <ellipse cx="19" cy="31" rx="11" ry="4.5" />
    <path d="M8 31v4c0 2.5 5 4.5 11 4.5s11-2 11-4.5v-4" />
    <ellipse cx="19" cy="24" rx="11" ry="4.5" />
    <path d="M8 24v4M30 24v4" />
    <circle cx="34" cy="13" r="7.5" />
    <path d="M34 9.5v7M31.5 12.5h5" />
  </svg>
);

export const IconZoom = (p: P) => (
  <svg {...base(p)}>
    <circle cx="21" cy="21" r="12" />
    <path d="m30 30 10 10M21 15v12M15 21h12" />
  </svg>
);

export const featureIcons = {
  ignite: IconFlame,
  clean: IconClean,
  natural: IconPalm,
  size: IconBox,
  economy: IconEconomy,
} as const;

export const specIcons = {
  count: IconDiscStack,
  form: IconDisc,
  size: IconSize,
  use: IconCenser,
} as const;

/** زخرفة سعف نخيل هادئة للخلفيات — زخرفة فقط (aria-hidden) */
export function PalmOrnament(p: P) {
  return (
    <svg viewBox="0 0 240 360" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" aria-hidden focusable="false" {...p}>
      <path d="M120 360V120" />
      {[
        [120, 120, 20, 60],
        [120, 120, 220, 70],
        [120, 120, 10, 130],
        [120, 120, 230, 140],
        [120, 120, 60, 10],
        [120, 120, 180, 10],
      ].map(([x, y, tx, ty], i) => (
        <g key={i}>
          <path d={`M${x} ${y}Q${(x + tx) / 2} ${ty - 30} ${tx} ${ty}`} />
          {Array.from({ length: 7 }).map((_, k) => {
            const t = (k + 1) / 8;
            const px = (1 - t) * (1 - t) * x + 2 * (1 - t) * t * ((x + tx) / 2) + t * t * tx;
            const py = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * (ty - 30) + t * t * ty;
            return <path key={k} d={`M${px} ${py}l${tx > x ? 10 : -10} 9`} opacity=".7" />;
          })}
        </g>
      ))}
    </svg>
  );
}
