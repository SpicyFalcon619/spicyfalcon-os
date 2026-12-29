import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The original Windows 7 games run in a frame that shares memory between threads, which a browser only allows when the
// page asks for it. Vercel reads the same headers from vercel.json; here they are for `npm run dev` and the tests.
const headers = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url))).headers
const alone = {
  name: 'headers-of-vercel',
  configureServer: (server) => { server.middlewares.use(give) },
  configurePreviewServer: (server) => { server.middlewares.use(give) },
}
function give(req, res, next) {
  for (const { source, headers: list } of headers) if (new RegExp(`^${source}$`).test(req.url.split('?')[0])) for (const { key, value } of list) res.setHeader(key, value)
  next()
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), alone],
  base: '/',
})
