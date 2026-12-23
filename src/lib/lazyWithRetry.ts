import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

const RETRY_CHUNK_PATTERN =
  /Failed to fetch dynamically imported module|Importing a module script failed|ChunkLoadError|Outdated Optimize Dep|Loading chunk/i;

const RELOAD_STORAGE_KEY = '__palm_lazy_reload_ts__';
const RELOAD_COOLDOWN_MS = 15_000;

function isChunkLoadError(err: unknown): boolean {
  const msg =
    err instanceof Error ? `${err.name} ${err.message}` : String(err ?? '');
  return RETRY_CHUNK_PATTERN.test(msg);
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Wraps React.lazy with automatic retries for transient network / Vite
 * optimizeDeps reloads, plus a single guarded reload if a stale chunk hash
 * persists after retries.
 */
export function lazyWithRetry<T extends ComponentType<unknown>>(
  importer: () => Promise<{ default: T }>,
): LazyExoticComponent<T> {
  return lazy(async () => {
    const delays = [250, 650];
    let lastError: unknown;

    for (let attempt = 0; attempt <= delays.length; attempt++) {
      try {
        return await importer();
      } catch (err) {
        lastError = err;
        if (!isChunkLoadError(err)) {
          throw err;
        }
        if (attempt < delays.length) {
          await wait(delays[attempt]);
        }
      }
    }

    // One guarded reload to recover from stale Vite dep hashes or new deploys.
    try {
      const lastReload = Number(sessionStorage.getItem(RELOAD_STORAGE_KEY) ?? '0');
      if (!lastReload || Date.now() - lastReload > RELOAD_COOLDOWN_MS) {
        sessionStorage.setItem(RELOAD_STORAGE_KEY, String(Date.now()));
        window.location.reload();
        // Return a pending promise while the browser navigates to the reloaded page.
        return new Promise<{ default: T }>(() => undefined);
      }
    } catch {
      // Ignore storage access errors in restricted iframe contexts.
    }

    throw lastError;
  });
}
