import { useEffect, useState } from 'react';
import { KeyRound, Plus, Save, ShieldCheck, Trash2, Users, X } from 'lucide-react';
import { toast } from 'sonner';

type PermKey =
  | 'orders'
  | 'invoices'
  | 'pos'
  | 'inventory'
  | 'customers'
  | 'export'
  | 'reports'
  | 'settings';

interface RoleDef {
  id: string;
  nameAr: string;
  descriptionAr: string;
  membersCount: number;
  system?: boolean;
  permissions: Record<PermKey, boolean>;
}

const STORAGE_KEY = 'palm-admin-roles-v1';

const PERM_LABELS: Record<PermKey, string> = {
  orders: 'الطلبات',
  invoices: 'الفواتير وZATCA',
  pos: 'نقطة البيع POS',
  inventory: 'المخزون والمستودعات',
  customers: 'العملاء والجملة',
  export: 'التصدير والجودة',
  reports: 'التقارير المالية',
  settings: 'الإعدادات والأمان',
};

const PERM_KEYS = Object.keys(PERM_LABELS) as PermKey[];

const SEED_ROLES: RoleDef[] = [
  {
    id: 'role-super',
    nameAr: 'المدير العام',
    descriptionAr: 'صلاحيات كاملة لإدارة المتجر والمالية والإعدادات والأمان.',
    membersCount: 2,
    system: true,
    permissions: {
      orders: true,
      invoices: true,
      pos: true,
      inventory: true,
      customers: true,
      export: true,
      reports: true,
      settings: true,
    },
  },
  {
    id: 'role-sales',
    nameAr: 'مدير المبيعات والجملة',
    descriptionAr: 'إدارة الطلبات وعروض الأسعار وحسابات الجملة والعملاء.',
    membersCount: 4,
    permissions: {
      orders: true,
      invoices: true,
      pos: true,
      inventory: false,
      customers: true,
      export: true,
      reports: true,
      settings: false,
    },
  },
  {
    id: 'role-cashier',
    nameAr: 'مشغّل نقطة البيع (POS)',
    descriptionAr: 'إصدار الفواتير الفورية ومسح الباركود وإغلاق الوردية اليومية.',
    membersCount: 6,
    permissions: {
      orders: true,
      invoices: true,
      pos: true,
      inventory: false,
      customers: false,
      export: false,
      reports: false,
      settings: false,
    },
  },
  {
    id: 'role-warehouse',
    nameAr: 'مسؤول المستودعات والجودة',
    descriptionAr: 'متابعة الكميات والشحنات وفحوصات الجودة والشهادات.',
    membersCount: 3,
    permissions: {
      orders: true,
      invoices: false,
      pos: false,
      inventory: true,
      customers: false,
      export: true,
      reports: false,
      settings: false,
    },
  },
  {
    id: 'role-finance',
    nameAr: 'المحاسب المالي',
    descriptionAr: 'الفواتير الضريبية وتقارير المبيعات ومطابقة المدفوعات.',
    membersCount: 2,
    permissions: {
      orders: false,
      invoices: true,
      pos: false,
      inventory: false,
      customers: false,
      export: false,
      reports: true,
      settings: false,
    },
  },
];

export default function AdminRoles() {
  const [roles, setRoles] = useState<RoleDef[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as RoleDef[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      /* ignore */
    }
    return SEED_ROLES;
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(roles));
    } catch {
      /* ignore */
    }
  }, [roles]);

  const togglePerm = (roleId: string, perm: PermKey) => {
    const target = roles.find((r) => r.id === roleId);
    if (target?.system && perm === 'settings') {
      toast.info('لا يمكن سحب صلاحية الإعدادات من المدير العام');
      return;
    }
    setRoles((prev) =>
      prev.map((r) =>
        r.id === roleId
          ? { ...r, permissions: { ...r.permissions, [perm]: !r.permissions[perm] } }
          : r,
      ),
    );
  };

  const createRole = () => {
    if (!newName.trim()) {
      toast.error('أدخل اسم الدور الوظيفي');
      return;
    }
    const created: RoleDef = {
      id: `role-${Date.now()}`,
      nameAr: newName.trim(),
      descriptionAr: newDesc.trim() || 'دور مخصص بصلاحيات محددة.',
      membersCount: 0,
      permissions: {
        orders: true,
        invoices: false,
        pos: false,
        inventory: false,
        customers: false,
        export: false,
        reports: false,
        settings: false,
      },
    };
    setRoles((prev) => [...prev, created]);
    setNewName('');
    setNewDesc('');
    setModalOpen(false);
    toast.success(`تم إنشاء دور "${created.nameAr}"`);
  };

  const removeRole = (role: RoleDef) => {
    if (role.system) {
      toast.error('لا يمكن حذف الدور الأساسي للنظام');
      return;
    }
    setRoles((prev) => prev.filter((r) => r.id !== role.id));
    toast.success(`تم حذف دور "${role.nameAr}"`);
  };

  return (
    <div className="space-y-6">
      <header className="a-page-header">
        <div>
          <p className="a-crumbs">النظام · الأدوار والصلاحيات</p>
          <h1>الأدوار ومصفوفة الصلاحيات</h1>
          <p>تحديد صلاحيات الوصول لكل فريق عمل عبر الفواتير ونقطة البيع والمستودعات والإعدادات.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" className="a-btn a-btn-ghost" onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4" /> دور جديد
          </button>
          <button
            type="button"
            className="a-btn a-btn-palm"
            onClick={() => toast.success('تم اعتماد مصفوفة الصلاحيات بنجاح')}
          >
            <Save className="w-4 h-4" /> حفظ المصفوفة
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="a-card p-4">
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>إجمالي الأدوار المعرّفة</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1">{roles.length}</div>
        </div>
        <div className="a-card p-4">
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>الموظفون الموزّعون</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1" style={{ color: 'var(--a-palm)' }}>
            {roles.reduce((s, r) => s + r.membersCount, 0)}
          </div>
        </div>
        <div className="a-card p-4">
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>وحدات الحماية</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1">{PERM_KEYS.length}</div>
        </div>
      </div>

      <div className="a-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="a-table w-full text-sm">
            <thead>
              <tr>
                <th className="text-start min-w-[210px]">الدور الوظيفي</th>
                {PERM_KEYS.map((key) => (
                  <th key={key} className="text-center text-xs whitespace-nowrap">
                    {PERM_LABELS[key]}
                  </th>
                ))}
                <th className="text-end">إدارة</th>
              </tr>
            </thead>
            <tbody>
              {roles.map((role) => (
                <tr key={role.id}>
                  <td>
                    <div className="font-semibold flex items-center gap-2">
                      {role.system ? (
                        <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: 'var(--a-palm)' }} />
                      ) : (
                        <KeyRound className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--a-gold)' }} />
                      )}
                      <span>{role.nameAr}</span>
                    </div>
                    <div className="text-xs mt-0.5 flex items-center gap-1.5" style={{ color: 'var(--a-text-muted)' }}>
                      <Users className="w-3 h-3" />
                      <span className="font-mono tabular-nums">{role.membersCount} أعضاء</span>
                      <span>·</span>
                      <span className="truncate max-w-[200px]">{role.descriptionAr}</span>
                    </div>
                  </td>
                  {PERM_KEYS.map((key) => {
                    const enabled = role.permissions[key];
                    return (
                      <td key={key} className="text-center">
                        <input
                          type="checkbox"
                          checked={enabled}
                          onChange={() => togglePerm(role.id, key)}
                          aria-label={`${role.nameAr} - ${PERM_LABELS[key]}`}
                          className="h-4 w-4 accent-[#153B2B] cursor-pointer"
                        />
                      </td>
                    );
                  })}
                  <td className="text-end">
                    {!role.system && (
                      <button
                        type="button"
                        onClick={() => removeRole(role)}
                        className="a-btn a-btn-ghost a-btn-sm"
                        style={{ color: 'var(--a-ember)' }}
                        aria-label="حذف الدور"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="a-card w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">إنشاء دور وظيفي جديد</h2>
              <button type="button" className="a-icon-btn" onClick={() => setModalOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block">
              <div className="text-xs font-medium mb-1">اسم الدور</div>
              <input
                className="a-input"
                value={newName}
                placeholder="مثال: مشرف التوصيل والشحن"
                onChange={(e) => setNewName(e.target.value)}
              />
            </label>
            <label className="block">
              <div className="text-xs font-medium mb-1">الوصف</div>
              <textarea
                rows={2}
                className="a-input"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
              />
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" className="a-btn a-btn-ghost" onClick={() => setModalOpen(false)}>
                إلغاء
              </button>
              <button type="button" className="a-btn a-btn-palm" onClick={createRole}>
                إنشاء الدور
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
