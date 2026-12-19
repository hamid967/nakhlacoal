import type { Plugin } from 'vite';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

type Options = {
  /**
   * Source filename basenames (without extension) of LCP image candidates,
   * in priority order. First one resolved in the emitted bundle wins.
   */
  candidates: string[];
  /** Format priority. Default: ['avif','webp','jpg','png']. */
  formats?: Array<'avif' | 'webp' | 'jpg' | 'png'>;
  /**
   * Responsive mode: base name whose width variants (`<base>-<w>-<hash>.<fmt>`)
   * form an imagesrcset, plus the matching `sizes`. Lets phones preload the
   * 640w file instead of the 1920w one (no double download).
   */
  responsive?: { base: string; sizes: string };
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
 *
 * Implementation note: Vite calls `transformIndexHtml` BEFORE `generateBundle`,
 * so we can't observe hashed asset names there. Instead we patch the file in
 * `writeBundle`, after both the HTML and the assets exist on disk.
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
      let href: string | null = null;
      let fmt: string | null = null;
      outer: for (const name of opts.candidates) {
        for (const f of formats) {
          const match = files.find((p) => p.includes(name) && p.endsWith(`.${f}`));
          if (match) {
            href = base.replace(/\/$/, '') + '/' + match;
            fmt = f;
            break outer;
          }
        }
      }
      const fontLinks = (opts.fonts ?? [])
        .map((name) => files.find((p) => p.includes(name) && p.endsWith('.woff2')))
        .filter((f): f is string => !!f)
        .map((f) => `<link rel="preload" as="font" type="font/woff2" href="${base.replace(/\/$/, '')}/${f}" crossorigin />`)
        .join('\n    ');
      if (!href || !fmt) return;

      let srcsetAttr = '';
      if (opts.responsive) {
        // Width either comes from the name (`<base>-<w>-<hash>`) or, for
        // imagetools output (`<base>-<hash>`), from the file's own header.
        const re = new RegExp(`(?:^|/)${opts.responsive.base}-(?:(\\d+)-)?[^/]*\\.${fmt}$`);
        const found = files
          .map((f) => ({ f, m: f.match(re) }))
          .filter((x): x is { f: string; m: RegExpMatchArray } => !!x.m);
        const variants = (
          await Promise.all(
            found.map(async ({ f, m }) => {
              // A hash can itself look like `<digits>-…`, so the real header wins.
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
          // The single href is the smallest file: browsers without imagesrcset
          // support then fetch the cheap one, never a second large copy.
          href = variants[0].url;
          srcsetAttr = ` imagesrcset="${variants.map((v) => `${v.url} ${v.w}w`).join(', ')}" imagesizes="${opts.responsive.sizes}"`;
        }
      }

      const indexPath = resolve(outDir, 'index.html');
      let html: string;
      try {
        html = readFileSync(indexPath, 'utf8');
      } catch {
        return;
      }
      const link = `<link rel="preload" as="image" type="${MIME[fmt]}" href="${href}"${srcsetAttr} fetchpriority="high" />`;
      // The hero photo is the LCP only on the home route. Inject the preload from an inline script
      // guarded by the pathname so inner pages (e.g. the product page) don't download it for nothing.
      const tag = `<script>if(location.pathname==='/'){document.head.insertAdjacentHTML('beforeend',${JSON.stringify(link)})}</script>`;
      if (html.includes(tag)) return;
      // Place it as early as possible (before scripts/styles) so the fetch starts first.
      const anchor = html.indexOf('<meta name="viewport"');
      const insertAt = anchor >= 0 ? html.indexOf('>', anchor) + 1 : html.indexOf('</head>');
      const head = fontLinks ? `\n    ${tag}\n    ${fontLinks}` : `\n    ${tag}`;
      writeFileSync(indexPath, html.slice(0, insertAt) + head + html.slice(insertAt));
    },
  };
}
