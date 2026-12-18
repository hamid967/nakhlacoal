import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INTRO_STORAGE_KEY, markIntroSeen, shouldPlayIntro } from '../shouldPlayIntro';

const DAY = 24 * 60 * 60 * 1000;
const HUMAN_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

function setUrl(path: string) {
  window.history.replaceState(null, '', path);
}
function setNav(props: Record<string, unknown>) {
  for (const [k, v] of Object.entries(props)) {
    Object.defineProperty(window.navigator, k, { value: v, configurable: true });
  }
}
function setReducedMotion(on: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: on && query.includes('prefers-reduced-motion'),
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}
function fakeWebGL(ok: boolean) {
  const lose = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    (() => (ok ? { getExtension: () => ({ loseContext: lose }) } : null)) as never,
  );
  return lose;
}

describe('shouldPlayIntro', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setUrl('/');
    setNav({ userAgent: HUMAN_UA, webdriver: false, hardwareConcurrency: 8, deviceMemory: 8, connection: undefined });
    setReducedMotion(false);
    fakeWebGL(true);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('plays 3D for a capable first-time visitor on /', () => {
    expect(shouldPlayIntro()).toBe('3d');
  });

  it('releases the WebGL probe context', () => {
    vi.restoreAllMocks();
    const lose = fakeWebGL(true);
    shouldPlayIntro();
    expect(lose).toHaveBeenCalled();
  });

  it('never plays off the home route', () => {
    setUrl('/products');
    expect(shouldPlayIntro()).toBe('none');
  });

  it.each([
    'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    'Mozilla/5.0 (Linux; Android 11) Chrome-Lighthouse',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 HeadlessChrome/131.0',
    'facebookexternalhit/1.1',
    'WhatsApp/2.23',
  ])('skips bots / previews: %s', (ua) => {
    setNav({ userAgent: ua });
    expect(shouldPlayIntro()).toBe('none');
  });

  it('skips automation (navigator.webdriver)', () => {
    setNav({ webdriver: true });
    expect(shouldPlayIntro()).toBe('none');
  });

  it('honours ?nointro', () => {
    setUrl('/?nointro');
    expect(shouldPlayIntro()).toBe('none');
  });

  it('skips when seen within 7 days, plays again after', () => {
    const now = Date.now();
    window.localStorage.setItem(INTRO_STORAGE_KEY, String(now - 2 * DAY));
    expect(shouldPlayIntro(now)).toBe('none');
    window.localStorage.setItem(INTRO_STORAGE_KEY, String(now - 8 * DAY));
    expect(shouldPlayIntro(now)).toBe('3d');
  });

  it('markIntroSeen stores a timestamp that suppresses the next visit', () => {
    markIntroSeen(1_700_000_000_000);
    expect(window.localStorage.getItem(INTRO_STORAGE_KEY)).toBe('1700000000000');
    expect(shouldPlayIntro(1_700_000_000_000 + DAY)).toBe('none');
  });

  it('survives storage that throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(shouldPlayIntro()).toBe('3d');
    expect(() => markIntroSeen()).not.toThrow();
  });

  it('uses the CSS version for prefers-reduced-motion', () => {
    setReducedMotion(true);
    expect(shouldPlayIntro()).toBe('css');
  });

  it('uses the CSS version for data saver and slow connections', () => {
    setNav({ connection: { saveData: true } });
    expect(shouldPlayIntro()).toBe('css');
    setNav({ connection: { effectiveType: '3g' } });
    expect(shouldPlayIntro()).toBe('css');
    setNav({ connection: { effectiveType: 'slow-2g' } });
    expect(shouldPlayIntro()).toBe('css');
    setNav({ connection: { effectiveType: '4g' } });
    expect(shouldPlayIntro()).toBe('3d');
  });

  it('uses the CSS version on low-end hardware', () => {
    setNav({ hardwareConcurrency: 4, deviceMemory: 2 });
    expect(shouldPlayIntro()).toBe('css');
  });

  it('uses the CSS version without WebGL', () => {
    vi.restoreAllMocks();
    fakeWebGL(false);
    expect(shouldPlayIntro()).toBe('css');
  });

  it('skips when the document is hidden', () => {
    const spy = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    expect(shouldPlayIntro()).toBe('none');
    spy.mockRestore();
  });

  it('?intro=3d|css forces a mode (QA), even for automation', () => {
    setNav({ webdriver: true });
    setUrl('/?intro=3d');
    expect(shouldPlayIntro()).toBe('3d');
    setUrl('/?intro=css');
    expect(shouldPlayIntro()).toBe('css');
  });
});
