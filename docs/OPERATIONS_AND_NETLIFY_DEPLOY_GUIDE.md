# دليل التشغيل والنشر والاختبار — منصة فحم النخلة (Operations & Netlify Deploy Guide)

**المستودع:** `https://github.com/hamid967/nakhlacoal`  
**الموقع الرسمي:** `https://alnakhlacoal.com`  
**إصدار Node.js المطلوب:** `22`

---

## 1. إعداد فرع التطوير وإصلاح ملفات القفل (Lockfiles)

نفّذ الأوامر التالية محلياً على جهازك بعد سحب التعديلات:

```bash
git checkout -b fix/enterprise-quote-only-2026-12-24

# مواءمة @vitest/ui مع vitest 3.x لتجنب تعارض peer dependencies عند npm ci
npm pkg set devDependencies.@vitest/ui="^3.2.4"

# إعادة توليد package-lock.json و bun.lock وتشغيل جميع الفحوص
chmod +x scripts/repair-lockfiles.sh
./scripts/repair-lockfiles.sh
```

> تحقق من وجود `package-lock.json` و`bun.lock` في التغييرات قبل الرفع إلى GitHub لأن `netlify.toml` وGitHub Actions تعتمد على `npm ci`.

---

## 2. تطبيق تحديثات قاعدة البيانات والأمان في Supabase

### أ) تنفيذ الترحيل (Migration)
```bash
# اربط المشروع الحي إن لم يكن مربوطاً
npx supabase link --project-ref <YOUR_SUPABASE_PROJECT_REF>

# نفّذ الترحيل الجديد
npx supabase db push
```
الملف المطلوب تطبيقه:
- `supabase/migrations/20261224010000_admin_module_state.sql`

### ب) تعطيل دالة الدفع الإلكتروني في الإنتاج
```bash
npx supabase functions deploy payments-create-session --no-verify-jwt=false
```
> لا تحذف دوال `payments-webhook` أو `payments-refund` لأنها تبقى مخصصة للسجلات والعمليات التاريخية فقط.

### ج) فحص الأمان وRLS والمصادقة الثنائية (MFA)
نفّذ الاستعلامات الموجودة أسفل ملف Migration في **Supabase SQL Editor** للتأكد من:
1. تفعيل `rowsecurity = true` على `admin_module_state`, `orders`, `quote_requests`, `payments`, `invoices`, `user_roles`, `activity_log`.
2. منع الدور `anon` من قراءة أو تعديل `admin_module_state`.
3. مراجعة قائمة حسابات `admin` و`super_admin` وتفعيل **TOTP MFA** لكل حساب إداري من لوحة Supabase Auth.
4. التأكد من تفعيل تعطيل التسجيل العام الإداري (منع منح دور `admin` من الواجهة).

---

## 3. متغيرات البيئة المطلوبة في Netlify

اضبط المتغيرات التالية في **Netlify → Site configuration → Environment variables**:

- `VITE_SUPABASE_URL` — رابط مشروع Supabase
- `VITE_SUPABASE_PUBLISHABLE_KEY` — المفتاح العام (Anon/Publishable)
- `GEMINI_API_KEY` — **سري للخادم فقط** (لا تضف بادئة `VITE_` أبداً)
- `NODE_VERSION=22`

> ملاحظة: لا تُدرج `SUPABASE_SERVICE_ROLE_KEY` في أي متغير يبدأ بـ `VITE_`.

---

## 4. خطوات الدفع وفتح Pull Request والدمج في `main`

```bash
git add -A
git commit -m "feat(enterprise): quote-only checkout, Supabase admin state, security hardening"
git push -u origin fix/enterprise-quote-only-2026-12-24
```

بعد فتح Pull Request على GitHub:
1. تأكد من نجاح جميع اختبارات GitHub Actions (`lhci.yml` و`og-audit.yml` على Node 22).
2. اختبر **Deploy Preview** في Netlify على الجوال والكمبيوتر:
   - الرئيسية `/` وصفحات المنتجات `/products/coconut`.
   - السلة وإرسال طلب عرض سعر `/checkout` (التأكد من غياب الدفع الإلكتروني بالبطاقة، وحفظ الطلب في `orders`، وتنزيل PDF، وروابط واتساب `+966540060085` والبريد `sale@alnakhlacoal.com`).
   - لوحة الإدارة `/admin` (صفحات التصنيفات، الموردين، الشهادات، الجودة، التصدير) والتأكد من الحفظ في Supabase دون أخطاء.
3. بعد نجاح جميع الفحوص، ادمج الفرع في `main`.

---

## 5. خطة التراجع السريع (Rollback Plan)

- **Netlify:** افتح تبويب **Deploys** ثم اختر آخر نشر مستقر واضغط **Publish deploy**.
- **Supabase Function:** أعد نشر النسخة السابقة من Git commit المرجعي في حال الحاجة.
- **قاعدة البيانات:** جدول `admin_module_state` إضافي ولا يعدّل أو يحذف أي جداول قائمة (`orders`, `payments`, `invoices`)، لذا فإن التراجع عن الواجهة آمن تماماً ولا يفقد أي بيانات تاريخية.

---

## 6. متابعة الأداء وSEO بعد النشر

بعد النشر على `https://alnakhlacoal.com`:
1. شغّل قياس Lighthouse الفعلي على الجوال وسطح المكتب للتحقق من تحقيق Core Web Vitals واستهداف نتيجة **90+**.
2. أرسل `https://alnakhlacoal.com/sitemap.xml` في **Google Search Console**.
3. تحقق من قراءة `https://alnakhlacoal.com/robots.txt` وعدم أرشفة `/checkout`, `/portal`, `/admin`, `/order-tracking`.
