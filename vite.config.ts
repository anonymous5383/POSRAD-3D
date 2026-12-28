import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const previewHost = loadEnv('development', '.', 'CODEX_PREVIEW_HOST').CODEX_PREVIEW_HOST
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 3000, strictPort: true, allowedHosts: previewHost ? [previewHost] : [] },
  preview: { port: 3000, strictPort: true, allowedHosts: previewHost ? [previewHost] : [] },
  build: {
    license: true,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules\/three\/build/ },
            { name: 'position-data', test: /src\/data\/positions\// },
          ],
        },
      },
    },
    chunkSizeWarningLimit: 850,
  },
})
