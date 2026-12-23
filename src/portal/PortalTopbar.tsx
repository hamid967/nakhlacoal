import { Bell, Search, Sun, Moon, Globe, Menu } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Link } from 'react-router-dom';

type PortalTopbarProps = {
  theme: 'light' | 'dark';
  onThemeToggle: () => void;
  onMobileMenuOpen?: () => void;
};

export function PortalTopbar({ theme, onThemeToggle, onMobileMenuOpen }: PortalTopbarProps) {
  const { user } = useAuth();
  const initial = (user?.email || 'U')[0].toUpperCase();
  return (
    <header
      className="a-glass sticky top-0 z-30 h-14 sm:h-16 flex items-center gap-2 sm:gap-3 px-3 sm:px-5 border-b"
      style={{ borderColor: 'var(--a-border)' }}
    >
      {onMobileMenuOpen && (
        <button
          type="button"
          onClick={onMobileMenuOpen}
          className="lg:hidden a-icon-btn shrink-0 min-w-[40px] min-h-[40px]"
          aria-label="فتح قائمة البوابة"
        >
          <Menu className="w-5 h-5" />
        </button>
      )}
      <div className="relative flex-1 min-w-0 max-w-xl">
        <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" style={{ color: 'var(--a-text-muted)' }} />
        <input className="a-input ps-9" placeholder="بحث في طلباتي والكتالوج…" />
      </div>
      <button type="button" className="hidden sm:inline-flex a-btn a-btn-ghost shrink-0" title="اللغة" aria-label="اللغة">
        <Globe className="w-4 h-4" />
      </button>
      <button type="button" onClick={onThemeToggle} className="a-btn a-btn-ghost shrink-0" title="تبديل الثيم" aria-label="تبديل الثيم">
        {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>
      <Link to="/portal/notifications" className="a-btn a-btn-ghost relative shrink-0" title="الإشعارات" aria-label="الإشعارات">
        <Bell className="w-4 h-4" />
      </Link>
      <Link to="/portal/profile" className="flex items-center gap-2 ps-2 sm:ps-3 border-s shrink-0" style={{ borderColor: 'var(--a-border)' }}>
        <div
          className="w-9 h-9 rounded-full grid place-items-center text-sm font-semibold"
          style={{ background: 'linear-gradient(135deg, var(--a-palm), var(--a-palm-2))', color: '#fff' }}
        >
          {initial}
        </div>
        <div className="hidden md:block leading-tight">
          <div className="text-[13px] font-medium">{user?.email?.split('@')[0] || 'Customer'}</div>
          <div className="text-[10px]" style={{ color: 'var(--a-text-muted)' }}>عميل</div>
        </div>
      </Link>
    </header>
  );
}
