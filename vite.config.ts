import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { imagetools } from "vite-imagetools";
import { visualizer } from "rollup-plugin-visualizer";
import { VitePWA } from "vite-plugin-pwa";
import { lcpPreload } from "./vite-plugins/lcp-preload";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "0.0.0.0",
    port: 3000,
  },
  optimizeDeps: {
    include: [
      "react",
      "react-dom",
      "react-dom/client",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "react-router-dom",
      "@radix-ui/react-dialog",
      "@radix-ui/react-tabs",
      "@radix-ui/react-select",
      "@radix-ui/react-accordion",
      "@radix-ui/react-dropdown-menu",
      "framer-motion",
      "react-helmet-async",
      "lucide-react",
    ],
  },
  plugins: [
    react(),
    imagetools({
      defaultDirectives: (url) => {
        if (url.searchParams.has("picture")) {
          return new URLSearchParams({
            format: "avif;webp;jpg",
            w: "640;960;1280;1600",
            as: "picture",
          });
        }
        return new URLSearchParams();
      },
    }),
    // Inject <link rel="preload" fetchpriority="high"> for the Home LCP incense charcoal photo.
    lcpPreload({
      publicImage: {
        href: '/images/products/al-nakhla/al-nakhla-01-main-800.webp',
        type: 'image/webp',
        srcset: '/images/products/al-nakhla/al-nakhla-01-main-480.webp 480w, /images/products/al-nakhla/al-nakhla-01-main-800.webp 800w, /images/products/al-nakhla/al-nakhla-01-main-1024.webp 1024w',
        sizes: '(min-width: 1280px) 600px, (min-width: 1024px) 48vw, 100vw',
      },
      // Arabic faces in the header and hero: without a preload they swap in
      // late and shift the nav and headline (home CLS went over 0.1).
      fonts: [
        'amiri-arabic-700-normal',
        'ibm-plex-sans-arabic-arabic-400-normal',
        'ibm-plex-sans-arabic-arabic-500-normal',
        'ibm-plex-sans-arabic-arabic-600-normal',
        // Latin digits, dash and spaces inside the Arabic headline and lead.
        'cormorant-garamond-latin-600-normal',
        'ibm-plex-sans-arabic-latin-400-normal',
      ],
    }),
    // Service Worker via Workbox — caches static assets, fonts, images, and Supabase Storage
    // for near-instant repeat visits. Auto-updates in the background on new deploys.
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      workbox: {
        // Precache only the app shell. Images and fonts are cached at runtime
        // (CacheFirst below); heavy on-demand chunks are never precached.
        globPatterns: ['**/*.{js,css,html}', 'icon-*.png', 'favicon*', 'apple-touch-icon.png'],
        globIgnores: ['**/content.*.js', '**/{tr,zh,fr}-*.js', '**/fonts-zh-*', '**/generateCategoricalChart-*.js', '**/Invoices-*.js', '**/*jspdf*', '**/*html2canvas*', '**/stats.html'],
        navigateFallbackDenylist: [/^\/api/, /^\/admin/, /^\/portal/, /supabase/],
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.destination === 'image',
            handler: 'CacheFirst',
            options: {
              cacheName: 'palm-images',
              expiration: { maxEntries: 120, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            urlPattern: ({ request }) => request.destination === 'font',
            handler: 'CacheFirst',
            options: {
              cacheName: 'palm-fonts',
              expiration: { maxEntries: 40, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
          {
            urlPattern: /^https:\/\/.*\.supabase\.co\/storage\/v1\/object\/public\//,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'palm-storage',
              expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 14 },
            },
          },
        ],
      },
      manifest: false, // project ships its own public/manifest.webmanifest
      devOptions: {
        // Keep SW disabled in dev so it never serves stale Vite ?v=... dep chunks
        // across restarts (which caused mismatched React instances / invalid hook calls).
        enabled: false,
      },
    }),
    // Bundle analyzer — writes dist/stats.html on `ANALYZE=1 npm run build`.
    process.env.ANALYZE ? visualizer({
      filename: 'dist/stats.html',
      gzipSize: true,
      brotliSize: true,
      template: 'treemap',
    }) : null,
    mode === "development" && componentTagger(),
  ].filter(Boolean),
  resolve: {
    dedupe: ["react", "react-dom", "react-router-dom"],
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (/[\\/]node_modules[\\/]swiper[\\/]/.test(id)) return 'swiper';
          if (/[\\/]node_modules[\\/]@supabase[\\/]/.test(id)) return 'supabase';
          if (/[\\/]node_modules[\\/](i18next|react-i18next)[\\/]/.test(id)) return 'i18n';
          if (/[\\/]node_modules[\\/](react-hook-form|@hookform|zod)[\\/]/.test(id)) return 'forms';
          // three/@react-three and recharts are intentionally NOT assigned:
          // a partial manual chunk drags React/jsx-runtime into it and forces
          // the entry to preload it on every page. Left alone, Rollup keeps
          // them in the lazy chunks that actually use them (intro, charts).
        },
      },
    },
  },
}));
