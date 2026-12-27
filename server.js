// Runs TaskReady on one machine: the built page, the API and an embedded Postgres saved to DATA_DIR.
import http from 'node:http'
import { mkdirSync, readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { Readable } from 'node:stream'
import { PGlite } from '@electric-sql/pglite'
import { createHandler } from './lib/handler.js'
import { generatePack } from './lib/generate.js'
import { stripeClient } from './lib/stripe.js'

const { PORT = 8100, DATA_DIR = './data' } = process.env
process.env.AI_BASE_URL ||= 'http://localhost:11434/v1'
process.env.AI_MODEL ||= 'qwen3.5:4b'

mkdirSync(DATA_DIR, { recursive: true })
const db = new PGlite(join(DATA_DIR, 'pg'))
await db.exec(readFileSync(new URL('./db/schema.sql', import.meta.url), 'utf8'))
const handle = createHandler({
  sql: async (strings, ...values) => (await db.sql(strings, ...values)).rows,
  generate: generatePack,
  stripe: stripeClient(process.env.STRIPE_SECRET_KEY),
  background: true,
})

const dist = new URL('./dist', import.meta.url).pathname
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' }

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`)
    if (url.pathname === '/api/packs') {
      const chunks = []
      let size = 0
      for await (const c of req) {
        if ((size += c.length) > 1_000_000) return res.writeHead(413).end()
        chunks.push(c)
      }
      const reply = await handle(new Request(url, { method: req.method, headers: req.headers, body: size ? Buffer.concat(chunks) : undefined }))
      res.writeHead(reply.status, Object.fromEntries(reply.headers))
      return Readable.fromWeb(reply.body).pipe(res)
    }
    const page = url.pathname === '/' || url.pathname.startsWith('/pack/')
    const file = join(dist, page ? 'index.html' : normalize(decodeURIComponent(url.pathname)))
    if (!file.startsWith(dist)) return res.writeHead(404).end()
    const body = await readFile(file)
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Referrer-Policy': 'no-referrer' }).end(body)
  } catch (err) {
    if (err.code !== 'ENOENT' && err.code !== 'EISDIR') console.error(err)
    if (!res.headersSent) res.writeHead(err.code === 'ENOENT' ? 404 : 500)
    res.end()
  }
}).listen(PORT, () => console.log(`TaskReady is ready on http://localhost:${PORT} using ${process.env.AI_MODEL}`))

for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, async () => { server.close(); await db.close(); process.exit(0) })
