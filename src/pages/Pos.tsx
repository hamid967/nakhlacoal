import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import '@/admin/admin.css';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { products } from '@/data/products';
import { BrandLogo } from '@/components/BrandLogo';
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  CreditCard,
  Loader2,
  MessageCircle,
  Minus,
  Plus,
  Printer,
  Receipt,
  ScanBarcode,
  Search,
  ShoppingCart,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';

type PosCategory = 'all' | 'incense' | 'shisha' | 'bbq' | 'commercial';

type PosItem = {
  id: string;
  sku: string;
  name: string;
  unit: string;
  price: number;
  stock: number;
  category: Exclude<PosCategory, 'all'>;
  image?: string;
  fromDb?: boolean;
};

type CartLine = { item: PosItem; qty: number };

type PayMethod = 'cash' | 'mada' | 'card' | 'stcpay';

export type PosSaleRecord = {
  id: string;
  receiptNo: string;
  createdAt: string;
  payMethod: PayMethod;
  discountPct: number;
  subtotal: number;
  discountAmount: number;
  vat: number;
  total: number;
  cashReceived?: number;
  change?: number;
  customerPhone?: string;
  items: Array<{ sku: string; name: string; unit: string; qty: number; price: number }>;
};

const POS_SALES_KEY = 'palm-pos-sales-v1';

const QUICK_CATALOG: PosItem[] = [
  {
    id: 'pos-incense-box',
    sku: 'PC-INC-80',
    name: 'فحم النخلة للبخور (80 قرصاً)',
    unit: 'كرتون',
    price: 45,
    stock: 240,
    category: 'incense',
    image: products.find((p) => p.slug === 'incense')?.image,
  },
  {
    id: 'pos-coconut-1kg',
    sku: 'PC-COC-1K',
    name: 'فحم جوز الهند الطبيعي 100%',
    unit: '1 كجم',
    price: 28,
    stock: 520,
    category: 'shisha',
    image: products.find((p) => p.slug === 'coconut')?.image,
  },
  {
    id: 'pos-coconut-carton',
    sku: 'PC-COC-10K',
    name: 'فحم جوز الهند الطبيعي — كرتون',
    unit: 'كرتون 10 كجم',
    price: 255,
    stock: 95,
    category: 'shisha',
    image: products.find((p) => p.slug === 'coconut')?.image,
  },
  {
    id: 'pos-hookah-box',
    sku: 'PC-HOK-01',
    name: 'فحم المعسل والشيشة (مكعبات)',
    unit: 'كرتون',
    price: 95,
    stock: 180,
    category: 'shisha',
    image: products.find((p) => p.slug === 'hookah')?.image,
  },
  {
    id: 'pos-bbq-5kg',
    sku: 'PC-BBQ-5K',
    name: 'فحم الشواء والرحلات',
    unit: 'عبوة 5 كجم',
    price: 85,
    stock: 160,
    category: 'bbq',
    image: products.find((p) => p.slug === 'bbq')?.image,
  },
  {
    id: 'pos-bbq-carton',
    sku: 'PC-BBQ-10K',
    name: 'فحم الشواء والرحلات — كرتون',
    unit: 'كرتون 10 كجم',
    price: 165,
    stock: 130,
    category: 'bbq',
    image: products.find((p) => p.slug === 'bbq')?.image,
  },
  {
    id: 'pos-horeca-carton',
    sku: 'PC-COM-10K',
    name: 'فحم المطاعم والمقاهي عالي الكثافة',
    unit: 'كرتون 10 كجم',
    price: 130,
    stock: 210,
    category: 'commercial',
    image: products.find((p) => p.slug === 'compressed')?.image,
  },
  {
    id: 'pos-export-box',
    sku: 'PC-EXP-01',
    name: 'علبة التصدير الفاخرة — باعشن',
    unit: 'عبوة فاخرة',
    price: 120,
    stock: 75,
    category: 'commercial',
    image: products.find((p) => p.slug === 'export')?.image,
  },
];

const CATEGORY_TABS: Array<{ id: PosCategory; label: string }> = [
  { id: 'all', label: 'الكل' },
  { id: 'incense', label: 'البخور' },
  { id: 'shisha', label: 'جوز الهند والمعسل' },
  { id: 'bbq', label: 'الشواء' },
  { id: 'commercial', label: 'المطاعم والتصدير' },
];

const PAY_METHODS: Array<{ id: PayMethod; label: string; icon: typeof Banknote }> = [
  { id: 'mada', label: 'مدى', icon: CreditCard },
  { id: 'cash', label: 'نقدي', icon: Banknote },
  { id: 'card', label: 'بطاقة', icon: CreditCard },
  { id: 'stcpay', label: 'STC Pay', icon: Smartphone },
];

function loadSavedSales(): PosSaleRecord[] {
  try {
    const raw = localStorage.getItem(POS_SALES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PosSaleRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSaleLocally(sale: PosSaleRecord) {
  try {
    const prev = loadSavedSales();
    localStorage.setItem(POS_SALES_KEY, JSON.stringify([sale, ...prev].slice(0, 100)));
  } catch {
    /* ignore quota */
  }
}

function buildReceiptWhatsAppText(r: PosSaleRecord): string {
  const payLabel = PAY_METHODS.find((m) => m.id === r.payMethod)?.label ?? r.payMethod;
  const lines = r.items
    .map((it) => `• ${it.name} (${it.qty} × ${it.price} ر.س) = ${(it.qty * it.price).toFixed(2)} ر.س`)
    .join('\n');
  return [
    '🌴 *إيصال بيع — فحم النخلة*',
    `رقم الإيصال: *${r.receiptNo}*`,
    `التاريخ: ${new Date(r.createdAt).toLocaleString('ar-SA', { dateStyle: 'short', timeStyle: 'short' })}`,
    `الرقم الضريبي: 314632743400003`,
    '',
    lines,
    '',
    `المجموع قبل الضريبة: ${r.subtotal.toFixed(2)} ر.س`,
    r.discountAmount > 0 ? `الخصم (${r.discountPct}%): -${r.discountAmount.toFixed(2)} ر.س` : null,
    `ضريبة القيمة المضافة (15%): ${r.vat.toFixed(2)} ر.س`,
    `*الإجمالي المدفوع: ${r.total.toFixed(2)} ر.س* (${payLabel})`,
    '',
    'شكراً لاختياركم فحم النخلة — جدة',
  ]
    .filter(Boolean)
    .join('\n');
}

function PosInner() {
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState<PosCategory>('all');
  const [dbResults, setDbResults] = useState<PosItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [payMethod, setPayMethod] = useState<PayMethod>('mada');
  const [discountPct, setDiscountPct] = useState<number>(0);
  const [cashReceived, setCashReceived] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [checkingOut, setCheckingOut] = useState(false);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [receipt, setReceipt] = useState<PosSaleRecord | null>(null);
  const [salesHistory, setSalesHistory] = useState<PosSaleRecord[]>(() => loadSavedSales());

  useEffect(() => {
    const trimmed = q.trim();
    if (trimmed.length < 2) {
      setDbResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const { data } = await supabase
          .from('product_variants')
          .select('id,sku,label_en,label_ar,price,stock')
          .or(`sku.ilike.%${trimmed}%,label_ar.ilike.%${trimmed}%,label_en.ilike.%${trimmed}%`)
          .eq('is_active', true)
          .limit(8);
        if (data && Array.isArray(data)) {
          setDbResults(
            data.map((r) => ({
              id: String(r.id),
              sku: String(r.sku),
              name: String(r.label_ar || r.label_en || r.sku),
              unit: 'وحدة',
              price: Number(r.price) || 0,
              stock: Number(r.stock) || 0,
              category: 'commercial' as const,
              fromDb: true,
            })),
          );
        }
      } catch {
        setDbResults([]);
      } finally {
        setSearching(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [q]);

  const filteredTiles = useMemo(() => {
    const query = q.trim().toLowerCase();
    return QUICK_CATALOG.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!query) return true;
      return (
        item.name.toLowerCase().includes(query) ||
        item.sku.toLowerCase().includes(query) ||
        item.unit.toLowerCase().includes(query)
      );
    });
  }, [q, category]);

  const addItem = (item: PosItem) => {
    setCart((prev) => {
      const idx = prev.findIndex((l) => l.item.id === item.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [...prev, { item, qty: 1 }];
    });
  };

  const setQty = (id: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((l) => l.item.id !== id));
      return;
    }
    setCart((prev) => prev.map((l) => (l.item.id === id ? { ...l, qty } : l)));
  };

  const itemCount = cart.reduce((s, l) => s + l.qty, 0);
  const rawSubtotal = cart.reduce((s, l) => s + l.item.price * l.qty, 0);
  const discountAmount = Math.round(rawSubtotal * (discountPct / 100) * 100) / 100;
  const taxableSubtotal = Math.max(0, Math.round((rawSubtotal - discountAmount) * 100) / 100);
  const vat = Math.round(taxableSubtotal * 0.15 * 100) / 100;
  const total = Math.round((taxableSubtotal + vat) * 100) / 100;
  const parsedCash = parseFloat(cashReceived || '0') || 0;
  const change = payMethod === 'cash' ? Math.max(0, Math.round((parsedCash - total) * 100) / 100) : 0;

  const todayStats = useMemo(() => {
    const todayPrefix = new Date().toISOString().slice(0, 10);
    const todaySales = salesHistory.filter((s) => s.createdAt.startsWith(todayPrefix));
    return {
      count: todaySales.length,
      revenue: todaySales.reduce((acc, s) => acc + s.total, 0),
    };
  }, [salesHistory]);

  const checkout = async () => {
    if (cart.length === 0 || checkingOut) return;
    setCheckingOut(true);

    const receiptNo = `POS-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    const saleRecord: PosSaleRecord = {
      id: `sale-${Date.now()}`,
      receiptNo,
      createdAt: new Date().toISOString(),
      payMethod,
      discountPct,
      subtotal: taxableSubtotal,
      discountAmount,
      vat,
      total,
      cashReceived: payMethod === 'cash' ? parsedCash || total : undefined,
      change: payMethod === 'cash' ? change : undefined,
      customerPhone: customerPhone.trim() || undefined,
      items: cart.map((l) => ({
        sku: l.item.sku,
        name: l.item.name,
        unit: l.item.unit,
        qty: l.qty,
        price: l.item.price,
      })),
    };

    try {
      // Sync to Supabase POS tables when user is a Supabase cashier with an active register
      if (user?.id && user.id !== 'server-admin') {
        let { data: shift } = await supabase
          .from('pos_shifts')
          .select('id,register_id')
          .eq('cashier_id', user.id)
          .eq('status', 'open')
          .limit(1)
          .maybeSingle();

        if (!shift) {
          const { data: reg } = await supabase.from('pos_registers').select('id').eq('active', true).limit(1).maybeSingle();
          if (reg) {
            const { data: newShift } = await supabase
              .from('pos_shifts')
              .insert({ register_id: reg.id, cashier_id: user.id, opening_cash_sar: 0 })
              .select('id,register_id')
              .single();
            shift = newShift;
          }
        }

        if (shift) {
          await supabase.from('pos_sales').insert({
            shift_id: shift.id,
            payment_method: payMethod,
            amount_sar: total,
            vat_amount_sar: vat,
            cash_received_sar: payMethod === 'cash' ? parsedCash || total : null,
            change_sar: payMethod === 'cash' ? change : null,
          });

          await Promise.all(
            cart
              .filter((l) => l.item.fromDb)
              .map((l) =>
                supabase
                  .from('product_variants')
                  .update({ stock: Math.max(0, l.item.stock - l.qty) })
                  .eq('id', l.item.id),
              ),
          );
        }
      }
    } catch {
      /* Continue cleanly with local POS record so cashier never stalls */
    } finally {
      saveSaleLocally(saleRecord);
      setSalesHistory((prev) => [saleRecord, ...prev]);
      setReceipt(saleRecord);
      setCart([]);
      setCashReceived('');
      setDiscountPct(0);
      setMobileCartOpen(false);
      setCheckingOut(false);
      toast({
        title: `تمت البيعة بنجاح (${receiptNo})`,
        description: `الإجمالي: ${total.toFixed(2)} ر.س شامل الضريبة`,
      });
    }
  };

  const renderCartContent = () => (
    <div className="flex flex-col h-full gap-4">
      <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--a-border)' }}>
        <div className="flex items-center gap-2 font-semibold">
          <ShoppingCart className="w-4 h-4" style={{ color: 'var(--a-palm)' }} />
          <span>سلة البيع ({itemCount})</span>
        </div>
        {cart.length > 0 && (
          <button
            type="button"
            onClick={() => setCart([])}
            className="text-xs font-medium hover:underline"
            style={{ color: 'var(--a-ember)' }}
          >
            إفراغ السلة
          </button>
        )}
      </div>

      {/* Cart lines */}
      <div className="flex-1 overflow-y-auto space-y-2 min-h-[120px] max-h-[34vh] lg:max-h-[36vh] a-scroll pe-1">
        {cart.length === 0 ? (
          <div className="py-10 text-center text-sm" style={{ color: 'var(--a-text-muted)' }}>
            اضغط على أي منتج من الشبكة أو امسح الباركود لإضافته للسلة
          </div>
        ) : (
          cart.map((l) => (
            <div
              key={l.item.id}
              className="flex items-center gap-2.5 p-2.5 rounded-xl border"
              style={{ borderColor: 'var(--a-border)', background: 'var(--a-surface-2)' }}
            >
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{l.item.name}</div>
                <div className="text-[11px] font-mono" style={{ color: 'var(--a-text-muted)' }}>
                  {l.item.unit} · {l.item.price} ر.س
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setQty(l.item.id, l.qty - 1)}
                  className="a-icon-btn w-8 h-8"
                  aria-label="تقليل الكمية"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-7 text-center font-mono text-sm font-semibold">{l.qty}</span>
                <button
                  type="button"
                  onClick={() => setQty(l.item.id, l.qty + 1)}
                  className="a-icon-btn w-8 h-8"
                  aria-label="زيادة الكمية"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="w-16 text-end font-mono text-sm font-semibold shrink-0">
                {(l.item.price * l.qty).toFixed(0)}
              </div>
              <button
                type="button"
                onClick={() => setQty(l.item.id, 0)}
                className="p-1.5 rounded-lg hover:bg-black/5 shrink-0"
                aria-label="حذف الصنف"
              >
                <Trash2 className="w-4 h-4" style={{ color: 'var(--a-ember)' }} />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Discount & Customer Phone */}
      <div className="grid grid-cols-1 gap-2.5 pt-2 border-t" style={{ borderColor: 'var(--a-border)' }}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium" style={{ color: 'var(--a-text-muted)' }}>خصم سريع</span>
          <div className="flex items-center gap-1">
            {[0, 5, 10, 15].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => setDiscountPct(pct)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                  discountPct === pct ? 'a-btn !py-1 !px-2.5 !min-h-0' : 'a-btn-ghost'
                }`}
                style={discountPct !== pct ? { borderColor: 'var(--a-border)' } : undefined}
              >
                {pct === 0 ? 'بدون' : `${pct}%`}
              </button>
            ))}
          </div>
        </div>
        <input
          type="tel"
          dir="ltr"
          inputMode="tel"
          value={customerPhone}
          onChange={(e) => setCustomerPhone(e.target.value)}
          placeholder="جوال العميل لإرسال الإيصال واتساب (اختياري) 05xxxxxxxx"
          className="a-input text-right text-xs"
        />
      </div>

      {/* Totals */}
      <div className="space-y-1.5 text-sm pt-2 border-t" style={{ borderColor: 'var(--a-border)' }}>
        <div className="flex justify-between">
          <span style={{ color: 'var(--a-text-muted)' }}>المجموع قبل الضريبة</span>
          <span className="font-mono">{rawSubtotal.toFixed(2)} ر.س</span>
        </div>
        {discountAmount > 0 && (
          <div className="flex justify-between text-xs" style={{ color: 'var(--a-palm)' }}>
            <span>الخصم ({discountPct}%)</span>
            <span className="font-mono">-{discountAmount.toFixed(2)} ر.س</span>
          </div>
        )}
        <div className="flex justify-between text-xs" style={{ color: 'var(--a-text-muted)' }}>
          <span>ضريبة القيمة المضافة (15%)</span>
          <span className="font-mono">{vat.toFixed(2)} ر.س</span>
        </div>
        <div className="flex justify-between text-lg font-bold pt-2 border-t" style={{ borderColor: 'var(--a-border)' }}>
          <span>الإجمالي</span>
          <span className="font-mono" style={{ color: 'var(--a-palm)' }}>
            {total.toFixed(2)} ر.س
          </span>
        </div>
      </div>

      {/* Payment method */}
      <div className="space-y-2">
        <div className="grid grid-cols-2 gap-2">
          {PAY_METHODS.map(({ id, label, icon: Icon }) => {
            const active = payMethod === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setPayMethod(id)}
                className={`a-btn justify-center ${active ? '' : 'a-btn-ghost'}`}
                style={!active ? { border: '1px solid var(--a-border)' } : undefined}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {payMethod === 'cash' && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              {[50, 100, 200, 500].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setCashReceived(String(amt))}
                  className="a-btn a-btn-ghost a-btn-sm"
                  style={{ border: '1px solid var(--a-border)' }}
                >
                  {amt} ر.س
                </button>
              ))}
              {total > 0 && (
                <button
                  type="button"
                  onClick={() => setCashReceived(total.toFixed(2))}
                  className="a-btn a-btn-ghost a-btn-sm"
                  style={{ border: '1px solid var(--a-border)' }}
                >
                  المبلغ الدقيق
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                inputMode="decimal"
                className="a-input flex-1"
                placeholder="المبلغ المستلم"
                value={cashReceived}
                onChange={(e) => setCashReceived(e.target.value)}
              />
              <div className="text-xs px-3 py-2 rounded-lg shrink-0" style={{ background: 'var(--a-surface-2)' }}>
                الباقي: <strong className="font-mono">{change.toFixed(2)}</strong>
              </div>
            </div>
          </div>
        )}
      </div>

      <button
        type="button"
        disabled={cart.length === 0 || checkingOut}
        onClick={() => void checkout()}
        className="a-btn w-full justify-center py-3.5 text-base disabled:opacity-50"
      >
        {checkingOut ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}
        إتمام البيع وإصدار الإيصال ({total.toFixed(2)} ر.س)
      </button>
    </div>
  );

  const waHref = receipt
    ? `https://wa.me/${
        receipt.customerPhone
          ? receipt.customerPhone.replace(/\D/g, '').replace(/^0/, '966')
          : '966540060085'
      }?text=${encodeURIComponent(buildReceiptWhatsAppText(receipt))}`
    : '#';

  return (
    <div className="min-h-dvh pb-24 lg:pb-0" style={{ background: 'var(--a-bg)' }}>
      {/* POS Topbar */}
      <header
        className="a-glass sticky top-0 z-30 h-14 sm:h-16 px-3 sm:px-6 flex items-center justify-between gap-2 border-b print:hidden"
        style={{ borderColor: 'var(--a-border)' }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Link to="/admin" className="a-icon-btn shrink-0" aria-label="العودة للوحة الإدارة">
            <ArrowRight className="w-4 h-4" />
          </Link>
          <BrandLogo alt="فحم النخلة" className="w-8 h-8 rounded-lg object-contain shrink-0" />
          <div className="min-w-0">
            <h1 className="a-display text-base sm:text-lg flex items-center gap-1.5 truncate">
              <ScanBarcode className="w-4 h-4 shrink-0" style={{ color: 'var(--a-palm)' }} />
              نقطة البيع — POS
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg" style={{ background: 'var(--a-surface-2)' }}>
            <Receipt className="w-3.5 h-3.5" style={{ color: 'var(--a-palm)' }} />
            <span>اليوم: <strong>{todayStats.count}</strong> عملية</span>
            <span>·</span>
            <strong className="font-mono">{todayStats.revenue.toFixed(0)} ر.س</strong>
          </div>
          {salesHistory[0] && (
            <button
              type="button"
              onClick={() => setReceipt(salesHistory[0])}
              className="a-btn a-btn-ghost a-btn-sm"
              style={{ border: '1px solid var(--a-border)' }}
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">آخر إيصال</span>
            </button>
          )}
        </div>
      </header>

      <div className="grid lg:grid-cols-[1fr_410px] min-h-[calc(100dvh-4rem)] print:hidden">
        {/* Left: Search + Categories + Touch Product Grid */}
        <section className="p-3 sm:p-5 space-y-4 min-w-0">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" style={{ color: 'var(--a-text-muted)' }} />
              <input
                className="a-input ps-10 py-3"
                placeholder="ابحث بالاسم أو SKU أو امسح الباركود…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
              {searching && <Loader2 className="w-4 h-4 animate-spin absolute end-3 top-1/2 -translate-y-1/2" />}
            </div>
          </div>

          {/* Live Supabase barcode/SKU matches */}
          {dbResults.length > 0 && (
            <div className="a-card p-2 space-y-1">
              <div className="text-[11px] px-2 py-1 font-semibold" style={{ color: 'var(--a-text-muted)' }}>
                نتائج المخزون المباشر
              </div>
              {dbResults.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    addItem(r);
                    setQ('');
                    setDbResults([]);
                  }}
                  className="w-full text-start px-3 py-2.5 rounded-lg hover:bg-black/5 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-medium text-sm">{r.name}</div>
                    <div className="text-xs font-mono" style={{ color: 'var(--a-text-muted)' }}>
                      {r.sku} · متوفر: {r.stock}
                    </div>
                  </div>
                  <div className="font-mono font-semibold">{r.price} ر.س</div>
                </button>
              ))}
            </div>
          )}

          {/* Category segmented filter */}
          <div className="a-segmented w-full sm:w-auto">
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={category === tab.id}
                onClick={() => setCategory(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Touch Product Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
            {filteredTiles.map((item) => {
              const inCart = cart.find((l) => l.item.id === item.id)?.qty ?? 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => addItem(item)}
                  className="a-card a-card-hover text-start p-3 flex flex-col gap-2.5 active:scale-[0.98] transition relative"
                  style={inCart > 0 ? { borderColor: 'var(--a-palm)' } : undefined}
                >
                  {inCart > 0 && (
                    <span
                      className="absolute top-2.5 end-2.5 min-w-6 h-6 px-1.5 rounded-full text-xs font-bold grid place-items-center"
                      style={{ background: 'var(--a-palm)', color: '#fff' }}
                    >
                      {inCart}
                    </span>
                  )}
                  <div
                    className="w-full aspect-[4/3] rounded-lg overflow-hidden flex items-center justify-center"
                    style={{ background: 'var(--a-surface-2)' }}
                  >
                    {item.image ? (
                      <img src={item.image} alt={item.name} className="w-full h-full object-contain p-1.5" loading="lazy" />
                    ) : (
                      <ScanBarcode className="w-8 h-8 opacity-40" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-mono" style={{ color: 'var(--a-text-muted)' }}>
                      {item.sku} · {item.unit}
                    </div>
                    <div className="font-semibold text-sm leading-snug mt-0.5 line-clamp-2">{item.name}</div>
                  </div>
                  <div className="flex items-center justify-between pt-1.5 border-t" style={{ borderColor: 'var(--a-border)' }}>
                    <span className="font-mono font-bold text-base" style={{ color: 'var(--a-palm)' }}>
                      {item.price} ر.س
                    </span>
                    <span
                      className="w-8 h-8 rounded-lg flex items-center justify-center"
                      style={{ background: 'var(--a-surface-2)', color: 'var(--a-palm)' }}
                    >
                      <Plus className="w-4 h-4" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Desktop & iPad Landscape sticky checkout panel */}
        <aside
          className="hidden lg:block p-4 border-s"
          style={{ borderColor: 'var(--a-border)', background: 'var(--a-surface)' }}
        >
          <div className="sticky top-20 h-[calc(100dvh-6rem)]">{renderCartContent()}</div>
        </aside>
      </div>

      {/* Mobile & iPad Portrait sticky bottom checkout bar */}
      <div
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 a-glass px-3.5 py-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom,0px))] border-t flex items-center justify-between gap-3 print:hidden"
        style={{ borderColor: 'var(--a-border)' }}
      >
        <div>
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>
            السلة ({itemCount} صنف)
          </div>
          <div className="font-mono font-bold text-lg" style={{ color: 'var(--a-palm)' }}>
            {total.toFixed(2)} ر.س
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileCartOpen(true)}
          className="a-btn px-5 py-3 text-sm"
        >
          <ShoppingCart className="w-4 h-4" />
          مراجعة الدفع
        </button>
      </div>

      {/* Mobile Cart Sheet */}
      {mobileCartOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end print:hidden">
          <button
            type="button"
            aria-label="إغلاق السلة"
            onClick={() => setMobileCartOpen(false)}
            className="fixed inset-0 bg-black/50"
          />
          <div
            className="relative z-10 a-card rounded-b-none rounded-t-3xl p-4 pb-[max(1rem,env(safe-area-inset-bottom,0px))] max-h-[88dvh] overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-label="سلة نقطة البيع"
          >
            <div className="flex justify-center pb-2">
              <span className="w-10 h-1 rounded-full" style={{ background: 'var(--a-border-strong)' }} />
            </div>
            <button
              type="button"
              onClick={() => setMobileCartOpen(false)}
              className="a-icon-btn absolute top-3 end-3"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
            {renderCartContent()}
          </div>
        </div>
      )}

      {/* Printable 80mm Thermal Receipt Modal */}
      {receipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-5 overflow-y-auto print:static print:bg-transparent print:p-0">
          <div
            className="a-card w-full max-w-[360px] p-5 space-y-4 my-auto print:border-0 print:shadow-none print:max-w-[80mm]"
            role="dialog"
            aria-modal="true"
            aria-label={`إيصال ${receipt.receiptNo}`}
          >
            <div className="flex items-center justify-between print:hidden">
              <span className="a-pill a-pill-green">تم إصدار الإيصال</span>
              <button
                type="button"
                onClick={() => setReceipt(null)}
                className="a-icon-btn"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Thermal Receipt Body */}
            <div className="space-y-3 text-xs border border-dashed rounded-xl p-4" style={{ borderColor: 'var(--a-border-strong)' }}>
              <div className="text-center space-y-1 border-b border-dashed pb-3" style={{ borderColor: 'var(--a-border-strong)' }}>
                <BrandLogo alt="فحم النخلة" className="w-10 h-10 mx-auto object-contain" />
                <div className="font-bold text-sm">شركة فحم النخلة التجارية</div>
                <div style={{ color: 'var(--a-text-muted)' }}>فاتورة ضريبية مبسطة — جدة</div>
                <div className="font-mono text-[11px]" style={{ color: 'var(--a-text-muted)' }}>
                  الرقم الضريبي: 314632743400003 · س.ت: 7011423162
                </div>
              </div>

              <div className="flex justify-between font-mono text-[11px]">
                <span>الإيصال: {receipt.receiptNo}</span>
                <span>{new Date(receipt.createdAt).toLocaleString('ar-SA', { dateStyle: 'short', timeStyle: 'short' })}</span>
              </div>

              <div className="border-y border-dashed py-2.5 space-y-1.5" style={{ borderColor: 'var(--a-border-strong)' }}>
                {receipt.items.map((it, idx) => (
                  <div key={`${it.sku}-${idx}`} className="flex justify-between gap-2">
                    <span className="flex-1">
                      {it.name} <span className="font-mono opacity-75">×{it.qty}</span>
                    </span>
                    <span className="font-mono font-semibold">{(it.price * it.qty).toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>المجموع قبل الضريبة</span>
                  <span className="font-mono">{receipt.subtotal.toFixed(2)} ر.س</span>
                </div>
                {receipt.discountAmount > 0 && (
                  <div className="flex justify-between">
                    <span>الخصم ({receipt.discountPct}%)</span>
                    <span className="font-mono">-{receipt.discountAmount.toFixed(2)} ر.س</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>ضريبة القيمة المضافة 15%</span>
                  <span className="font-mono">{receipt.vat.toFixed(2)} ر.س</span>
                </div>
                <div className="flex justify-between text-sm font-bold pt-1.5 border-t border-dashed" style={{ borderColor: 'var(--a-border-strong)' }}>
                  <span>الإجمالي شامل الضريبة</span>
                  <span className="font-mono">{receipt.total.toFixed(2)} ر.س</span>
                </div>
                <div className="flex justify-between pt-1 text-[11px]" style={{ color: 'var(--a-text-muted)' }}>
                  <span>طريقة الدفع: {PAY_METHODS.find((m) => m.id === receipt.payMethod)?.label}</span>
                  {receipt.payMethod === 'cash' && receipt.change !== undefined && (
                    <span>الباقي: {receipt.change.toFixed(2)} ر.س</span>
                  )}
                </div>
              </div>

              <div className="text-center pt-2 border-t border-dashed font-mono text-[10px]" style={{ borderColor: 'var(--a-border-strong)', color: 'var(--a-text-muted)' }}>
                ZATCA-PHASE1 · {receipt.receiptNo} · شكراً لتسوقكم
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 print:hidden">
              <button type="button" onClick={() => window.print()} className="a-btn justify-center">
                <Printer className="w-4 h-4" />
                طباعة حرارية
              </button>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="a-btn a-btn-ghost justify-center"
                style={{ border: '1px solid var(--a-border)' }}
              >
                <MessageCircle className="w-4 h-4" />
                إرسال واتساب
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Pos() {
  return (
    <ProtectedRoute requireAnyRole={['admin', 'super_admin', 'sales']}>
      <PosInner />
    </ProtectedRoute>
  );
}
