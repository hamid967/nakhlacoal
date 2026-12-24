import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, ChevronDown, Globe, Loader2 } from 'lucide-react';
import { setLanguage } from '@/i18n';
import { LANGUAGES, languageOf, type LanguageCode } from '@/i18n/languages';
import { tx } from '@/i18n/tx';

/** Language picker. Each language is written in its own name and its own typeface. */
export function LanguageToggle({ compact = false }: { compact?: boolean }) {
  const { i18n } = useTranslation();
  const current = languageOf(i18n.language);
  const isAr = current.code === 'ar';
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<LanguageCode | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const items = () => Array.from(rootRef.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? []);

  useEffect(() => {
    if (!open) return;
    rootRef.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  const choose = async (code: LanguageCode) => {
    if (code !== current.code) {
      setPending(code);
      try {
        await setLanguage(code);
      } catch {
        // Offline or a failed download: stay on the current language.
      }
      setPending(null);
    }
    close();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === 'Escape' || e.key === 'Tab') {
      if (e.key === 'Escape') e.stopPropagation();
      close();
      return;
    }
    const list = items();
    const i = list.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: list.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    list[(to + list.length) % list.length]?.focus();
  };

  return (
    <div ref={rootRef} className="relative" onKeyDown={onKeyDown}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${isAr ? 'تغيير اللغة' : tx('Change language')} — ${current.name}`}
        className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border border-gold/30 text-sm font-semibold text-gold-ink transition-colors hover:border-gold ${
          compact ? 'min-w-11 justify-center px-2 sm:px-2.5' : 'px-4'
        }`}
      >
        <Globe className={`h-4 w-4 ${compact ? 'hidden sm:block' : ''}`} aria-hidden />
        <span className="pc-lang" lang={current.hreflang}>{compact ? current.short : current.name}</span>
        <ChevronDown className={`h-3 w-3 transition-transform ${compact ? 'hidden sm:block' : ''} ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      {open && (
        <ul
          role="menu"
          aria-label={isAr ? 'اللغة' : tx('Language')}
          className="absolute end-0 top-full z-50 mt-2 w-48 rounded-xl border border-gold/30 bg-popover p-1.5 text-popover-foreground shadow-luxe"
        >
          {LANGUAGES.map((l) => {
            const active = l.code === current.code;
            return (
              <li key={l.code} role="none">
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  tabIndex={-1}
                  lang={l.hreflang}
                  dir={l.dir}
                  disabled={pending !== null}
                  onClick={() => void choose(l.code)}
                  className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 transition-colors hover:bg-gold/15 ${
                    active ? 'text-gold-ink' : ''
                  }`}
                >
                  <span className="pc-lang pc-lang--name">{l.name}</span>
                  {pending === l.code ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  ) : active ? (
                    <Check className="h-4 w-4" aria-hidden />
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
