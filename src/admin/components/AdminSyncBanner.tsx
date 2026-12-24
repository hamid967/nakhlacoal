import { AlertTriangle, CloudOff, Database, RefreshCw } from 'lucide-react';

interface AdminSyncBannerProps {
  isConfigured: boolean;
  loading: boolean;
  saving: boolean;
  error: string | null;
  conflict: boolean;
  version: number;
  updatedAt: string | null;
  onReload: () => void;
}

export function AdminSyncBanner({
  isConfigured,
  loading,
  saving,
  error,
  conflict,
  version,
  updatedAt,
  onReload,
}: AdminSyncBannerProps) {
  if (!isConfigured) {
    return (
      <div
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs"
        role="status"
      >
        <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200">
          <CloudOff className="h-4 w-4 shrink-0" aria-hidden />
          <span>
            وضع العرض المحلي: قاعدة البيانات (Supabase) غير متصلة في هذه البيئة. لا يتم حفظ السجلات في المتصفح ولا عرض بيانات تجريبية كبيانات حقيقية.
          </span>
        </div>
      </div>
    );
  }

  if (error || conflict) {
    return (
      <div
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs"
        role="alert"
      >
        <div className="flex items-center gap-2 text-red-700 dark:text-red-300">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
          <span>{error || 'حدث تعارض في إصدار البيانات.'}</span>
        </div>
        <button
          type="button"
          onClick={onReload}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 px-3 py-1.5 text-xs font-semibold hover:bg-red-500/10"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden />
          <span>إعادة التحميل</span>
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs" style={{ borderColor: 'var(--a-border)', color: 'var(--a-text-muted)' }}>
      <div className="flex items-center gap-2">
        <Database className="h-3.5 w-3.5" style={{ color: 'var(--a-palm)' }} aria-hidden />
        <span>
          {loading
            ? 'جاري المزامنة مع قاعدة البيانات...'
            : saving
              ? 'جاري حفظ التغييرات...'
              : `مربوط بقاعدة البيانات (الإصدار v${version}${updatedAt ? ` · ${new Date(updatedAt).toLocaleString('ar-SA')}` : ''})`}
        </span>
      </div>
      <button
        type="button"
        onClick={onReload}
        disabled={loading || saving}
        className="inline-flex items-center gap-1 rounded-md px-2 py-1 hover:opacity-80"
      >
        <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden />
        <span>تحديث</span>
      </button>
    </div>
  );
}
