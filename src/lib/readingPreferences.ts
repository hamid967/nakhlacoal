import { useCallback, useEffect, useState } from 'react';
import { patchSiteTemplate, useSiteTemplate } from './siteTemplate';

export const REDUCE_MOTION_KEY = 'palm-reduce-motion';
export const READING_PREFS_EVENT = 'palm-reading-prefs-updated';

export function loadReduceMotion(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(REDUCE_MOTION_KEY) === '1';
  } catch {
    return false;
  }
}

export function applyReduceMotionToDom(enabled: boolean): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (enabled) {
    root.setAttribute('data-reduce-motion', '1');
  } else {
    root.removeAttribute('data-reduce-motion');
  }
}

export function saveReduceMotion(enabled: boolean): void {
  applyReduceMotionToDom(enabled);
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(REDUCE_MOTION_KEY, enabled ? '1' : '0');
    window.dispatchEvent(new CustomEvent(READING_PREFS_EVENT, { detail: { reduceMotion: enabled } }));
  } catch {
    /* ignore storage errors (e.g. private browsing) */
  }
}

export function useReadingPreferences() {
  const tpl = useSiteTemplate();
  const [reduceMotion, setReduceMotion] = useState<boolean>(() => {
    const initial = loadReduceMotion();
    applyReduceMotionToDom(initial);
    return initial;
  });

  useEffect(() => {
    applyReduceMotionToDom(reduceMotion);
  }, [reduceMotion]);

  useEffect(() => {
    const onCustom = (e: Event) => {
      const detail = (e as CustomEvent<{ reduceMotion?: boolean }>).detail;
      const next = typeof detail?.reduceMotion === 'boolean' ? detail.reduceMotion : loadReduceMotion();
      applyReduceMotionToDom(next);
      setReduceMotion(next);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === REDUCE_MOTION_KEY) {
        const next = loadReduceMotion();
        applyReduceMotionToDom(next);
        setReduceMotion(next);
      }
    };
    window.addEventListener(READING_PREFS_EVENT, onCustom);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(READING_PREFS_EVENT, onCustom);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const toggleReduceMotion = useCallback(() => {
    setReduceMotion((prev) => {
      const next = !prev;
      saveReduceMotion(next);
      return next;
    });
  }, []);

  const isLargeText = tpl.fontScale === 'large';

  const toggleLargeText = useCallback(() => {
    patchSiteTemplate({ fontScale: isLargeText ? 'normal' : 'large' });
  }, [isLargeText]);

  return {
    reduceMotion,
    toggleReduceMotion,
    isLargeText,
    toggleLargeText,
  };
}
