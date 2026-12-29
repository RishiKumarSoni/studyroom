import {freeLesson} from './tutor.mjs'
import { createServer } from 'node:http'

import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createSessions, requireValue } from './public/sessions.js'
export { createSessions }
import { syncRoom, uploadPDF, listPDFs } from './github.mjs'

async function readJSON(req, limit) {
  requireValue(req.headers['content-type']?.split(';')[0].trim() === 'application/json', 'Send JSON.', 415)
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    requireValue(size <= limit, 'Request too large.', 413)
    chunks.push(chunk)
  }
  try {
    const data = JSON.parse(Buffer.concat(chunks).toString())
    if (data && typeof data === 'object' && !Array.isArray(data)) return data
  } catch {}
  requireValue(false, 'Invalid JSON.')
}
const base = fileURLToPath(new URL('.', import.meta.url))
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.pdf': 'application/pdf' }

async function serveStatic(path, res) {
  const pdf = path.startsWith('/pdfs/')
  const root = resolve(base, pdf ? '.study-data/pdfs' : 'public')
  const file = resolve(root, path === '/' ? 'index.html' : path.slice(pdf ? 6 : 1))
  const type = types[extname(file)]
  requireValue(file.startsWith(root + sep) && type && (!pdf || extname(file) === '.pdf'), 'Missing file.', 404)
  if (pdf) res.setHeader('Content-Security-Policy', "sandbox; default-src 'none'")
  const data = await readFile(file).catch(() => requireValue(false, 'Missing file.', 404))
  res.setHeader('Content-Type', type)
  res.end(data)
}

export function buildServer() {
  const sessions = createSessions(syncRoom)
  const timer = setInterval(() => sessions.sweep(Date.now()), 1000).unref()
  const allowed = (process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim())
  const server = createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Content-Type', 'application/json')
    try {
      const origin = req.headers.origin
      if (origin) {
        requireValue(allowed.includes(origin) || ['http://', 'https://'].some(protocol =>
          origin === protocol + req.headers.host) || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin),
          'Origin not allowed.', 403)
        res.setHeader('Access-Control-Allow-Origin', origin)
        res.setHeader('Vary', 'Origin')
        res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS')
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
      }
      if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return }
      const path = new URL(req.url, 'http://localhost').pathname
      if (req.method === 'GET' || req.method === 'HEAD') return await serveStatic(path, res)
      requireValue(req.method === 'POST', 'Method not allowed.', 405)
      const body = await readJSON(req, path === '/api/pdf' ? 15 * 1024 ** 2 : 1024 ** 2)
      let result
      if (path === '/api/room') result = sessions.handle(body)
      else if (path === '/api/tutor') result = await freeLesson(body)
      else if (path === '/api/pdf') result = await uploadPDF(body)
      else if (path === '/api/pdfs') result = await listPDFs()
      else requireValue(false, 'Unknown endpoint.', 404)
      res.end(JSON.stringify(result))
    } catch (error) {
      res.statusCode = error.status || 500
      res.end(JSON.stringify({ error: error.status ? error.message : 'Unexpected server error.' }))
    }
  })
  server.on('close', () => clearInterval(timer))
  return server
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 3000)
  buildServer().listen(port, () => console.log('Study room at http://localhost:' + port))
}
