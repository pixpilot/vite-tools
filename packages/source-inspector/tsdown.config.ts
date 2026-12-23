import { defineConfig } from '@internal/tsdown-config';

export default defineConfig({
  entry: {
    vite: 'src/vite/index.ts',
    next: 'src/next/index.ts',
    'next/client': 'src/next/client.ts',
    'next/loader': 'src/next/loader.ts',
    'next/route': 'src/next/route.ts',
    // The browser runtime is its own entry rather than part of the plugin bundle: the Vite
    // plugin reads it off disk and serves it to the page, so it has to survive publishing
    // as a self-contained file at `dist/client/runtime.js`.
    'client/runtime': 'src/client/runtime.ts',
  },
  dts: true,
  minify: false,
  clean: true,
  // Keep `process.env.NODE_ENV` intact in the output so each consumer's bundler
  // (Next.js, Vite, etc.) can dead-code-eliminate dev-only guards in production.
  // A `browser` platform would inline it at build time, making dev-only code run
  // unconditionally in shipped bundles.
  platform: 'neutral',
});
