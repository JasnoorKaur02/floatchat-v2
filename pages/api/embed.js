export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  try {
    const BACKEND = process.env.BACKEND_URL || 'http://localhost:8000'
    const https = require('https')
    const http = require('http')
    const url = new URL('/embed-profiles', BACKEND)
    const lib = url.protocol === 'https:' ? https : http
    const body = JSON.stringify(req.body)

    const data = await new Promise((resolve, reject) => {
      const options = {
        hostname: url.hostname,
        port: url.port || (url.protocol === 'https:' ? 443 : 80),
        path: url.pathname,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body)
        }
      }
      const r = lib.request(options, (response) => {
        let d = ''
        response.on('data', chunk => d += chunk)
        response.on('end', () => {
          try { resolve(JSON.parse(d)) }
          catch { reject(new Error('Invalid response')) }
        })
      })
      r.on('error', reject)
      r.write(body)
      r.end()
    })

    res.status(200).json(data)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}

export const config = { api: { bodyParser: true } }
