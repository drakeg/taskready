import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Social cards need absolute URLs. Vercel supplies the production domain at build time.
const host = process.env.SITE_HOST || process.env.VERCEL_PROJECT_PRODUCTION_URL
const site = host ? `https://${host}` : ''

export default defineConfig({
  define: {
    __PAID__: JSON.stringify(!!process.env.STRIPE_SECRET_KEY),
    __HOSTED__: JSON.stringify(!!process.env.VERCEL),
    __MODEL__: JSON.stringify(!!process.env.AI_BASE_URL),
  },
  plugins: [react(), { name: 'site-url', transformIndexHtml: (html) => html.replaceAll('__SITE__', site) }],
})
