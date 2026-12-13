export default defineNuxtConfig({
  compatibilityDate: '2026-04-01',
  srcDir: 'app',
  css: ['~/assets/css/main.css'],
  modules: ['@pinia/nuxt'],
  runtimeConfig: {
    public: { apiBase: 'http://localhost:3001/api' }
  },
})