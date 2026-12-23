import type { Plugin } from 'vite';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

type Options = {
  /**
   * Source filename basenames (without extension) of LCP image candidates,
   * in priority order. First one resolved in the emitted bundle wins.
   */
  candidates?: string[];
  /** Format priority. Default: ['avif','webp','jpg','png']. */
  formats?: Array<'avif' | 'webp' | 'jpg' | 'png'>;
  /**
   * Responsive mode: base name whose width variants (`<base>-<w>-<hash>.<fmt>`)
   * form an imagesrcset, plus the matching `sizes`. Lets phones preload the
   * 640w file instead of the 1920w one (no double download).
   */
  responsive?: { base: string; sizes: string };
  /** Direct public image preload (for static files under public/). */
  publicImage?: { href: string; type: string; srcset?: string; sizes?: string };
  /**
   * Font file basenames to preload on every route (woff2). Use only for
   * faces painted above the fold: their late swap is the main layout shift.
   */
  fonts?: string[];
};

const MIME: Record<string, string> = {
  avif: 'image/avif',
  webp: 'image/webp',
  jpg: 'image/jpeg',
  png: 'image/png',
};

/**
 * Build-only Vite plugin that injects
 *   <link rel="preload" as="image" type="..." fetchpriority="high" href="...">
 * into the emitted `dist/index.html`.
 */
export function lcpPreload(opts: Options): Plugin {
  const formats = opts.formats ?? ['avif', 'webp', 'jpg', 'png'];
  let outDir = 'dist';
  let base = '/';

  return {
    name: 'lcp-preload',
    apply: 'build',
    configResolved(cfg) {
      outDir = cfg.build.outDir;
      base = cfg.base || '/';
    },
    async writeBundle(_, bundle) {
      const files = Object.keys(bundle);
      let href: string | null = opts.publicImage?.href ?? null;
      let mime: string | null = opts.publicImage?.type ?? null;
      let srcsetAttr = opts.publicImage?.srcset
        ? ` imagesrcset="${opts.publicImage.srcset}"${opts.publicImage.sizes ? ` imagesizes="${opts.publicImage.sizes}"` : ''}`
        : '';

      if (!href && opts.candidates?.length) {
        let fmt: string | null = null;
        outer: for (const name of opts.candidates) {
          for (const f of formats) {
            const match = files.find((p) => p.includes(name) && p.endsWith(`.${f}`));
            if (match) {
              href = base.replace(/\/$/, '') + '/' + match;
              fmt = f;
              mime = MIME[f];
              break outer;
            }
          }
        }
        if (href && fmt && opts.responsive) {
          const re = new RegExp(`(?:^|/)${opts.responsive.base}-(?:(\\d+)-)?[^/]*\\.${fmt}$`);
          const found = files
            .map((f) => ({ f, m: f.match(re) }))
            .filter((x): x is { f: string; m: RegExpMatchArray } => !!x.m);
          const variants = (
            await Promise.all(
              found.map(async ({ f, m }) => {
                let w = 0;
                try {
                  const sharp = (await import('sharp')).default;
                  w = (await sharp(resolve(outDir, f)).metadata()).width ?? 0;
                } catch {
                  w = m[1] ? Number(m[1]) : 0;
                }
                return { url: base.replace(/\/$/, '') + '/' + f, w };
              }),
            )
          )
            .filter((v) => v.w > 0)
            .sort((a, b) => a.w - b.w);
          if (variants.length > 1) {
            href = variants[0].url;
            srcsetAttr = ` imagesrcset="${variants.map((v) => `${v.url} ${v.w}w`).join(', ')}" imagesizes="${opts.responsive.sizes}"`;
          }
        }
      }

      const fontLinks = (opts.fonts ?? [])
        .map((name) => files.find((p) => p.includes(name) && p.endsWith('.woff2')))
        .filter((f): f is string => !!f)
        .map((f) => `<link rel="preload" as="font" type="font/woff2" href="${base.replace(/\/$/, '')}/${f}" crossorigin />`)
        .join('\n    ');

      const indexPath = resolve(outDir, 'index.html');
      let html: string;
      try {
        html = readFileSync(indexPath, 'utf8');
      } catch {
        return;
      }

      const parts: string[] = [];
      if (href && mime) {
        const link = `<link rel="preload" as="image" type="${mime}" href="${href}"${srcsetAttr} fetchpriority="high" />`;
        const tag = `<script>if(location.pathname==='/'){document.head.insertAdjacentHTML('beforeend',${JSON.stringify(link)})}</script>`;
        if (!html.includes(tag)) parts.push(tag);
      }
      if (fontLinks) parts.push(fontLinks);
      if (!parts.length) return;

      const anchor = html.indexOf('<meta name="viewport"');
      const insertAt = anchor >= 0 ? html.indexOf('>', anchor) + 1 : html.indexOf('</head>');
      writeFileSync(indexPath, html.slice(0, insertAt) + `\n    ${parts.join('\n    ')}` + html.slice(insertAt));
    },
  };
}
