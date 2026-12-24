import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import HomeIntro from '../HomeIntro';
import { INTRO_TOTAL_MS } from '../introSlides';
import { INTRO_STORAGE_KEY } from '../shouldPlayIntro';

const EXIT = 1000;

describe('HomeIntro', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    window.history.replaceState(null, '', '/?intro=css');
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    window.history.replaceState(null, '', '/');
  });

  it('ends by itself after 10 seconds and gives scrolling back', () => {
    render(<HomeIntro />);
    expect(INTRO_TOTAL_MS).toBe(10_000);
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(document.documentElement.style.overflow).toBe('hidden');
    act(() => { vi.advanceTimersByTime(INTRO_TOTAL_MS + EXIT); });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.documentElement.style.overflow).toBe('');
    expect(localStorage.getItem(INTRO_STORAGE_KEY)).toBeTruthy();
  });

  it('can be skipped with the button or Escape', () => {
    for (const skip of [
      () => fireEvent.click(document.querySelector('.pc-intro__skip')!),
      () => fireEvent.keyDown(window, { key: 'Escape' }),
    ]) {
      render(<HomeIntro />);
      act(() => { skip(); vi.advanceTimersByTime(EXIT); });
      expect(screen.queryByRole('dialog')).toBeNull();
      cleanup();
    }
  });
});
