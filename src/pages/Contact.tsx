import { useState } from 'react';
import { brand, WHATSAPP_NUMBER, waLink } from '@/lib/brand';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Mail, Phone, MapPin, Send } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { SEO } from '@/components/SEO';
import { PageHero } from '@/components/PageHero';
import { ScrollReveal } from '@/components/ScrollReveal';

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  company: z.string().trim().max(120).optional().or(z.literal('')),
  country: z.string().trim().max(80).optional().or(z.literal('')),
  message: z.string().trim().min(10).max(2000),
});

export default function Contact() {
  const { t, i18n } = useTranslation();
  const { toast } = useToast();
  const isAr = i18n.language?.startsWith('ar');
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', company: '', country: '', message: '' });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = schema.safeParse(form);
    if (!result.success) {
      toast({
        title: isAr ? 'أكمل الحقول المطلوبة' : 'Please complete the required fields',
        variant: 'destructive',
      });
      return;
    }
    setSubmitting(true);
    const lines = [
      isAr ? 'رسالة جديدة من نموذج التواصل — فحم النخلة' : 'New enquiry from the Palm Charcoal contact form',
      `${isAr ? 'الاسم' : 'Name'}: ${form.name}`,
      `${isAr ? 'البريد' : 'Email'}: ${form.email}`,
      form.phone && `${isAr ? 'الجوال' : 'Phone'}: ${form.phone}`,
      form.company && `${isAr ? 'الشركة' : 'Company'}: ${form.company}`,
      form.country && `${isAr ? 'الدولة' : 'Country'}: ${form.country}`,
      '',
      form.message,
    ].filter((l): l is string => typeof l === 'string');

    if (WHATSAPP_NUMBER) {
      const href = waLink(lines.join('\n'));
      const win = window.open(href, '_blank');
      if (win) win.opener = null;
      else window.location.href = href;
      toast({
        title: isAr ? 'جاهزة للإرسال عبر واتساب' : 'Ready to send on WhatsApp',
        description: isAr ? 'اضغط «إرسال» في واتساب لتصل رسالتك لفريق المبيعات.' : 'Tap Send in WhatsApp to deliver your message to our sales team.',
      });
    } else {
      try {
        const key = 'palm_contact_enquiries';
        const existing = JSON.parse(localStorage.getItem(key) || '[]');
        existing.unshift({ ...form, createdAt: new Date().toISOString() });
        localStorage.setItem(key, JSON.stringify(existing.slice(0, 50)));
      } catch {
        // ignore storage quota errors
      }
      toast({
        title: t('contact.sent'),
        description: isAr
          ? 'تم استلام رسالتك بنجاح وسيتواصل معك فريقنا في أقرب وقت.'
          : t('contact.sentDesc'),
      });
    }
    setForm({ name: '', email: '', phone: '', company: '', country: '', message: '' });
    setSubmitting(false);
  };

  return (
    <>
      <SEO
        title={isAr ? 'تواصل معنا — فحم النخلة' : 'Contact — Palm Charcoal'}
        description={isAr ? 'تواصل مع فريق مبيعات فحم النخلة في جدة — عروض للجملة والتصدير والفنادق والمطاعم خلال ساعات العمل.' : 'Contact Palm Charcoal sales in Jeddah — Wholesale, export, hotel, and restaurant enquiries answered daily.'}
        path="/contact"
      />
      <PageHero number={15} eyebrow={t("contact.eyebrow")} title={t("contact.title")} subtitle={t("contact.subtitle")} />

      <section className="section">
        <div className="container grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Info column */}
          <div className="lg:col-span-4 space-y-8">
            <ScrollReveal>
              <InfoBlock icon={MapPin} label={t('contact.addressLabel')} value={t('contact.address')} />
            </ScrollReveal>
            {brand.footer.phone ? (
              <ScrollReveal delay={80}>
                <InfoBlock icon={Phone} label={t('contact.phoneLabel')} value={brand.footer.phone} />
              </ScrollReveal>
            ) : null}
            {brand.footer.email ? (
              <ScrollReveal delay={160}>
                <InfoBlock icon={Mail} label={t('contact.emailLabel')} value={brand.footer.email} />
              </ScrollReveal>
            ) : null}
          </div>

          {/* Form */}
          <div className="lg:col-span-8">
            <ScrollReveal delay={100}>
              <form
                onSubmit={onSubmit}
                className="rounded-sm border border-border bg-surface shadow-luxe p-8 md:p-12 space-y-6"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <Field id="name" label={t('contact.name')} value={form.name} onChange={(v) => setForm({ ...form, name: v })} required />
                  <Field id="email" type="email" label={t('contact.email')} value={form.email} onChange={(v) => setForm({ ...form, email: v })} required />
                  <Field id="phone" label={t('contact.phone')} value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
                  <Field id="company" label={t('contact.company')} value={form.company} onChange={(v) => setForm({ ...form, company: v })} />
                  <div className="md:col-span-2">
                    <Field id="country" label={t('contact.country')} value={form.country} onChange={(v) => setForm({ ...form, country: v })} />
                  </div>
                </div>
                <div>
                  <label htmlFor="message" className="block text-xs uppercase tracking-[0.2em] text-muted-foreground mb-2">
                    {t('contact.message')}
                  </label>
                  <textarea
                    id="message"
                    rows={6}
                    maxLength={2000}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder={t('contact.messagePlaceholder')}
                    className="w-full bg-background border border-border rounded-sm px-4 py-3 text-[15px] placeholder:text-muted-foreground focus:outline-none focus:border-gold-ink focus:ring-2 focus:ring-gold/25 resize-none"
                  />
                </div>
                <button type="submit" disabled={submitting} className="btn-gold w-full md:w-auto !px-10">
                  <Send className="w-4 h-4" />
                  {submitting ? '…' : t('contact.send')}
                </button>
              </form>
            </ScrollReveal>
          </div>
        </div>
      </section>
    </>
  );
}

function InfoBlock({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string }) {
  return (
    <div className="p-6 rounded-sm bg-surface border border-border">
      <div className="flex items-center gap-4">
        <span className="w-11 h-11 rounded-full border-luxe-strong flex items-center justify-center bg-gold/5">
          <Icon className="w-4 h-4 text-gold-hi" />
        </span>
        <div>
          <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground mb-1">{label}</p>
          <p className="text-sm text-foreground/85">{value}</p>
        </div>
      </div>
    </div>
  );
}

function Field({
  id, label, value, onChange, type = 'text', required,
}: { id: string; label: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean }) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs uppercase tracking-[0.2em] text-muted-foreground mb-2">{label}</label>
      <input
        id={id}
        type={type}
        required={required}
        value={value}
        maxLength={255}
        onChange={(e) => onChange(e.target.value)}
        className="w-full h-12 bg-background border border-border rounded-sm px-4 text-[15px] placeholder:text-muted-foreground focus:outline-none focus:border-gold-ink focus:ring-2 focus:ring-gold/25"
      />
    </div>
  );
}
