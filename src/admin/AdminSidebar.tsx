import type { ComponentType } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Package, Tag, Award, ShoppingBag, Building2, Globe2,
  Users, Truck, Warehouse, Beaker, FileBadge, Receipt, CreditCard,
  BarChart3, Megaphone, BookOpen, Image as ImageIcon, LayoutTemplate,
  Search, ShieldCheck, KeyRound, Settings as SettingsIcon, ScrollText,
  Sparkles, ChevronLeft, Gauge, MessageSquare, FileText, Mail, Link as LinkIcon,
  Headphones, ScanBarcode, TrendingUp, Zap, Bell, X,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';

type Item = { to: string; label: string; icon: ComponentType<{ className?: string }>; badge?: string };
type Group = { title: string; items: Item[] };

const groups: Group[] = [
  { title: 'نظرة عامة', items: [
    { to: '/admin', label: 'لوحة القيادة', icon: LayoutDashboard },
    { to: '/admin/growth', label: 'لوحة النمو', icon: TrendingUp },
    { to: '/admin/copilot', label: 'المساعد الذكي', icon: Sparkles },
    { to: '/admin/automations', label: 'الأتمتة', icon: Zap },
    { to: '/admin/notifications', label: 'الإشعارات', icon: Bell },
    { to: '/admin/reports', label: 'التقارير', icon: BarChart3 },
    { to: '/admin/web-vitals', label: 'أداء الويب', icon: Gauge },
    { to: '/admin/chats', label: 'محادثات المساعد', icon: MessageSquare },
  ]},

  { title: 'الكتالوج', items: [
    { to: '/admin/catalog', label: 'كتالوج المتجر', icon: ShoppingBag },
    { to: '/admin/products', label: 'المخزون والشرائح', icon: Package },
    { to: '/admin/categories', label: 'التصنيفات', icon: Tag, badge: 'قريباً' },
    { to: '/admin/brands', label: 'العلامات التجارية', icon: Award, badge: 'قريباً' },
  ]},
  { title: 'العمليات', items: [
    { to: '/admin/orders', label: 'الطلبات', icon: ShoppingBag },
    { to: '/admin/quotes', label: 'عروض الأسعار', icon: FileText },
    { to: '/admin/returns', label: 'المرتجعات', icon: Package },
    { to: '/admin/support', label: 'الدعم الفني', icon: Headphones },
    { to: '/admin/whatsapp', label: 'WhatsApp', icon: MessageSquare },
    { to: '/admin/wholesale/leads', label: 'طلبات الجملة', icon: Building2 },
    { to: '/admin/wholesale/accounts', label: 'حسابات الجملة', icon: Building2 },
    { to: '/admin/wholesale/price-tiers', label: 'تسعير الجملة', icon: Tag },
    { to: '/admin/warehouses', label: 'المستودعات', icon: Warehouse },
    { to: '/pos', label: 'نقطة البيع (POS)', icon: ScanBarcode },
    { to: '/admin/export', label: 'التصدير', icon: Globe2, badge: 'قريباً' },
    { to: '/admin/suppliers', label: 'الموردون', icon: Truck, badge: 'قريباً' },
  ]},
  { title: 'الجودة', items: [
    { to: '/admin/quality', label: 'مراقبة الجودة', icon: Beaker, badge: 'قريباً' },
    { to: '/admin/certificates', label: 'الشهادات', icon: FileBadge, badge: 'قريباً' },
  ]},
  { title: 'العملاء', items: [
    { to: '/admin/customers', label: 'العملاء', icon: Users },
  ]},
  { title: 'المالية', items: [
    { to: '/admin/invoices', label: 'الفواتير', icon: Receipt, badge: 'قريباً' },
    { to: '/admin/zatca', label: 'فاتورة (ZATCA)', icon: ShieldCheck },
    { to: '/admin/payments', label: 'المدفوعات', icon: CreditCard, badge: 'قريباً' },
  ]},
  { title: 'النمو', items: [
    { to: '/admin/coupons', label: 'الكوبونات والخصومات', icon: Tag },
    { to: '/admin/marketing', label: 'التسويق', icon: Megaphone },
    { to: '/admin/reviews', label: 'مراجعات المنتجات', icon: MessageSquare },
    { to: '/admin/marketplace', label: 'قنوات البيع الخارجية', icon: Globe2 },
    { to: '/admin/ai-center', label: 'مركز الذكاء', icon: Sparkles, badge: 'قريباً' },
    { to: '/admin/website', label: 'محرر الموقع والأقسام', icon: LayoutTemplate },
    { to: '/admin/seo', label: 'السيو', icon: Search, badge: 'قريباً' },
    { to: '/admin/link-previews', label: 'معاينة الروابط', icon: LinkIcon },
    { to: '/admin/blog', label: 'المعرفة والمدونة', icon: BookOpen, badge: 'قريباً' },
    { to: '/admin/media', label: 'مكتبة الوسائط', icon: ImageIcon, badge: 'قريباً' },
  ]},
  { title: 'النظام', items: [
    { to: '/admin/users', label: 'حسابات العملاء والموظفين', icon: Users },
    { to: '/admin/roles', label: 'الأدوار والصلاحيات', icon: KeyRound, badge: 'قريباً' },
    { to: '/admin/logs', label: 'سجل النشاط', icon: ScrollText },
    { to: '/admin/emails', label: 'سجل البريد', icon: Mail },

    { to: '/admin/security', label: 'الأمان', icon: ShieldCheck, badge: 'قريباً' },
    { to: '/admin/tracking', label: 'التتبع والتحليلات', icon: BarChart3 },
    { to: '/admin/settings', label: 'الإعدادات', icon: SettingsIcon },
  ]},
];

type AdminSidebarProps = {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
};

export function AdminSidebar({ collapsed, onToggle, mobileOpen = false, onMobileClose }: AdminSidebarProps) {
  const renderNav = (isDrawer: boolean) => {
    const isCollapsed = isDrawer ? false : collapsed;
    return (
      <nav className="px-2 py-2 flex-1">
        {groups.map((g) => (
          <div key={g.title}>
            {!isCollapsed && <div className="a-nav-group">{g.title}</div>}
            {g.items.map((it) => {
              const isComingSoon = it.badge === 'قريباً';
              if (isComingSoon) {
                return (
                  <div
                    key={it.to}
                    className="a-nav-item pointer-events-none opacity-50 cursor-not-allowed"
                    title={isCollapsed ? `${it.label} (قريباً)` : undefined}
                    aria-disabled="true"
                  >
                    <it.icon className="w-[18px] h-[18px] shrink-0" />
                    {!isCollapsed && <span className="truncate">{it.label}</span>}
                    {!isCollapsed && (
                      <span className="ms-auto a-pill" style={{ fontSize: 9, padding: '2px 6px' }}>{it.badge}</span>
                    )}
                  </div>
                );
              }
              return (
                <NavLink
                  key={it.to}
                  to={it.to}
                  end={it.to === '/admin'}
                  onClick={isDrawer ? onMobileClose : undefined}
                  className={({ isActive }) => `a-nav-item ${isActive ? 'active' : ''}`}
                  title={isCollapsed ? it.label : undefined}
                >
                  <it.icon className="w-[18px] h-[18px] shrink-0" />
                  {!isCollapsed && <span className="truncate">{it.label}</span>}
                </NavLink>
              );
            })}
          </div>
        ))}
        <div className="h-6" />
      </nav>
    );
  };

  return (
    <>
      {/* Desktop & iPad Landscape sticky sidebar */}
      <aside
        className="hidden lg:flex lg:flex-col a-glass a-scroll shrink-0 sticky top-0 self-start h-dvh overflow-y-auto transition-all duration-300"
        style={{ width: collapsed ? 78 : 270, borderInlineEnd: '1px solid var(--a-border)' }}
      >
        <div className="flex items-center gap-2 px-4 h-16 shrink-0 border-b" style={{ borderColor: 'var(--a-border)' }}>
          <BrandLogo alt="Palm Charcoal" className="w-9 h-9 rounded-xl object-contain" />
          {!collapsed && (
            <div className="leading-tight">
              <div className="a-display text-lg" style={{ color: 'var(--a-palm)' }}>فحم النخلة</div>
              <div className="text-[10px] tracking-[0.2em]" style={{ color: 'var(--a-text-muted)' }}>ADMIN · OS</div>
            </div>
          )}
          <button
            type="button"
            onClick={onToggle}
            className="ms-auto p-1.5 rounded-lg transition"
            style={{ background: 'transparent' }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--a-soft)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            aria-label="تبديل عرض القائمة الجانبية"
          >
            <ChevronLeft className={`w-4 h-4 transition-transform ${collapsed ? 'rotate-180' : ''}`} />
          </button>
        </div>
        {renderNav(false)}
      </aside>

      {/* Mobile & iPad Portrait off-canvas drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <button
            type="button"
            aria-label="إغلاق القائمة الجانبية"
            onClick={onMobileClose}
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
          />
          <aside
            className="relative z-10 a-glass a-scroll w-[84vw] max-w-[300px] h-dvh overflow-y-auto flex flex-col pb-safe"
            style={{ borderInlineEnd: '1px solid var(--a-border)' }}
            aria-label="قائمة لوحة الإدارة"
          >
            <div className="flex items-center gap-2.5 px-4 h-16 shrink-0 border-b" style={{ borderColor: 'var(--a-border)' }}>
              <BrandLogo alt="Palm Charcoal" className="w-9 h-9 rounded-xl object-contain" />
              <div className="leading-tight min-w-0">
                <div className="a-display text-base truncate" style={{ color: 'var(--a-palm)' }}>فحم النخلة</div>
                <div className="text-[10px] tracking-[0.2em]" style={{ color: 'var(--a-text-muted)' }}>ADMIN · OS</div>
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
