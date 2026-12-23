/// <reference types="vite/client" />
/// <reference types="vite-imagetools/client" />
/// <reference types="vite-plugin-pwa/client" />


declare module "*&picture" {
  const out: {
    sources: Record<string, string>;
    img: { src: string; w: number; h: number };
  };
  export default out;
}
declare module "*?picture" {
  const out: {
    sources: Record<string, string>;
    img: { src: string; w: number; h: number };
  };
  export default out;
}

// vite-imagetools query imports used by src/components/home/homeImages.ts
declare module "*&as=srcset" {
  const srcset: string;
  export default srcset;
}
declare module "*&format=jpg" {
  const src: string;
  export default src;
}
declare module "*&quality=78" {
  const src: string;
  export default src;
}
declare module "*&quality=75" {
  const src: string;
  export default src;
}
