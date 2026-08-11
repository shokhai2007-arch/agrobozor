import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    // ngrok tunnel orqali kirish uchun (URL har chaqiruvda o'zgaradi, shuning uchun true)
    allowedHosts: true,
    // API/statik so'rovlar backendga proxy'lanadi (Telegram'dan ham ishlashi uchun same-origin)
    proxy: {
      "/api": process.env.VITE_PROXY_TARGET || "http://localhost:8000",
      "/static": process.env.VITE_PROXY_TARGET || "http://localhost:8000",
    },
  },
})
