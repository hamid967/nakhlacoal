import type { ComponentType } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, ShoppingBag, PlusCircle, MapPin, Receipt, CreditCard,
  FileText, Package, Award, BookOpen, BadgeCheck, Heart, Bell, Headphones,
  MessageSquare, MapPinned, User, Settings as SettingsIcon, LogOut, ChevronLeft,
  Gift, Share2, X,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { useAuth } from '@/contexts/AuthContext';

type Item = { to?: string; label: string; icon: ComponentType<{ className?: string }>; badge?: string; action?: 'signout' };
type Group = { title: string; items: Item[] };

const groups: Group[] = [
  { title: 'عام', items: [
    { to: '/portal', label: 'لوحة التحكم', icon: LayoutDashboard },
  ]},
  { title: 'الطلبات', items: [
    { to: '/portal/orders', label: 'طلباتي', icon: ShoppingBag },
    { to: '/portal/orders/new', label: 'إنشاء طلب', icon: PlusCircle },
    { to: '/portal/tracking', label: 'تتبع الطلبات', icon: MapPin },
    { to: '/portal/returns', label: 'طلبات الإرجاع', icon: Package },
    { to: '/portal/quotes', label: 'العروض السعرية', icon: FileText },
  ]},
  { title: 'المالية', items: [
    { to: '/portal/invoices', label: 'الفواتير الضريبية', icon: Receipt },
    { to: '/portal/payments', label: 'المدفوعات', icon: CreditCard },
  ]},
  { title: 'الجملة', items: [
    { to: '/portal/wholesale', label: 'حساب الجملة', icon: LayoutDashboard },
    { to: '/portal/wholesale/catalog', label: 'كتالوج الجملة', icon: BookOpen },
    { to: '/portal/wholesale/bulk-order', label: 'طلب بالجملة', icon: PlusCircle },
    { to: '/portal/wholesale/statement', label: 'كشف الحساب', icon: Receipt },
  ]},
  { title: 'المنتجات', items: [
    { to: '/portal/catalog', label: 'الكتالوج', icon: BookOpen },
    { to: '/portal/products', label: 'المنتجات', icon: Package },
    { to: '/portal/trademarks', label: 'العلامات التجارية', icon: Award },
    { to: '/portal/certificates', label: 'الشهادات المعتمدة', icon: BadgeCheck },
    { to: '/portal/favorites', label: 'المفضلة', icon: Heart },
  ]},
  { title: 'المكافآت', items: [
    { to: '/portal/loyalty', label: 'نقاط النخلة', icon: Gift },
    { to: '/portal/referrals', label: 'برنامج الإحالة', icon: Share2 },
  ]},
  { title: 'التواصل', items: [
    { to: '/portal/notifications', label: 'الإشعارات', icon: Bell },
    { to: '/portal/messages', label: 'الرسائل', icon: MessageSquare },
    { to: '/portal/support', label: 'الدعم الفني', icon: Headphones },
  ]},
  { title: 'الحساب', items: [
    { to: '/portal/addresses', label: 'العناوين المحفوظة', icon: MapPinned },
    { to: '/portal/profile', label: 'الملف الشخصي', icon: User },
    { to: '/portal/settings', label: 'إعدادات الحساب', icon: SettingsIcon },
    { label: 'تسجيل الخروج', icon: LogOut, action: 'signout' },
  ]},
];

type PortalSidebarProps = {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
};

export function PortalSidebar({ collapsed, onToggle, mobileOpen = false, onMobileClose }: PortalSidebarProps) {
  const { signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    onMobileClose?.();
    await signOut();
    navigate('/', { replace: true });
  };

  const renderNav = (isDrawer: boolean) => {
    const isCollapsed = isDrawer ? false : collapsed;
    return (
      <nav className="px-2 py-2 flex-1">
        {groups.map((g) => (
          <div key={g.title}>
            {!isCollapsed && <div className="a-nav-group">{g.title}</div>}
            {g.items.map((it) =>
              it.action === 'signout' ? (
                <button
                  key="signout"
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="a-nav-item w-full text-start"
                  title={isCollapsed ? it.label : undefined}
                >
                  <it.icon className="w-[18px] h-[18px] shrink-0" />
                  {!isCollapsed && <span className="truncate">{it.label}</span>}
                </button>
              ) : (
                <NavLink
                  key={it.to}
                  to={it.to!}
                  end={it.to === '/portal'}
                  onClick={isDrawer ? onMobileClose : undefined}
                  className={({ isActive }) => `a-nav-item ${isActive ? 'active' : ''}`}
                  title={isCollapsed ? it.label : undefined}
                >
                  <it.icon className="w-[18px] h-[18px] shrink-0" />
                  {!isCollapsed && <span className="truncate">{it.label}</span>}
                  {!isCollapsed && it.badge && (
                    <span className="ms-auto a-pill" style={{ fontSize: 9, padding: '2px 6px' }}>{it.badge}</span>
                  )}
                </NavLink>
              ),
            )}
          </div>
        ))}
        <div className="h-6" />
      </nav>
    );
  };

  return (
    <>
      <aside
        className="hidden lg:flex lg:flex-col a-glass a-scroll shrink-0 sticky top-0 self-start h-dvh overflow-y-auto transition-all duration-300"
        style={{ width: collapsed ? 78 : 270, borderInlineEnd: '1px solid var(--a-border)' }}
      >
        <div className="flex items-center gap-2 px-4 h-16 shrink-0 border-b" style={{ borderColor: 'var(--a-border)' }}>
          <BrandLogo alt="Palm Charcoal" className="w-9 h-9 rounded-xl object-contain" />
          {!collapsed && (
            <div className="leading-tight">
              <div className="a-display text-lg" style={{ color: 'var(--a-palm)' }}>فحم النخلة</div>
              <div className="text-[10px] tracking-[0.2em]" style={{ color: 'var(--a-text-muted)' }}>CLIENT · PORTAL</div>
            </div>
          )}
          <button type="button" onClick={onToggle} className="ms-auto p-1.5 rounded-lg hover:bg-black/5" aria-label="تبديل القائمة الجانبية">
            <ChevronLeft className={`w-4 h-4 transition-transform ${collapsed ? 'rotate-180' : ''}`} />
          </button>
        </div>
        {renderNav(false)}
      </aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <button
            type="button"
            aria-label="إغلاق قائمة البوابة"
            onClick={onMobileClose}
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
          />
          <aside
            className="relative z-10 a-glass a-scroll w-[84vw] max-w-[300px] h-dvh overflow-y-auto flex flex-col pb-safe"
            style={{ borderInlineEnd: '1px solid var(--a-border)' }}
            aria-label="قائمة بوابة العملاء"
          >
            <div className="flex items-center gap-2.5 px-4 h-16 shrink-0 border-b" style={{ borderColor: 'var(--a-border)' }}>
              <BrandLogo alt="Palm Charcoal" className="w-9 h-9 rounded-xl object-contain" />
              <div className="leading-tight min-w-0">
                <div className="a-display text-base truncate" style={{ color: 'var(--a-palm)' }}>فحم النخلة</div>
                <div className="text-[10px] tracking-[0.2em]" style={{ color: 'var(--a-text-muted)' }}>CLIENT · PORTAL</div>
              </div>
              <button
                type="button"
                onClick={onMobileClose}
                className="ms-auto a-icon-btn min-w-[40px] min-h-[40px]"
                aria-label="إغلاق القائمة"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderNav(true)}
          </aside>
        </div>
      )}
    </>
  );
}
