# تقرير الإصلاح والتطوير الشامل — منصة فحم النخلة (Enterprise Repair Report)

**التاريخ:** 2026-12-24  
**المنصة:** `https://alnakhlacoal.com`  
**المستودع المرجعي:** `https://github.com/hamid967/nakhlacoal`  
**قنوات المبيعات الرسمية المعتمدة:**
- واتساب المبيعات: `+966540060085`
- البريد الإلكتروني الرسمي: `sale@alnakhlacoal.com`

---

## 1. ملخص تنفيذي

تم تنفيذ مرحلة الإصلاح والتطوير الشامل دون إعادة بناء المشروع من الصفر أو حذف البيانات التاريخية، مع التركيز على تحويل مسار المبيعات إلى **نظام عروض أسعار فقط (Quote-Only)**، وإلغاء الاعتماد على `localStorage` والبيانات التجريبية في وحدات لوحة الإدارة الأساسية، وتفعيل الضوابط الأمنية في الخادم وقاعدة البيانات، ومواءمة المساعد الذكي (Gemini) مع المواصفات والأسعار الموحّدة في الكتالوج، وتجهيز ملفات التشغيل والنشر على GitHub / Supabase / Netlify.

---

## 2. المشاكل المكتشفة والإصلاحات المنفذة

### أولاً: قنوات التواصل الرسمية
- **الإجراء:** تفعيل القنوات الرسمية في `src/lib/brand.ts` (`phone: '+966540060085'`, `whatsapp: 'https://wa.me/966540060085'`, `email: 'sale@alnakhlacoal.com'`, `WHATSAPP_NUMBER = '966540060085'`).
- **البيانات المنظمة (SEO):** تحديث JSON-LD (`Organization` و`LocalBusiness`) في `index.html` بإضافة `telephone` و`email` و`contactPoint`.

### ثانياً: نظام المبيعات (التحويل الكامل إلى Quote-Only)
- **تعطيل الدفع الإلكتروني من الخادم:** تحويل دالة `supabase/functions/payments-create-session/index.ts` لإرجاع `HTTP 410 Gone` برسالة واضحة توجّه إلى نظام عروض الأسعار والتواصل مع المبيعات، مع **الحفاظ** على دوال `payments-webhook` و`payments-refund` وسجلات `payments`/`invoices` التاريخية دون مساس.
- **تحويل سلة المشتريات وإتمام الطلب:**
  - تحديث `src/pages/Checkout.tsx` لإزالة خيار `moyasar` واستدعاء `payments-create-session` واستبداله بخيار `sales_coordination` (التنسيق مع المبيعات خارج الموقع).
  - **إلزام الحفظ الفعلي في Supabase:** عند تفعيل `isSupabaseConfigured`، يُوقف التأكيد وتظهر رسالة خطأ صريحة في حال فشل إدراج السجل في `orders`. وفي وضع العرض المحلي غير المتصل، يظهر تنبيه واضح بأن البيانات لم تُحفظ في قاعدة البيانات.
  - إضافة أزرار **عرض/تنزيل عرض السعر بصيغة PDF**، و**الإرسال عبر واتساب (`+966540060085`)**، و**الإرسال عبر البريد الرسمي (`sale@alnakhlacoal.com`)**.
- **تحديث الأدوات المساندة والأسئلة الشائعة:**
  - `src/components/CartDrawer.tsx`: تحديث المسميات لطلب عرض السعر وإضافة زر مباشر لإرسال السلة عبر البريد الرسمي.
  - `src/lib/whatsappOrder.ts`: دعم `sales_coordination` وإضافة دالة `buildOrderEmailUrl()`.
  - `src/lib/recentOrders.ts` و`src/components/commerce/PrintableInvoiceModal.tsx` و`src/portal/pages/Payments.tsx`: دعم `sales_coordination` مع الإبقاء على `moyasar` للعرض التاريخي فقط.
  - `src/pages/Faq.tsx`: تحديث إجابات طرق الدفع (بالعربية والإنجليزية) لتعكس إيقاف الدفع الإلكتروني والتنسيق مع المبيعات خارج الموقع.

### ثالثاً: لوحة الإدارة وقاعدة البيانات (إزالة `localStorage` والبيانات التجريبية)
- **ترحيل قاعدة البيانات (Migration):** إنشاء `supabase/migrations/20261224010000_admin_module_state.sql` يتضمن:
  - جدول `public.admin_module_state` لتخزين حالة الوحدات الإدارية بصيغة `jsonb` مع رقم إصدار `version` للتحكم في التزامن المتفائل (Optimistic Concurrency).
  - سياسات RLS صارمة تقتصر على `admin` و`super_admin` عبر `public.has_role(auth.uid(), ...)`، وحجب تام عن `anon`.
  - دالة `public.save_admin_module_state(...)` بصلاحية `SECURITY DEFINER` تمنع الكتابة فوق تعديلات جلسة أخرى (`version_conflict`) وتسجّل كل عملية حفظ في `public.activity_log`.
- **خطاف المزامنة المشترك:** إنشاء `src/admin/hooks/useAdminModuleState.ts` ومكوّن `src/admin/components/AdminSyncBanner.tsx` (بدون أي كتابة في `localStorage` وبدون أي تعبئة تلقائية ببيانات تجريبية).
- **تحديث الوحدات الإدارية الخمس:**
  - `src/admin/pages/Categories.tsx`
  - `src/admin/pages/Suppliers.tsx`
  - `src/admin/pages/Certificates.tsx`
  - `src/admin/pages/Quality.tsx`
  - `src/admin/pages/Export.tsx`

### رابعاً: الأمان والمراقبة في الخادم
- إضافة تقييد معدل الطلبات (Rate Limiting) لكل عنوان IP في `server.ts` على مسارات المساعد (`copilot`: 20 طلب/دقيقة، `assistant`: 30 طلب/دقيقة).
- إضافة ترويسات الأمان الأساسية (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`) وتقليص حد حجم JSON إلى `512kb`.
- إبقاء جميع مفاتيح API (`GEMINI_API_KEY`) في الخادم فقط دون أي حقول لإدخالها في الواجهة.

### خامساً: المساعد الذكي (Gemini)
- ربط `server/geminiAssistant.ts` مباشرة بمصادر البيانات المعتمدة `src/data/charcoalSpecs.ts` (`BENCHMARK_SPECS`, `PRODUCT_SPECS`) و`src/data/pricing.ts` (`PRICING`, `VAT_RATE`).
- تضمين قواعد صارمة لمنع اختلاق الأسعار أو المواصفات، والتأكيد على سياسة **Quote-Only / الدفع خارج الموقع**، وتوجيه العميل للقنوات الرسمية (`+966540060085` و`sale@alnakhlacoal.com` و`/quote`).
- التحقق البرمجي الفعلي من نص التعليمات (`LEN: 5121`, وجود الهاتف والبريد وسياسة إلغاء الدفع الإلكتروني).

### سادساً: SEO وCI/CD وملفات القفل
- `public/robots.txt`: منع أرشفة المسارات الخاصة (`/checkout`, `/portal`, `/portal/`, `/order-tracking`).
- `public/sitemap.xml`: تحديث `lastmod` إلى `2026-12-24` للمسارات الأساسية المحدّثة.
- `.github/workflows/lhci.yml` و`.github/workflows/og-audit.yml`: توحيد إصدار Node.js إلى **22** ليتطابق مع إعدادات `netlify.toml`.
- `scripts/repair-lockfiles.sh`: إنشاء سكربت قابل للتنفيذ لإعادة توليد `package-lock.json` و`bun.lock` وتشغيل فحوص الجودة والبناء بالترتيب الصحيح.

---

## 3. نتائج التحقق والاختبار

| الفحص | النتيجة | التفاصيل |
| --- | --- | --- |
| فحص TypeScript (`npx tsc -p tsconfig.app.json --noEmit`) | نجح (`exit 0`) | بعد تصحيح `brand.footer.email` و`replace` المتوافق مع ES2020 وحالة `sales_coordination` في `Payments.tsx` |
| فحص ESLint (`npx eslint . --quiet`) | نجح (`exit 0`) | 0 أخطاء |
| اختبارات Vitest (`npm test`) | نجح (`12/12` ملف، `68/68` اختبار) | بما في ذلك اختبارات المواصفات والهوية وتبديل المظهر |
| فحص تعليمات Gemini (`tsx`) | نجح (`exit 0`) | وجود الهاتف الرسمي والبريد وسياسة إلغاء الدفع الإلكتروني |
| فحص سكربت القفل (`bash -n scripts/repair-lockfiles.sh`) | نجح (`exit 0`) | صياغة سليمة وقابل للتنفيذ |

---

## 4. ملاحظات صريحة حول حدود البيئة الحالية

بسبب عدم توفر مستودع `.git` أو مفاتيح اتصال حية بحسابات **GitHub** أو **Supabase** أو **Netlify** داخل بيئة التطوير هذه:
1. لم يتم دفع فرع أو فتح Pull Request تلقائياً على `hamid967/nakhlacoal`.
2. لم يتم تنفيذ الـ Migration (`20261224010000_admin_module_state.sql`) أو إعادة نشر الدالة `payments-create-session` على مشروع Supabase الحي.
3. لم يتم نشر نسخة الإنتاج مباشرة على Netlify أو تشغيل Lighthouse الحي على `https://alnakhlacoal.com`.
4. تم توثيق خطوات التنفيذ الدقيقة خطوة بخطوة في الملف: `docs/OPERATIONS_AND_NETLIFY_DEPLOY_GUIDE.md`.

### ملاحظة مهمة قبل تشغيل `npm ci` في CI/Netlify
- تم رصد غياب ملف `package-lock.json` وتباين إصدار `@vitest/ui` (`^4.1.9`) مع `vitest` (`^3.2.4`) في `package.json`. يُوصى بمواءمة `@vitest/ui` إلى `^3.2.4` محلياً ثم تشغيل `./scripts/repair-lockfiles.sh` قبل الدفع إلى الفرع.
