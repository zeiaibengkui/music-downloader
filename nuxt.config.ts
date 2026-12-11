import { join } from 'node:path'

export default defineNuxtConfig({
  modules: ['@nuxt/ui'],
  css: ['~/assets/css/main.css'],
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  runtimeConfig: {
    dataDir: process.env.SHIYIN_DATA_DIR || join(process.cwd(), '.data'),
    accessSecret: process.env.NUXT_ACCESS_SECRET || '',
    public: {
      accessPrice: process.env.NUXT_PUBLIC_ACCESS_PRICE || '9.90',
      salesContact:
        process.env.NUXT_PUBLIC_SALES_CONTACT ||
        '付款后，请通过你获取本站的渠道将支付截图发给站长。'
    }
  },
  colorMode: {
    preference: 'dark',
    fallback: 'dark'
  },
  fonts: {
    providers: {
      google: false,
      googleicons: false,
      fontshare: false
    }
  },
  app: {
    head: {
      htmlAttrs: { lang: 'zh-CN' },
      title: '拾音 · MusicFree 音乐下载器',
      meta: [
        {
          name: 'description',
          content: '通过 MusicFree 插件搜索、试听并下载音乐。'
        }
      ]
    }
  }
})
