import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: './',
  build: {
    rollupOptions: {
      output:
        mode === 'standalone'
          ? { inlineDynamicImports: true }
          : {
              manualChunks(id) {
                if (/\/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react-vendor'
              },
            },
    },
  },
}))
