export default async function handler(req, res) {
  const { wmoId } = req.query
  if (!wmoId) return res.status(400).json({ error: 'Missing WMO ID' })

  try {
    const BACKEND = process.env.BACKEND_URL || 'http://localhost:8000'
    const https = require('https')
    const http = require('http')

    const url = new URL(`/fetch-gdac/${wmoId}`, BACKEND)
    const lib = url.protocol === 'https:' ? https : http

    const data = await new Promise((resolve, reject) => {
      lib.get(url.toString(), (response) => {
        let body = ''
        response.on('data', chunk => body += chunk)
        response.on('end', () => {
          try { resolve(JSON.parse(body)) }
          catch { reject(new Error('Invalid response')) }
        })
      }).on('error', reject)
    })

    res.status(200).json(data)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}
