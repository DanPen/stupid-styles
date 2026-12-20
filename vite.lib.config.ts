import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/** Builds the library itself (src/) into lib/, for publishing. `vite.config.ts` builds the examples. */
export default defineConfig({
  plugins: [react()],
  publicDir: false,
  build: {
    outDir: 'lib',
    emptyOutDir: true,
    sourcemap: true,
    minify: false,
    lib: {
      entry: { index: 'src/index.ts', testing: 'src/testing.ts' },
      formats: ['es'],
    },
    rollupOptions: {
      // Everything the library imports is installed alongside it, not bundled into it.
      external: [/^react($|\/)/, /^@chenglou\/pretext($|\/)/, /^@capsizecss\//],
    },
  },
})
