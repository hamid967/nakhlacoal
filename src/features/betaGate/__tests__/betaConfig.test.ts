import { describe, expect, it } from 'vitest';
import {
  BETA_FILM_CHAPTERS,
  BETA_FILM_DURATION_SEC,
  BETA_GALLERY_ITEMS,
  calculateScrollProgress,
  filterGalleryItems,
  formatPlateNumber,
  formatTimeMMSS,
  getActiveChapter,
  getChapterProgress,
  isBypassRoute,
  shouldShowBetaGate,
} from '../betaConfig';

describe('betaConfig', () => {
  it('does not block visitors on public routes by default', () => {
    for (const pathname of ['/', '/products', '/checkout']) {
      expect(shouldShowBetaGate({ pathname, search: '', entered: false })).toBe(false);
    }
  });

  it('when enabled, shows the gate on public routes until explicitly entered', () => {
    expect(shouldShowBetaGate({ pathname: '/', search: '', entered: false, enabled: true })).toBe(true);
    expect(shouldShowBetaGate({ pathname: '/products', search: '', entered: false, enabled: true })).toBe(true);
    expect(shouldShowBetaGate({ pathname: '/', search: '', entered: true, enabled: true })).toBe(false);
  });

  it('always shows the beta gate on /preview, /beta, or ?preview=1 even after entering', () => {
    expect(shouldShowBetaGate({ pathname: '/preview', search: '', entered: true })).toBe(true);
    expect(shouldShowBetaGate({ pathname: '/beta', search: '', entered: true })).toBe(true);
    expect(shouldShowBetaGate({ pathname: '/', search: '?preview=1', entered: true })).toBe(true);
  });

  it('allows direct access to admin, portal, auth, pos, and studio routes', () => {
    expect(isBypassRoute('/admin')).toBe(true);
    expect(isBypassRoute('/admin/website')).toBe(true);
    expect(isBypassRoute('/portal/orders')).toBe(true);
    expect(isBypassRoute('/studio-3d')).toBe(true);
    expect(isBypassRoute('/auth')).toBe(true);
    expect(shouldShowBetaGate({ pathname: '/studio-3d', search: '', entered: false, enabled: true })).toBe(false);
  });

  it('maps film timeline seconds to the exact chapter and wraps cleanly on loop', () => {
    expect(getActiveChapter(0).chapter.id).toBe(BETA_FILM_CHAPTERS[0].id);
    expect(getActiveChapter(9).chapter.id).toBe(BETA_FILM_CHAPTERS[1].id);
    expect(getActiveChapter(18).chapter.id).toBe(BETA_FILM_CHAPTERS[2].id);
    expect(getActiveChapter(28).chapter.id).toBe(BETA_FILM_CHAPTERS[3].id);
    expect(getActiveChapter(BETA_FILM_DURATION_SEC + 1).chapter.id).toBe(BETA_FILM_CHAPTERS[0].id);
  });

  it('computes per-chapter hairline progress rails accurately', () => {
    expect(getChapterProgress(0, 0)).toBe(0);
    expect(getChapterProgress(0, 4)).toBeCloseTo(0.5);
    expect(getChapterProgress(0, 10)).toBe(1);
    expect(getChapterProgress(1, 4)).toBe(0);
    expect(getChapterProgress(1, 12)).toBeCloseTo(0.5);
  });

  it('filters gallery monograph plates by discipline and formats Roman indices', () => {
    expect(filterGalleryItems('all').length).toBe(BETA_GALLERY_ITEMS.length);
    expect(filterGalleryItems('craft').every((i) => i.category === 'craft')).toBe(true);
    expect(filterGalleryItems('heritage').length).toBeGreaterThanOrEqual(1);
    expect(filterGalleryItems('hospitality').length).toBeGreaterThanOrEqual(1);
    expect(formatPlateNumber(0)).toBe('I');
    expect(formatPlateNumber(5)).toBe('VI');
  });

  it('calculates scroll progress safely in [0, 1]', () => {
    expect(calculateScrollProgress(0, 1000, 1000)).toBe(0);
    expect(calculateScrollProgress(500, 2000, 1000)).toBeCloseTo(0.5);
    expect(calculateScrollProgress(1500, 2000, 1000)).toBe(1);
    expect(calculateScrollProgress(-100, 2000, 1000)).toBe(0);
  });

  it('formats playback durations safely as M:SS', () => {
    expect(formatTimeMMSS(0)).toBe('0:00');
    expect(formatTimeMMSS(8.9)).toBe('0:08');
    expect(formatTimeMMSS(32)).toBe('0:32');
    expect(formatTimeMMSS(-5)).toBe('0:00');
  });

  it('never repeats images across the hero (0), film chapters, and gallery plates', () => {
    const used = [
      0,
      ...BETA_FILM_CHAPTERS.map((ch) => ch.imageIndex),
      ...BETA_GALLERY_ITEMS.map((item) => item.imageIndex),
    ];
    expect(new Set(used).size).toBe(used.length);
  });
});
