/**
 * Single source of truth for the headline product specifications shown on the
 * home page. Values are the figures the site already published (home QualityLab);
 * OWNER TO CONFIRM against a lab report per product — edit here only.
 */
export type Spec = {
  key: 'burn' | 'ash' | 'moisture' | 'carbon';
  value: string;          // rendered LTR inside <bdi>
  labelAr: string;
  labelEn: string;
  noteAr: string;
  noteEn: string;
};

export const headlineSpecs: Spec[] = [
  { key: 'carbon',   value: '85%',   labelAr: 'الكربون الثابت', labelEn: 'Fixed carbon', noteAr: 'حرارة ثابتة',        noteEn: 'steady heat' },
  { key: 'moisture', value: '< 8%',  labelAr: 'الرطوبة',        labelEn: 'Moisture',     noteAr: 'اشتعال متجانس',      noteEn: 'even lighting' },
  { key: 'burn',     value: '4–5 h', labelAr: 'مدة الاحتراق',   labelEn: 'Burn time',    noteAr: 'فحم الشواء',          noteEn: 'BBQ charcoal' },
  { key: 'ash',      value: '< 3%',  labelAr: 'نسبة الرماد',    labelEn: 'Ash content',  noteAr: 'رماد أبيض ناعم',      noteEn: 'fine white ash' },
];
