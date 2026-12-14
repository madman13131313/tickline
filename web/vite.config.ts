import { defineConfig } from 'vite'

export default defineConfig({
  build: { outDir: '../server/wwwroot', emptyOutDir: true },
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:5184',
      '/market': { target: 'http://127.0.0.1:5184', ws: true },
    },
  },
})
