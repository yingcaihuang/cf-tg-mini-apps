import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        main: 'index.html',
        analytics: 'analytics-dashboard.html',
        nav: 'nav.html'
      }
    }
  },
  server: {
    port: 3000,
    host: true
  }
})
