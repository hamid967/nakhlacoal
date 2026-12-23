import { useEffect, useState } from 'react';
import { MapPinned, Plus, Trash2, CheckCircle2, Phone, Building2, Edit3, X } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

export type SavedAddress = {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  city: string;
  district: string;
  street: string;
  notes?: string;
  isDefault?: boolean;
};

const SAUDI_CITIES = [
  'جدة',
  'الرياض',
  'مكة المكرمة',
  'المدينة المنورة',
  'الدمام',
  'الخبر',
  'الطائف',
  'أبها',
  'تبوك',
  'القصيم',
  'حائل',
  'الأحساء',
];

const EMPTY_FORM: Omit<SavedAddress, 'id'> = {
  label: 'المستودع / الفرع الرئيسي',
  recipient: '',
  phone: '',
  city: 'جدة',
  district: '',
  street: '',
  notes: '',
  isDefault: false,
};

function storageKey(userId?: string | null) {
  return `palm-portal-addresses-v1:${userId || 'guest'}`;
}

export default function PortalAddresses() {
  const { user } = useAuth();
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<SavedAddress, 'id'>>(EMPTY_FORM);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey(user?.id));
      if (raw) {
        const parsed = JSON.parse(raw) as SavedAddress[];
        if (Array.isArray(parsed)) {
          setAddresses(parsed);
          return;
        }
      }
      setAddresses([]);
    } catch {
      setAddresses([]);
    }
  }, [user?.id]);

  const persist = (next: SavedAddress[]) => {
    setAddresses(next);
    try {
      localStorage.setItem(storageKey(user?.id), JSON.stringify(next));
    } catch {
      /* ignore quota */
    }
  };

  const openNew = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      recipient: user?.email?.split('@')[0] || '',
      isDefault: addresses.length === 0,
    });
    setModalOpen(true);
  };

  const openEdit = (addr: SavedAddress) => {
    setEditingId(addr.id);
    setForm({
      label: addr.label,
      recipient: addr.recipient,
      phone: addr.phone,
      city: addr.city,
      district: addr.district,
      street: addr.street,
      notes: addr.notes || '',
      isDefault: Boolean(addr.isDefault),
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.recipient.trim() || !form.phone.trim() || !form.district.trim()) {
      toast.error('يرجى تعبئة اسم المستلم ورقم الجوال والحي.');
      return;
    }

    let next: SavedAddress[];
    if (editingId) {
      next = addresses.map((a) =>
        a.id === editingId
          ? { ...form, id: editingId }
          : form.isDefault
            ? { ...a, isDefault: false }
            : a,
      );
      toast.success('تم تحديث العنوان بنجاح');
    } else {
      const created: SavedAddress = {
        ...form,
        id: `addr-${Date.now().toString(36)}`,
        isDefault: form.isDefault || addresses.length === 0,
      };
      next = [
        created,
        ...addresses.map((a) => (created.isDefault ? { ...a, isDefault: false } : a)),
      ];
      toast.success('تم حفظ العنوان الجديد');
    }

    persist(next);
    setModalOpen(false);
  };

  const setDefault = (id: string) => {
    persist(addresses.map((a) => ({ ...a, isDefault: a.id === id })));
    toast.success('تم تعيين العنوان كافتراضي للتوصيل');
  };

  const remove = (id: string) => {
    const filtered = addresses.filter((a) => a.id !== id);
    if (filtered.length > 0 && !filtered.some((a) => a.isDefault)) {
      filtered[0] = { ...filtered[0], isDefault: true };
    }
    persist(filtered);
    toast.success('تم حذف العنوان');
  };

  return (
    <div className="space-y-6 a-fade-up">
      <div className="a-page-header">
        <div>
          <h1>العناوين المحفوظة</h1>
          <p>أدر عناوين الفروع والمستودعات والتوصيل السريع لتسهيل إعادة الطلب في ثوانٍ.</p>
        </div>
        <button type="button" onClick={openNew} className="a-btn">
          <Plus className="w-4 h-4" />
          إضافة عنوان جديد
        </button>
      </div>

      {addresses.length === 0 ? (
        <div className="a-empty">
          <div className="a-empty-icon">
            <MapPinned className="w-5 h-5" />
          </div>
          <h3>لم تضف أي عنوان توصيل بعد</h3>
          <p>أضف عنوان منزلك أو مطعمك أو مستودعك لتسريع إتمام طلبات فحم النخلة القادمة.</p>
          <button type="button" onClick={openNew} className="a-btn">
            <Plus className="w-4 h-4" />
            إضافة أول عنوان
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {addresses.map((addr) => (
            <article
              key={addr.id}
              className="a-card a-card-hover p-5 flex flex-col justify-between gap-4"
              style={addr.isDefault ? { borderColor: 'var(--a-palm)' } : undefined}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Building2 className="w-4 h-4 shrink-0" style={{ color: 'var(--a-palm)' }} />
                    <h2 className="font-semibold text-base truncate">{addr.label}</h2>
                  </div>
                  {addr.isDefault && <span className="a-pill a-pill-green shrink-0">افتراضي</span>}
                </div>

                <div className="text-sm space-y-1" style={{ color: 'var(--a-text-muted)' }}>
                  <p style={{ color: 'var(--a-text)' }} className="font-medium">
                    {addr.recipient}
                  </p>
                  <p>
                    {addr.city} — حي {addr.district}
                    {addr.street ? `، ${addr.street}` : ''}
                  </p>
                  <p className="flex items-center gap-1.5 font-mono text-xs" dir="ltr">
                    <Phone className="w-3.5 h-3.5" />
                    {addr.phone}
                  </p>
                  {addr.notes && <p className="text-xs pt-1">ملاحظات: {addr.notes}</p>}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t" style={{ borderColor: 'var(--a-border)' }}>
                {!addr.isDefault && (
                  <button
                    type="button"
                    onClick={() => setDefault(addr.id)}
                    className="a-btn a-btn-ghost a-btn-sm"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    تعيين افتراضي
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openEdit(addr)}
                  className="a-btn a-btn-ghost a-btn-sm"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  تعديل
                </button>
                <button
                  type="button"
                  onClick={() => remove(addr.id)}
                  className="a-btn a-btn-ghost a-btn-sm ms-auto"
                  aria-label="حذف العنوان"
                >
                  <Trash2 className="w-3.5 h-3.5" style={{ color: 'var(--a-ember)' }} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-3 sm:p-4 overflow-y-auto">
          <form
            onSubmit={handleSave}
            className="a-card w-full max-w-lg p-5 sm:p-6 space-y-4 my-auto pb-safe"
            role="dialog"
            aria-modal="true"
            aria-label={editingId ? 'تعديل العنوان' : 'إضافة عنوان جديد'}
          >
            <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--a-border)' }}>
              <h2 className="a-display text-lg">{editingId ? 'تعديل العنوان' : 'إضافة عنوان جديد'}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="a-icon-btn" aria-label="إغلاق">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">اسم العنوان</label>
                <input
                  className="a-input"
                  value={form.label}
                  onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
                  placeholder="مثلاً: مطعم الروضة / المنزل"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">اسم المستلم</label>
                <input
                  className="a-input"
                  value={form.recipient}
                  onChange={(e) => setForm((f) => ({ ...f, recipient: e.target.value }))}
                  placeholder="الاسم الكامل"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">رقم الجوال</label>
                <input
                  className="a-input"
                  dir="ltr"
                  inputMode="tel"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="05xxxxxxxx"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">المدينة</label>
                <select
                  className="a-input"
                  value={form.city}
                  onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                >
                  {SAUDI_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">الحي</label>
                <input
                  className="a-input"
                  value={form.district}
                  onChange={(e) => setForm((f) => ({ ...f, district: e.target.value }))}
                  placeholder="اسم الحي"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">الشارع / المعلم القريب</label>
                <input
                  className="a-input"
                  value={form.street}
                  onChange={(e) => setForm((f) => ({ ...f, street: e.target.value }))}
                  placeholder="اسم الشارع أو رقم المبنى"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">ملاحظات للسائق (اختياري)</label>
              <input
                className="a-input"
                value={form.notes || ''}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                placeholder="مواعيد الاستلام أو بوابة التحميل"
              />
            </div>

            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.isDefault)}
                onChange={(e) => setForm((f) => ({ ...f, isDefault: e.target.checked }))}
              />
              <span>تعيين كعنوان التوصيل الافتراضي</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="a-btn a-btn-ghost">
                إلغاء
              </button>
              <button type="submit" className="a-btn">
                حفظ العنوان
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
