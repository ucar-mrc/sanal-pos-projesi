import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Backend'e dokunmadan CORS sorununu aşmak için tüm /api isteklerini
// API Gateway'e (8083) proxy'liyoruz.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8083',
        changeOrigin: true,
      },
    },
  },
})
