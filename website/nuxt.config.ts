export default defineNuxtConfig({
  compatibilityDate: '2026-04-01',
  srcDir: 'app',
  css: ['~/assets/css/main.css'],
  modules: ['@pinia/nuxt'],
  runtimeConfig: {
    public: { apiBase: process.env.NUXT_PUBLIC_API_BASE || 'http://localhost:3001/api' }
  },
})
