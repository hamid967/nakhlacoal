import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  REDUCE_MOTION_KEY,
  applyReduceMotionToDom,
  loadReduceMotion,
  saveReduceMotion,
} from '@/lib/readingPreferences';

describe('readingPreferences', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-reduce-motion');
  });

  afterEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-reduce-motion');
  });

  it('defaults reduceMotion to false when unset', () => {
    expect(loadReduceMotion()).toBe(false);
  });

  it('persists reduceMotion=true and sets data-reduce-motion="1" on <html>', () => {
    saveReduceMotion(true);
    expect(window.localStorage.getItem(REDUCE_MOTION_KEY)).toBe('1');
    expect(loadReduceMotion()).toBe(true);
    expect(document.documentElement.getAttribute('data-reduce-motion')).toBe('1');
  });

  it('clears data-reduce-motion attribute when turned back off', () => {
    applyReduceMotionToDom(true);
    expect(document.documentElement.getAttribute('data-reduce-motion')).toBe('1');
    saveReduceMotion(false);
    expect(window.localStorage.getItem(REDUCE_MOTION_KEY)).toBe('0');
    expect(loadReduceMotion()).toBe(false);
    expect(document.documentElement.hasAttribute('data-reduce-motion')).toBe(false);
  });
});
