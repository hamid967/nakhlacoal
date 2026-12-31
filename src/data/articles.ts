// Long-form articles. Each entry carries full Arabic + English SEO bodies
// targeting distinct keyword clusters — zero duplicate topics or repeated images.

import imgShisha from '@/assets/design/palm-origin.webp';
import imgIncense from '@/assets/design/lifestyle-majlis.webp';
import imgNatural from '@/assets/journey/04-embers.jpg';
import imgWholesale from '@/assets/images/beta_jeddah_souq_1798748517918.jpg';
import imgExport from '@/assets/design/packaging.jpg';
import imgBbq from '@/assets/quality/ember-closeup.webp';
import imgQuality from '@/assets/journey/05-lab.jpg';
import imgStorage from '@/assets/journey/02-sorting.jpg';

export type Article = {
  id: string;
  titleAr: string;
  titleEn: string;
  excerptAr: string;
  excerptEn: string;
  date: string;
  readMin: number;
  category: string;
  keywords: string[];
  image?: string;
  contentAr?: { h: string; p: string }[];
  contentEn?: { h: string; p: string }[];
};


export const articles: Article[] = [
  {
    id: 'shisha-charcoal-guide',
    titleAr: 'كيف تختار أفضل فحم معسل؟ 7 معايير يجهلها أغلب الناس',
    titleEn: 'How to Choose the Best Hookah Charcoal — 7 Criteria Most People Miss',
    excerptAr: 'دليل تفصيلي لمعايير الاختيار، المقاسات، مدة الاحتراق، نسبة الرماد، والرائحة، مع مقارنة بين الأنواع الشائعة.',
    excerptEn: 'A detailed guide to selection criteria, sizes, burn time, ash ratio, and aroma — with a comparison of common charcoal types.',
    date: '2025-02-04',
    readMin: 7,
    category: 'فحم المعسل',
    keywords: ['فحم معسل', 'أفضل فحم للشيشة', 'فحم جوز الهند', 'فحم النخلة'],
    image: imgShisha,
    contentAr: [
      { h: 'لماذا يصنع نوع الفحم فرقاً جوهرياً في الجلسة؟', p: 'الفحم هو من يُحدِّد حرارة التبغ وثبات الطعم خلال الجلسة. اختيار النوع الخاطئ يؤدي إلى احتراق سريع، طعم محروق، أو حرارة منخفضة لا تُخرج نكهة المعسل. الفحم الطبيعي من جوز الهند المضغوط هو المعيار الذهبي عالمياً اليوم.' },
      { h: 'المعيار 1: المادة الخام', p: 'تجنّب الفحم سريع الإشعال للمعسل لأنه يحتوي على نترات البوتاسيوم ومركبات كيميائية تؤثر على الطعم والصحة. الأفضل دائماً فحم قشر جوز الهند الطبيعي 100% — احتراق نظيف، بلا رائحة، وثبات حرارة مثالي.' },
      { h: 'المعيار 2: مدة الاحتراق', p: 'الفحم الجيد يحترق 75–90 دقيقة على الأقل. أقل من ذلك يعني كثافة منخفضة أو ضغط ضعيف. فحم النخلة يحقق 90 دقيقة بشكل ثابت في اختبارات المختبر الداخلي.' },
      { h: 'المعيار 3: درجة الحرارة القصوى', p: 'النطاق الأمثل بين 700–800°م. أقل من 650°م لا يكفي لتبخير الجلسرين في المعسل، وأعلى من 850°م يحرق التبغ. اطلب من المورّد بيانات DSC أو سجلات اختبار حقيقية.' },
      { h: 'المعيار 4: نسبة الرماد', p: 'كلما قلّت نسبة الرماد، زادت جودة الفحم. الفحم الفاخر يبقى تحت 3%. الرماد العالي يعني خامة منخفضة وحشو غير محترق.' },
      { h: 'المعيار 5: المقاس المناسب', p: 'المقاسات الشائعة: 22mm للقرّاع المخصّص، 25mm للجلسات القصيرة، 26×26mm للجلسات الطويلة. الفحم بأبعاد غير منتظمة يوزّع الحرارة بشكل سيء.' },
      { h: 'المعيار 6: الرائحة قبل الإشعال', p: 'فحم جودة عالية لا رائحة له. أي رائحة كيميائية أو زيتية = حشو أو مواد ربط رديئة. اشمّ الكرتون قبل الشراء.' },
      { h: 'المعيار 7: الشهادات والاختبارات', p: 'اطلب شهادة SASO أو ISO 9001 أو تقرير مختبر طرف ثالث. مورّد محترم يُقدّم الأرقام ويرحّب بزيارة المصنع.' },
      { h: 'الخلاصة', p: 'تطبيق هذه المعايير السبعة يضمن لك جلسة ثابتة الحرارة، طعم نظيف، وعمر شيشة أطول. فحم النخلة مصنوع وفق هذه المعايير من 2010، ومنتجاتنا تخضع لاختبار مختبر داخلي لكل دفعة.' },
    ],
    contentEn: [
      { h: 'Why charcoal choice changes your session', p: 'Charcoal determines tobacco heat and flavor stability. The wrong type causes fast burn, burnt flavor, or insufficient heat. 100% pressed coconut shell charcoal is today\'s global gold standard.' },
      { h: '1. Raw material', p: 'Avoid quick-light charcoal for shisha — it contains potassium nitrate and chemicals that affect taste and health. Stick to 100% natural coconut shell charcoal.' },
      { h: '2. Burn time', p: 'Quality charcoal burns 75–90 minutes minimum. Palm Charcoal hits 90 minutes consistently in our lab tests.' },
      { h: '3. Peak temperature', p: 'Optimal range: 700–800°C. Below 650°C is too cold; above 850°C burns tobacco.' },
      { h: '4. Ash ratio', p: 'Premium charcoal stays below 3% ash. Higher means low-grade material or filler.' },
      { h: '5. Size', p: 'Common sizes: 22mm, 25mm, 26×26mm. Irregular dimensions distribute heat poorly.' },
      { h: '6. Pre-light smell', p: 'High-quality charcoal is odorless. Any chemical or oily smell means poor binders.' },
      { h: '7. Certificates', p: 'Ask for SASO, ISO 9001, or third-party lab reports.' },
      { h: 'Conclusion', p: 'Applying these seven criteria guarantees a stable, clean session. Palm Charcoal has been built around them since 2010.' },
    ],
  },
  {
    id: 'incense-charcoal-guide',
    titleAr: 'فحم البخور سريع الإشعال — الدليل الكامل للاستخدام الصحيح',
    titleEn: 'Quick-Light Incense Charcoal — The Complete Usage Guide',
    excerptAr: 'كيف تشعل فحم البخور بأمان، الفرق بينه وبين الفحم العادي، أفضل الممارسات، والاحتياطات الصحية.',
    excerptEn: 'How to safely light incense charcoal, differences vs regular charcoal, best practices, and health precautions.',
    date: '2025-03-12',
    readMin: 5,
    category: 'فحم البخور',
    keywords: ['فحم بخور سريع الاشتعال', 'فحم عود', 'فحم البخور الصيني'],
    image: imgIncense,
    contentAr: [
      { h: 'ما هو فحم البخور سريع الإشعال؟', p: 'هو قرص فحم مضغوط مع طبقة خفيفة من مُسرّع الإشعال، يشتعل خلال 8–12 ثانية بمجرد ملامسة اللهب. مصمّم خصيصاً للعود والبخور واللبان.' },
      { h: 'الفرق عن فحم المعسل', p: 'فحم البخور يحترق أسرع (15–25 دقيقة) وبحرارة أعلى لإطلاق العطر بسرعة. فحم المعسل يُصمَّم للاحتراق البطيء (90 دقيقة) لتبخير جلسرين التبغ.' },
      { h: 'طريقة الإشعال الآمنة', p: '1) أمسك القرص بملقط معدني. 2) قرّب اللهب من حافة واحدة. 3) انتظر حتى تنتشر الشرارة الحمراء عبر القرص بالكامل (30–45 ثانية). 4) ضعه في حامل البخور المخصّص. 5) ضع البخور فوقه بعد رؤية القرص يتحوّل لرمادي خفيف.' },
      { h: 'الاحتياطات', p: 'استخدم في مكان جيد التهوية. لا تستخدم اليد المجرّدة. لا تشعل قرصين متجاورين. أبعد عن الأطفال والمواد القابلة للاشتعال. لا تستخدم فحم البخور في الشيشة أو الشواء.' },
      { h: 'كم قرصاً تحتاج للجلسة؟', p: 'قرص واحد يكفي لـ 3–5 ملاعق صغيرة من العود أو 2–3 قطع لبان لمدة 20 دقيقة عطر مستمر.' },
      { h: 'لماذا فحم النخلة الصيني درجة أولى', p: 'مصنوع من نشارة خشب الزان عالي الكثافة، مضغوط بسماكة موحّدة لضمان توزيع حرارة متساوي وعدم تفتّت القرص أثناء الاحتراق.' },
    ],
    contentEn: [
      { h: 'What is quick-light incense charcoal?', p: 'A compressed charcoal disc with a thin accelerant coat that ignites in 8–12 seconds. Designed for oud, bakhoor, and frankincense.' },
      { h: 'Vs hookah charcoal', p: 'Incense charcoal burns faster (15–25 min) at higher heat to release fragrance quickly. Hookah charcoal burns slowly (90 min).' },
      { h: 'Safe lighting', p: 'Hold disc with metal tongs, apply flame to one edge, wait for red spark to spread fully (30–45s), place in burner, add incense once disc turns light grey.' },
      { h: 'Precautions', p: 'Well-ventilated area only. Never use bare hands. Keep away from children and flammables. Not for shisha or BBQ.' },
      { h: 'How many discs?', p: 'One disc covers 3–5 teaspoons of oud or 2–3 frankincense pieces for ~20 minutes of fragrance.' },
      { h: 'Why our Grade-A Chinese discs', p: 'Made from dense beech sawdust, compressed to uniform thickness for even heat and zero crumbling.' },
    ],
  },
  {
    id: 'natural-vs-pressed',
    titleAr: 'الفحم الطبيعي مقابل الفحم المضغوط — أيهما أفضل لك؟',
    titleEn: 'Natural vs Pressed Charcoal — Which is Better for You?',
    excerptAr: 'مقارنة علمية بين الفحم الطبيعي والمضغوط من حيث الحرارة، المدة، الرماد، والاستخدامات الأنسب.',
    excerptEn: 'A scientific comparison: natural vs pressed charcoal in heat, duration, ash, and best uses.',
    date: '2025-04-20',
    readMin: 6,
    category: 'مقارنات',
    keywords: ['فحم طبيعي', 'فحم مضغوط', 'فحم شواء', 'BBQ charcoal'],
    image: imgNatural,
    contentAr: [
      { h: 'تعريف سريع', p: 'الفحم الطبيعي = قطع خشب مكربنة بدون إضافات. الفحم المضغوط = مسحوق فحم مع مادة ربط (نشأ، صمغ طبيعي أحياناً) مضغوط في أشكال هندسية.' },
      { h: 'جدول المقارنة', p: 'الحرارة: طبيعي 600–700°م، مضغوط 750–800°م. المدة: طبيعي 45–60 دقيقة، مضغوط 90–120 دقيقة. الرماد: طبيعي 5–7%، مضغوط 3% أو أقل. الرائحة: طبيعي خشبي طفيف، مضغوط محايد.' },
      { h: 'متى تختار الطبيعي؟', p: 'للشواء السريع، اللحوم البيضاء، الجلسات القصيرة، وإذا كنت تفضّل نكهة خشبية تقليدية.' },
      { h: 'متى تختار المضغوط؟', p: 'للجلسات الطويلة (الشيشة 90 دقيقة، أو شواء بطيء)، عند الحاجة لحرارة ثابتة، وفي البيئات المغلقة بسبب قلّة الرماد والدخان.' },
      { h: 'الجودة لا النوع', p: 'الفرق الحقيقي ليس في النوع بل في الجودة: مادة خام نقيّة، تكربن بدرجة حرارة صحيحة، وضغط بكثافة عالية. فحم مضغوط رديء أسوأ من طبيعي ممتاز، والعكس صحيح.' },
      { h: 'توصياتنا', p: 'لفحم المعسل: مضغوط جوز الهند طبيعي 100%. للبخور: مضغوط درجة أولى مع مُسرّع إشعال آمن. للشواء: مزيج من الاثنين حسب نوع الطعام.' },
    ],
    contentEn: [
      { h: 'Quick definition', p: 'Natural = carbonized wood pieces, no additives. Pressed = charcoal powder + binder, compressed into geometric shapes.' },
      { h: 'Comparison', p: 'Heat: natural 600–700°C, pressed 750–800°C. Duration: natural 45–60 min, pressed 90–120 min. Ash: natural 5–7%, pressed ≤3%.' },
      { h: 'When natural?', p: 'Quick BBQ, white meat, short sessions, traditional woody flavor.' },
      { h: 'When pressed?', p: 'Long sessions (hookah, slow BBQ), need for stable heat, indoor due to low ash/smoke.' },
      { h: 'Quality over type', p: 'The real difference is quality: pure raw material, correct carbonization temperature, high-density pressing.' },
      { h: 'Our recommendations', p: 'Hookah: 100% natural coconut pressed. Incense: Grade-A pressed with safe accelerant. BBQ: mix as needed.' },
    ],
  },

  // ============== Newly written long-form articles ==============

  {
    id: 'wholesale-charcoal-jeddah',
    titleAr: 'فحم بالجملة في جدة — دليل المشتري للمطاعم والمقاهي والموزّعين',
    titleEn: 'Wholesale Charcoal in Jeddah — A Buyer\'s Guide for Restaurants, Cafés & Distributors',
    excerptAr: 'الأسعار، الحد الأدنى للطلب، شروط الدفع، التوصيل داخل جدة والمنطقة الغربية، وكيف تتفاوض كموزّع ذكي.',
    excerptEn: 'Pricing, MOQ, payment terms, delivery within Jeddah and the Western Region, and how to negotiate as a smart distributor.',
    date: '2026-06-12',
    readMin: 8,
    category: 'الجملة',
    keywords: ['فحم بالجملة جدة', 'فحم جملة السعودية', 'مورد فحم جدة', 'فحم مطاعم', 'فحم مقاهي شيشة'],
    image: imgWholesale,
    contentAr: [
      { h: 'لماذا جدة مركز فحم الخليج', p: 'موقع جدة على ميناء البحر الأحمر يجعلها أقرب نقطة استيراد لفحم جوز الهند الإندونيسي والمالاوي، وأقرب نقطة تصدير للفحم السعودي للخليج وأفريقيا. هذا يخلق ميزة سعر هيكلية للموزّع الذي يشتري من جدة بدل الرياض أو الدمام.' },
      { h: 'الحد الأدنى للطلب (MOQ)', p: 'الموزّعون الجادون يبدأون من 500 كجم لخلطة واحدة، أو 1,000 كجم لخلطة متعددة المنتجات. المطاعم والمقاهي يبدأون عادةً من 100 كجم شهرياً. فحم النخلة يقدم سعراً موزّعاً تنازلياً عند 500 / 1,000 / 5,000 كجم.' },
      { h: 'هيكل التسعير', p: 'السعر يتكوّن من: تكلفة الخامة (60–65%)، التكربن والضغط (10–15%)، التعبئة والعلامة (8–12%)، اللوجستيات (5–10%)، الهامش. تجنّب الموردين الذين يخفّضون السعر دون شرح أي بند خفّضوا — غالباً تكون الخامة أو الكثافة.' },
      { h: 'شروط الدفع المعتادة', p: '50% مقدم + 50% عند التسليم للطلبات الأولى، تحويل T/T لطلبات الجملة، حساب آجل 30 يوماً بعد 3 طلبات ناجحة. لا تقبل أي مورّد يطلب 100% مقدم بدون عقد رسمي وسجل تجاري.' },
      { h: 'التوصيل داخل جدة والمنطقة الغربية', p: 'فحم النخلة يوصّل مجاناً داخل جدة للطلبات فوق 500 كجم، وبتعرفة ثابتة لمكة، الطائف، المدينة، ينبع، رابغ. التسليم خلال 48 ساعة من تأكيد الدفع للمخزون الجاهز.' },
      { h: 'كيف تتفاوض كموزّع ذكي', p: 'اطلب: عينة مجانية قبل الطلب الأول، شهادة مختبر لدفعتك تحديداً وليس عيّنة قديمة، ضمان استبدال الدفعات المعيبة، حق وقف الدفع إذا فشل اختبار الجودة عند الاستلام.' },
      { h: 'علامات المورّد الموثوق في جدة', p: 'سجل تجاري ساري، علامة تجارية مسجّلة، عنوان مستودع حقيقي يمكن زيارته، رقم ثابت + جوال + إيميل عمل، فواتير ضريبية رسمية بـ 15% VAT، QR لفحص الفاتورة.' },
      { h: 'الخلاصة', p: 'فحم النخلة يخدم أكثر من 120 موزّع ومطعم في جدة والمنطقة الغربية منذ 2010. تواصل معنا عبر صفحة /wholesale أو /contact لاستلام قائمة أسعار الجملة الكاملة بصيغة PDF.' },
    ],
    contentEn: [
      { h: 'Why Jeddah is the Gulf charcoal hub', p: 'Jeddah\'s Red Sea port location makes it the closest entry point for Indonesian and Malawi coconut charcoal, and the closest export point for Saudi charcoal to the Gulf and Africa — creating a structural price edge for distributors who source from Jeddah.' },
      { h: 'Typical MOQ', p: 'Serious distributors start at 500 kg single-SKU or 1,000 kg multi-SKU. Restaurants and cafés typically start at 100 kg/month. Palm Charcoal offers tiered pricing at 500 / 1,000 / 5,000 kg.' },
      { h: 'Pricing structure', p: 'Raw material 60–65%, carbonization & pressing 10–15%, packaging & branding 8–12%, logistics 5–10%, margin. Avoid suppliers who slash price without explaining which line they cut — usually it\'s raw material or density.' },
      { h: 'Standard payment terms', p: '50/50 split for first orders, T/T for wholesale, NET-30 after three successful orders. Never accept a supplier demanding 100% upfront without a formal contract and commercial registration.' },
      { h: 'Delivery in Jeddah & Western Region', p: 'Palm Charcoal delivers free within Jeddah for orders over 500 kg, with flat rates for Makkah, Taif, Madinah, Yanbu, and Rabigh. 48-hour delivery from payment confirmation on in-stock SKUs.' },
      { h: 'Negotiate like a pro', p: 'Demand: free sample before first order, lot-specific lab certificate (not an old reference sample), defect-batch replacement, payment hold-right if QC fails on arrival.' },
      { h: 'Trust signals for a Jeddah supplier', p: 'Valid CR, registered trademark, real warehouse address you can visit, landline + mobile + business email, 15% VAT-compliant invoices with QR.' },
      { h: 'Bottom line', p: 'Palm Charcoal has served 120+ distributors and restaurants across Jeddah since 2010. Reach us via /wholesale or /contact for the full PDF wholesale price list.' },
    ],
  },
  {
    id: 'coconut-charcoal-export',
    titleAr: 'فحم جوز الهند للتصدير من السعودية — المواصفات، التعبئة، والأسواق المستهدفة',
    titleEn: 'Coconut Shell Charcoal Export from Saudi Arabia — Specs, Packaging & Target Markets',
    excerptAr: 'كل ما يحتاجه المستورد الدولي: المواصفات الفنية، التعبئة المعتمدة، أكواد HS، الحاويات، ومتطلبات الأسواق الكبرى.',
    excerptEn: 'Everything an international importer needs: technical specs, certified packaging, HS codes, container loads, and major-market requirements.',
    date: '2026-06-18',
    readMin: 9,
    category: 'التصدير',
    keywords: ['تصدير فحم', 'فحم جوز الهند', 'coconut charcoal export', 'shisha charcoal supplier', 'FOB Jeddah'],
    image: imgExport,
    contentAr: [
      { h: 'لمحة عن الطلب العالمي', p: 'حجم سوق فحم جوز الهند المضغوط يتجاوز 1.8 مليار دولار سنوياً مع نموّ ~7% مدفوعاً بتوسّع المقاهي والشيشة في أوروبا وأمريكا الشمالية، وحظر بعض دول الاتحاد الأوروبي للفحم الخشبي الكلاسيكي. السعودية موقع لوجستي مثالي يجمع بين قُرب المصدر الإندونيسي وأسواق الخليج وأفريقيا وأوروبا.' },
      { h: 'المواصفات الفنية القياسية', p: 'كثافة 1.0–1.1 جم/سم³، رطوبة ≤5%، رماد ≤2.5%، كربون ثابت ≥75%، حرارة 7,000+ سعرة/جم، مدة احتراق 90+ دقيقة، حرارة سطح 700–800°م. فحم النخلة يوفّر شهادة مختبر طرف ثالث لكل دفعة تصدير.' },
      { h: 'المقاسات المعتمدة دولياً', p: '22×22×22mm، 25×25×25mm، 26×26×26mm، Flat 25×25×17mm. الكرتون القياسي 1 كجم يحتوي 72 قطعة (مقاس 25mm)، يُعبأ في كرتون رئيسي 10 كجم أو 20 كجم حسب طلب السوق.' },
      { h: 'كود HS الجمركي', p: 'الكود الموحّد للفحم النباتي المضغوط: 4402.90.00. بعض الدول تستخدم 3602.00.00 إذا احتوى مُسرّع إشعال. تحقّق مع وسيطك الجمركي قبل الشحن للتسعير الصحيح للرسوم الجمركية.' },
      { h: 'حمولة الحاويات', p: '20 قدم: 18–20 طن صافي (1,800–2,000 كرتون 10 كجم). 40 قدم HC: 24–26 طن صافي. التحميل يتم على باليتات خشبية معالجة ISPM-15 بطلب المستورد.' },
      { h: 'متطلبات الأسواق الكبرى', p: 'الاتحاد الأوروبي: مطابقة REACH + خلو من نترات البوتاسيوم + علامة CE. الولايات المتحدة: FDA لتصنيف الاستخدام الغذائي، شهادة FUMIGATION. اليابان: شهادة JAS + اختبار معادن ثقيلة. الخليج: SASO + شهادة منشأ سعودية.' },
      { h: 'العلامة الخاصة (Private Label / OEM)', p: 'فحم النخلة يقدّم تعبئة بعلامة المستورد بدءاً من 1,000 كجم: تصميم الكرتون، الباركود، الملصق الداخلي، اللغة المحلية، الشعار، QR لتتبع الدفعة. زمن التسليم 14–21 يوم من الدفعة الأولى.' },
      { h: 'لماذا فحم النخلة كمورد', p: 'مصنع معتمد في جدة منذ 2010، خبرة تصدير لأكثر من 20 دولة، عقود طويلة الأمد مع مستوردين في الإمارات وألمانيا واليابان، شهادات SASO وISO 9001، ومختبر داخلي لكل دفعة. اقرأ دليل التصدير الكامل في /export/guide.' },
    ],
    contentEn: [
      { h: 'Global demand snapshot', p: 'The compressed coconut charcoal market exceeds $1.8B/year, growing ~7% driven by shisha lounge expansion in Europe and North America and partial EU bans on classic wood charcoal. Saudi Arabia\'s logistics position bridges the Indonesian source, the Gulf, Africa, and Europe.' },
      { h: 'Standard technical specs', p: 'Density 1.0–1.1 g/cm³, moisture ≤5%, ash ≤2.5%, fixed carbon ≥75%, calorific value 7,000+ cal/g, burn time 90+ min, surface temp 700–800°C. Palm Charcoal provides a third-party lab certificate for every export lot.' },
      { h: 'Internationally accepted sizes', p: '22×22×22 mm, 25×25×25 mm, 26×26×26 mm, flat 25×25×17 mm. Standard 1 kg inner box contains 72 cubes (25 mm), packed in 10 kg or 20 kg master cartons per market preference.' },
      { h: 'Customs HS code', p: 'Compressed vegetable charcoal: 4402.90.00. Some countries use 3602.00.00 when an accelerant is present. Confirm with your customs broker for accurate duty calculation.' },
      { h: 'Container loading', p: '20\' container: 18–20 t net (~1,800–2,000 × 10 kg cartons). 40\' HC: 24–26 t net. Loaded on ISPM-15 heat-treated wooden pallets on request.' },
      { h: 'Major market requirements', p: 'EU: REACH compliance, no potassium nitrate, CE marking. USA: FDA for food-contact class, fumigation certificate. Japan: JAS + heavy-metals test. Gulf: SASO + Saudi certificate of origin.' },
      { h: 'Private Label / OEM', p: 'OEM packaging available from 1,000 kg: carton design, barcodes, inner label, local-language print, logo, batch-trace QR. Lead time 14–21 days from first order.' },
      { h: 'Why Palm Charcoal', p: 'Jeddah factory operating since 2010, export experience in 20+ countries, long-term contracts with importers in UAE, Germany and Japan, SASO + ISO 9001 certifications, in-house lab per batch. Full export protocol at /export/guide.' },
    ],
  },
  {
    id: 'bbq-tips',
    titleAr: 'أسرار الشواء الاحترافي بفحم النخلة — من توزيع الجمر إلى الضبط الدقيق',
    titleEn: 'Pro BBQ Tips with Palm Charcoal — From Ember Layout to Precision Control',
    excerptAr: 'من توزيع الجمر إلى ضبط الحرارة وتدخين اللحوم — نصائح يستخدمها أمهر الطباخين في السعودية والخليج.',
    excerptEn: 'From ember distribution to precision heat control and smoking — tips used by Saudi and Gulf master grillers.',
    date: '2025-03-21', readMin: 7, category: 'الشواء',
    keywords: ['فحم شواء', 'BBQ', 'شواء سعودي', 'فحم كباب', 'شواء لحم'],
    image: imgBbq,
    contentAr: [
      { h: 'اختر فحماً بكثافة عالية', p: 'فحم الشواء الجيد يجب أن يتجاوز كثافة 1.0 جم/سم³ ليتحمّل التقليب وعدم التفتّت. فحم النخلة للشواء مصنوع من خشب الأكاسيا والسمر السعودي بكثافة 1.05 جم/سم³.' },
      { h: 'طريقة "المنطقتين"', p: 'وزّع الجمر في نصف الشواية فقط، واترك النصف الآخر فارغاً. هذا يمنحك منطقة حرارة مباشرة (260°م) للتحمير، ومنطقة غير مباشرة (140–160°م) لإكمال طهي الداخل. أهم تقنية لطبخ قطع سميكة بدون حرق السطح.' },
      { h: 'تحضير الجمر', p: 'استخدم Chimney Starter (مشعلة هواء) بدل سوائل الإشعال. 15–20 دقيقة كافية حتى يكسو الرماد الرمادي كل القطع. الفحم الجاهز يكون متوهّجاً برتقالياً تحت طبقة رمادية ناعمة.' },
      { h: 'قاعدة المسافة', p: 'ضع شبكة الشواء على ارتفاع 12–15 سم من الجمر للحوم الحمراء (كباب، ستيك)، و8–10 سم للأسماك والدجاج، و20 سم لتدخين بطيء لقطع كبيرة.' },
      { h: 'تحكّم بالأكسجين', p: 'فتحات الهواء السفلية تتحكّم بكمية الأكسجين الواصلة للجمر، والعلوية تخرج الدخان. لزيادة الحرارة افتح السفلية كاملة. لتخفيضها أغلق السفلية للنصف. لا تغلق العلوية أبداً بالكامل (خطر تراكم CO).' },
      { h: 'إضافة نكهة الدخان', p: 'انقع قطع خشب الزيتون أو المسكيت في الماء 30 دقيقة، ثم ضعها على الجمر مباشرة في آخر 15 دقيقة من الشوي. تعطي اللحم نكهة دخان طبيعية بدون الحاجة لتوابل صناعية.' },
      { h: 'الراحة قبل التقديم', p: 'بعد رفع اللحم من الشواية، اتركه يرتاح 5–8 دقائق تحت ورقة ألمنيوم. تتوزّع العصارات داخل النسيج العضلي، فيصبح اللحم طريّاً وغنياً عند القطع.' },
    ],
    contentEn: [
      { h: 'Pick high-density charcoal', p: 'Quality BBQ charcoal should exceed 1.0 g/cm³ density to resist crumbling under tongs. Palm Charcoal BBQ is made from Saudi acacia and samar wood at 1.05 g/cm³.' },
      { h: 'The two-zone method', p: 'Spread embers across half the grill, leaving the other half empty. Direct heat (260°C) for searing; indirect (140–160°C) to finish cooking through. Essential for thick cuts.' },
      { h: 'Ember prep', p: 'Use a chimney starter, not lighter fluid. 15–20 minutes is enough until grey ash coats every piece. Ready coal glows orange under a soft grey film.' },
      { h: 'Distance rule', p: 'Set the grate 12–15 cm above embers for red meat, 8–10 cm for fish and chicken, 20 cm for slow-smoking large cuts.' },
      { h: 'Oxygen control', p: 'Bottom vents control oxygen to the embers; top vents release smoke. Open bottom fully to raise heat; halve it to lower. Never fully close the top (CO buildup risk).' },
      { h: 'Smoke flavor', p: 'Soak olive or mesquite wood chips in water 30 min, then drop on embers in the last 15 min of cooking for natural smoke without artificial spices.' },
      { h: 'Rest before serving', p: 'Let meat rest 5–8 min under foil after grilling. Juices redistribute through the muscle fiber, giving you a tender, rich bite.' },
    ],
  },
  {
    id: 'export-quality',
    titleAr: 'كيف نضمن الجودة في كل شحنة تصدير؟ بروتوكول الفحص الكامل',
    titleEn: 'How We Guarantee Quality in Every Export Shipment — The Full QC Protocol',
    excerptAr: 'نظرة داخل عمليات ضبط الجودة لدينا قبل خروج كل حاوية: العينة، الاختبار، التوثيق، وحقّ الرفض للمستورد.',
    excerptEn: 'Inside our quality control before every container leaves: sampling, lab testing, documentation, and importer right-of-rejection.',
    date: '2025-04-08', readMin: 6, category: 'التصدير',
    keywords: ['تصدير فحم', 'charcoal export', 'ضمان جودة فحم', 'lab certificate'],
    image: imgQuality,
    contentAr: [
      { h: 'مرحلة الاستلام', p: 'كل دفعة خامة (قشر جوز هند، خشب) تخضع لفحص بصري ومختبري قبل دخول المصنع: نسبة الرطوبة، الشوائب، الكثافة، خلوّها من الأملاح. ما يفشل يُرفض ويُعاد للمورد.' },
      { h: 'مرحلة التكربن', p: 'نراقب درجة حرارة الأفران كل 30 دقيقة. التكربن الناقص يعني فحم رخو، والزائد يعني فحم هش. النطاق الذهبي: 580°م لجوز الهند، 620°م لأخشاب الأكاسيا.' },
      { h: 'مرحلة الضغط', p: 'مطابع هيدروليكية بضغط 2,000 طن تضمن كثافة موحّدة 1.05 جم/سم³. عيّنات عشوائية تُؤخذ كل 30 دقيقة من خط الإنتاج لقياس الأبعاد والوزن.' },
      { h: 'الاختبار المختبري النهائي', p: 'لكل دفعة تصدير: اختبار رطوبة، رماد، كربون ثابت، حرارة، مدة احتراق، حرارة سطح، ووجود معادن ثقيلة. النتائج تُرفق في شهادة المختبر التي تُسلَّم للمستورد قبل الشحن.' },
      { h: 'التعبئة والتدقيق البصري', p: 'كل كرتون يُفحص للتأكد من اكتمال الكمية (72 قطعة)، سلامة التغليف، الباركود، وصحة الملصق. عينة عشوائية 1% من الكرتونات تُفتح وتُعدّ يدوياً.' },
      { h: 'التحميل والإغلاق', p: 'الحاوية تُحمَّل تحت إشراف مسؤول جودة، تُلتقط صور للتحميل، ويُغلَق رقم Seal فريد يُسجَّل في بوليصة الشحن. أي اختلاف بين الرقم والوصول يعني الحاوية فُتحت في الطريق.' },
      { h: 'حقّ المستورد', p: 'كل عقد تصدير مع فحم النخلة يشمل: حقّ الرفض خلال 7 أيام من الوصول إذا فشلت العيّنة في إعادة اختبار طرف ثالث، استبدال مجاني للدفعات المعيبة، وتعويض كامل لرسوم الجمارك المدفوعة على الدفعة المرفوضة.' },
    ],
    contentEn: [
      { h: 'Intake', p: 'Every raw-material lot (coconut shells, wood) is visually and lab-tested before entering the factory: moisture, impurities, density, salt content. Failed lots are rejected back to supplier.' },
      { h: 'Carbonization', p: 'Furnace temperature is logged every 30 min. Under-carbonized = soft charcoal; over = brittle. Golden range: 580°C for coconut, 620°C for acacia.' },
      { h: 'Pressing', p: 'Hydraulic presses at 2,000 t ensure uniform 1.05 g/cm³ density. Random samples are pulled every 30 min to measure dimensions and weight.' },
      { h: 'Final lab test', p: 'Every export lot: moisture, ash, fixed carbon, calorific value, burn time, surface temperature, heavy metals. Results are attached to the lab certificate handed to the importer pre-shipment.' },
      { h: 'Packaging audit', p: 'Each carton is checked for count (72 pcs), seal integrity, barcode, label correctness. A random 1% sample is opened and manually re-counted.' },
      { h: 'Loading & sealing', p: 'Containers load under a QC officer\'s supervision, loading photos are taken, and a unique seal number is logged on the bill of lading. Any mismatch on arrival means the container was opened en route.' },
      { h: 'Importer rights', p: 'Every Palm Charcoal export contract includes: 7-day right of rejection after arrival if a third-party retest fails, free replacement of defective lots, and full reimbursement of customs duties paid on a rejected lot.' },
    ],
  },
  {
    id: 'storage',
    titleAr: 'تخزين الفحم — كيف تحافظ على جودته من المصنع حتى الجلسة',
    titleEn: 'Storing Charcoal — Keep Quality Intact from Factory to Session',
    excerptAr: 'الرطوبة عدو الفحم. تعرّف على ظروف التخزين المثالية لكلٍّ من المستهلك والموزّع.',
    excerptEn: 'Moisture is charcoal\'s enemy. Learn ideal storage for consumers and distributors alike.',
    date: '2025-06-02', readMin: 4, category: 'إرشادات',
    keywords: ['تخزين فحم', 'حفظ فحم', 'رطوبة فحم', 'فحم مخزن'],
    image: imgStorage,
    contentAr: [
      { h: 'لماذا الرطوبة هي العدو', p: 'الفحم مادة مسامية تمتص الرطوبة من الهواء. كل 1% زيادة في الرطوبة تخفّض الحرارة 30°م وتزيد زمن الإشعال 40%. فحم تخزين سيء يُشعل بصعوبة ويُطلق دخاناً أبيض.' },
      { h: 'ظروف التخزين المثالية', p: 'حرارة 15–25°م، رطوبة نسبية ≤55%، بعيداً عن أشعة الشمس المباشرة، بعيداً عن مصادر الحرارة والمواد القابلة للاشتعال، على باليتات خشبية مرفوعة 10 سم عن الأرض.' },
      { h: 'للمستهلك المنزلي', p: 'احتفظ بالكرتون مغلقاً، وضعه في مكان جاف داخل المنزل (ليس في المخزن الخارجي أو المرآب). إذا فُتح، ضع قطع الفحم في حاوية بلاستيكية محكمة الإغلاق مع كيس سيليكا للامتصاص.' },
      { h: 'للموزّع والمستودع', p: 'دوران المخزون FIFO (الأقدم يخرج أولاً)، فحص رطوبة شهري بجهاز Moisture Meter، إعادة تغليف أي كرتون تظهر فيه علامات تلف، وعدم تخزين الفحم بجوار مواد ذات روائح قوية لأنه يمتصها.' },
      { h: 'علامات الفحم التالف', p: 'فُتات ناعم في قاع الكرتون، تغيّر لون السطح من أسود لامع إلى رمادي باهت، ثقل غير معتاد عند الرفع (دلالة امتصاص ماء)، صعوبة في الإشعال. إذا ظهرت هذه العلامات: لا تبيعه — استبدله.' },
    ],
    contentEn: [
      { h: 'Why moisture is the enemy', p: 'Charcoal is porous and absorbs humidity. Each 1% moisture increase drops temperature 30°C and adds 40% to ignition time. Poorly stored charcoal lights with difficulty and emits white smoke.' },
      { h: 'Ideal storage conditions', p: '15–25°C, ≤55% relative humidity, away from direct sun, away from heat sources and flammables, on wood pallets 10 cm off the floor.' },
      { h: 'For home consumers', p: 'Keep the carton sealed in a dry indoor spot (not in an external storeroom or garage). Once opened, transfer to an airtight plastic bin with a silica pack.' },
      { h: 'For distributors / warehouses', p: 'FIFO stock rotation, monthly moisture checks with a meter, repack any visibly damaged carton, and never store charcoal near strong-smelling materials (it absorbs odors).' },
      { h: 'Signs of damaged stock', p: 'Fine dust at carton bottom, surface color shifting from glossy black to dull grey, unusual weight (water absorption), hard to ignite. If you see these: do not sell — replace.' },
    ],
  },
];

export const getArticle = (id: string) => articles.find((a) => a.id === id);
