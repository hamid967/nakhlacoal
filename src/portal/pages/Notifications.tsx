import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  Bell,
  CheckCheck,
  Package,
  Receipt,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { loadRecentOrders } from '@/lib/recentOrders';

type NotifCategory = 'order' | 'invoice' | 'offer' | 'system';

type PortalNotification = {
  id: string;
  title: string;
  body: string;
  category: NotifCategory;
  createdAt: string;
  read: boolean;
  actionTo?: string;
  actionLabel?: string;
};

function storageKey(userId?: string | null) {
  return `palm-portal-notifications-v1:${userId || 'guest'}`;
}

function buildInitialNotifications(): PortalNotification[] {
  const now = Date.now();
  const orderNotifs: PortalNotification[] = loadRecentOrders()
    .slice(0, 4)
    .map((o) => ({
      id: `order-${o.ref}`,
      title: `تم تسجيل الطلب #${o.ref}`,
      body: `إجمالي الطلب ${o.total.toLocaleString('ar-SA')} ر.س إلى ${o.city || 'جدة'}. يمكنك طباعة الفاتورة أو متابعة التجهيز في أي وقت.`,
      category: 'order',
      createdAt: o.createdAt,
      read: false,
      actionTo: '/portal/invoices',
      actionLabel: 'عرض الفاتورة',
    }));

  const defaults: PortalNotification[] = [
    {
      id: 'sys-certs-2026',
      title: 'تحديث شهادات الجودة والتحليل المخبري 2026',
      body: 'تتوفر الآن أحدث نسخ شهادة التحليل المخبري وصحيفة السلامة البحرية MSDS للتحميل المباشر والطباعة.',
      category: 'system',
      createdAt: new Date(now - 1000 * 60 * 60 * 6).toISOString(),
      read: false,
      actionTo: '/portal/certificates',
      actionLabel: 'عرض الشهادات',
    },
    {
      id: 'offer-wholesale-tier',
      title: 'شرائح خصم جديدة للمطاعم والمقاهي',
      body: 'احصل على خصم تلقائي يصل إلى 15% عند طلب 50 كرتوناً أو أكثر من فحم النخلة الأصلي.',
      category: 'offer',
      createdAt: new Date(now - 1000 * 60 * 60 * 24).toISOString(),
      read: false,
      actionTo: '/wholesale',
      actionLabel: 'استعراض الجملة',
    },
    {
      id: 'inv-zatca-ready',
      title: 'الفوترة الضريبية الإلكترونية ZATCA مفعّلة',
      body: 'جميع طلباتك تصدر بفاتورة ضريبية معتمدة جاهزة للطباعة والمحاسبة من صفحة الفواتير.',
      category: 'invoice',
      createdAt: new Date(now - 1000 * 60 * 60 * 48).toISOString(),
      read: true,
      actionTo: '/portal/invoices',
      actionLabel: 'الفواتير الضريبية',
    },
  ];

  return [...orderNotifs, ...defaults];
}

const CATEGORY_ICON: Record<NotifCategory, typeof Bell> = {
  order: Package,
  invoice: Receipt,
  offer: Sparkles,
  system: BadgeCheck,
};

const CATEGORY_LABEL: Record<NotifCategory, string> = {
  order: 'الطلبات',
  invoice: 'الفواتير',
  offer: 'العروض',
  system: 'النظام',
};

export default function PortalNotifications() {
  const { user } = useAuth();
  const [items, setItems] = useState<PortalNotification[]>([]);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  useEffect(() => {
    const seeded = buildInitialNotifications();
    try {
      const raw = localStorage.getItem(storageKey(user?.id));
      if (raw) {
        const stored = JSON.parse(raw) as PortalNotification[];
        if (Array.isArray(stored) && stored.length > 0) {
          const existingIds = new Set(stored.map((s) => s.id));
          const freshOrders = seeded.filter((n) => n.category === 'order' && !existingIds.has(n.id));
          const merged = [...freshOrders, ...stored];
          setItems(merged);
          return;
        }
      }
    } catch {
      /* ignore parse error */
    }
    setItems(seeded);
  }, [user?.id]);

  const persist = (next: PortalNotification[]) => {
    setItems(next);
    try {
      localStorage.setItem(storageKey(user?.id), JSON.stringify(next));
    } catch {
      /* ignore quota */
    }
  };

  const unreadCount = useMemo(() => items.filter((i) => !i.read).length, [items]);
  const visible = useMemo(
    () => (filter === 'unread' ? items.filter((i) => !i.read) : items),
    [items, filter],
  );

  const markRead = (id: string) => {
    persist(items.map((i) => (i.id === id ? { ...i, read: true } : i)));
  };

  const markAllRead = () => {
    persist(items.map((i) => ({ ...i, read: true })));
    toast.success('تم تحديد جميع الإشعارات كمقروءة');
  };

  const removeItem = (id: string) => {
    persist(items.filter((i) => i.id !== id));
    toast.success('تم حذف الإشعار');
  };

  return (
    <div className="space-y-6 a-fade-up">
      <div className="a-page-header">
        <div>
          <h1>مركز الإشعارات</h1>
          <p>تنبيهات حالة الطلبات، الفواتير الضريبية، وعروض توريد فحم النخلة الحصرية.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="a-segmented" role="tablist" aria-label="تصفية الإشعارات">
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'all'}
              onClick={() => setFilter('all')}
              className={filter === 'all' ? 'active' : ''}
            >
              الكل ({items.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'unread'}
              onClick={() => setFilter('unread')}
              className={filter === 'unread' ? 'active' : ''}
            >
              غير مقروء ({unreadCount})
            </button>
          </div>

          {unreadCount > 0 && (
            <button type="button" onClick={markAllRead} className="a-btn a-btn-ghost">
              <CheckCheck className="w-4 h-4" />
              تحديد الكل كمقروء
            </button>
          )}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="a-empty">
          <div className="a-empty-icon">
            <Bell className="w-5 h-5" />
          </div>
          <h3>{filter === 'unread' ? 'لا توجد إشعارات غير مقروءة' : 'صندوق الإشعارات فارغ'}</h3>
          <p>ستظهر هنا جميع التحديثات الفورية الخاصة بطلباتك وفواتيرك وشحناتك.</p>
          {filter === 'unread' && (
            <button type="button" onClick={() => setFilter('all')} className="a-btn a-btn-ghost">
              عرض كل الإشعارات
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((item) => {
            const Icon = CATEGORY_ICON[item.category];
            return (
              <article
                key={item.id}
                className="a-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start gap-4 transition-all"
                style={!item.read ? { borderColor: 'var(--a-palm)' } : undefined}
              >
                <div
                  className="w-10 h-10 rounded-xl grid place-items-center shrink-0"
                  style={{
                    background: item.read ? 'var(--a-surface-2)' : 'var(--a-soft)',
                    color: item.read ? 'var(--a-text-muted)' : 'var(--a-palm)',
                  }}
                >
                  <Icon className="w-5 h-5" />
                </div>

                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold text-sm sm:text-base">{item.title}</h2>
                    <span className="a-pill">{CATEGORY_LABEL[item.category]}</span>
                    {!item.read && <span className="a-pill a-pill-green">جديد</span>}
                  </div>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--a-text-muted)' }}>
                    {item.body}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <span className="text-xs" style={{ color: 'var(--a-text-muted)' }}>
                      {new Date(item.createdAt).toLocaleString('ar-SA', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </span>
                    {item.actionTo && item.actionLabel && (
                      <Link
                        to={item.actionTo}
                        onClick={() => markRead(item.id)}
                        className="text-xs font-semibold underline underline-offset-4"
                        style={{ color: 'var(--a-palm)' }}
                      >
                        {item.actionLabel}
                      </Link>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-start">
                  {!item.read && (
                    <button
                      type="button"
                      onClick={() => markRead(item.id)}
                      className="a-btn a-btn-ghost a-btn-sm"
                    >
                      تمت القراءة
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="a-icon-btn"
                    aria-label="حذف الإشعار"
                  >
                    <Trash2 className="w-4 h-4" style={{ color: 'var(--a-ember)' }} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
