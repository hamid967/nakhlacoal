import { trademarks } from './trademarks';
import { products } from './products';
import { articles } from './articles';
import { BENCHMARK_SPECS } from './charcoalSpecs';

export type VerifiedFact = {
  id: string;
  value: string;
  labelAr: string;
  labelEn: string;
  noteAr: string;
  noteEn: string;
  ltr?: boolean;
};

/**
 * Counted, verified facts derived strictly from live codebase registries
 * and guaranteed lab benchmark specs (no fabricated marketing estimates).
 */
export function getVerifiedFacts(): VerifiedFact[] {
  return [
    {
      id: 'saip-marks',
      value: String(trademarks.length),
      labelAr: 'علامات مسجّلة لدى SAIP',
      labelEn: 'SAIP-registered marks',
      noteAr: 'موثّقة بأرقام تسجيل رسمية',
      noteEn: 'Verified by official registration IDs',
      ltr: true,
    },
    {
      id: 'product-lines',
      value: String(products.length),
      labelAr: 'خطوط منتجات معتمدة',
      labelEn: 'Active product lines',
      noteAr: 'جوز الهند، البخور، الشيشة، الشواء، التجاري، التصدير',
      noteEn: 'Coconut, incense, hookah, BBQ, commercial & export',
      ltr: true,
    },
    {
      id: 'guides-count',
      value: String(articles.length),
      labelAr: 'أدلة شراء وفنية منشورة',
      labelEn: 'Published buying & tech guides',
      noteAr: 'باللغتين العربية والإنجليزية',
      noteEn: 'Bilingual Arabic & English library',
      ltr: true,
    },
    {
      id: 'fixed-carbon',
      value: BENCHMARK_SPECS.carbon.value,
      labelAr: BENCHMARK_SPECS.carbon.labelAr,
      labelEn: BENCHMARK_SPECS.carbon.labelEn,
      noteAr: 'معيار الضمان عبر التشكيلة',
      noteEn: 'Range-wide guaranteed baseline',
      ltr: true,
    },
    {
      id: 'max-ash',
      value: BENCHMARK_SPECS.ash.value,
      labelAr: BENCHMARK_SPECS.ash.labelAr,
      labelEn: BENCHMARK_SPECS.ash.labelEn,
      noteAr: 'رماد أبيض منخفض وبلا رائحة',
      noteEn: 'Low clean ash, odorless burn',
      ltr: true,
    },
    {
      id: 'max-moisture',
      value: BENCHMARK_SPECS.moisture.value,
      labelAr: BENCHMARK_SPECS.moisture.labelAr,
      labelEn: BENCHMARK_SPECS.moisture.labelEn,
      noteAr: 'فحص رطوبة لكل دفعة شحن',
      noteEn: 'Checked per production batch',
      ltr: true,
    },
  ];
}
