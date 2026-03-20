import Groq from 'groq-sdk'

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

// Helper to call local or remote backend
function queryBackend(question) {
  const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:8000'
  const url = new URL('/query', BACKEND_URL)

  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ question, n_results: 5 })
    const isHttps = url.protocol === 'https:'
    const lib = isHttps ? require('https') : require('http')

    const options = {
      hostname: url.hostname,
      port: url.port || (isHttps ? 443 : 80),
      path: url.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body)
      }
    }
    const req = lib.request(options, (res) => {
      let data = ''
      res.on('data', chunk => data += chunk)
      res.on('end', () => {
        try { resolve(JSON.parse(data)) }
        catch { reject(new Error('Invalid JSON from backend')) }
      })
    })
    req.on('error', reject)
    req.write(body)
    req.end()
  })
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const { message, conversationHistory = [] } = req.body

  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')

  try {
    // Get real context from ChromaDB
    let chunks = []
    try {
      console.log('Querying ChromaDB with:', message)
      const chromaData = await queryBackend(message)
      console.log('ChromaDB chunks found:', chromaData.results?.length)
      chunks = chromaData.results || []
    } catch (e) {
      console.error('ChromaDB error:', e.message)
    }

    const context = chunks.length
      ? chunks.map(c =>
          `[${c.metadata?.floatId || c.source} | score: ${(c.score * 100).toFixed(0)}%]\n${c.text}`
        ).join('\n\n')
          .replace(/Â°/g, '°')
          .replace(/â\x80\x93/g, '–')
          .replace(/â\x80\x9c/g, '"')
          .replace(/â\x80\x9d/g, '"')
      : 'No specific ARGO data retrieved.'

    const systemPrompt = `You are FloatChat AI, an expert physical oceanographer
specialising in the Indian Ocean ARGO float network.
Answer using the retrieved context. Cite float WMO IDs, depths, temperatures, dates.
Be concise and scientific.
Real ARGO profile data fetched directly from the IFREMER GDAC may be available in the context below — these are marked with program "IFREMER GDAC" and reflect actual float observations.

RETRIEVED ARGO CONTEXT:
${context}`

    const stream = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      stream: true,
      max_tokens: 512,
      messages: [
        { role: 'system', content: systemPrompt },
        ...conversationHistory.slice(-6),
        { role: 'user', content: message }
      ]
    })

    // Format and send chunks to frontend
    const formattedChunks = chunks.map(c => ({
      id:   c.metadata?.floatId || c.metadata?.topic || c.source,
      score: Math.round(c.score * 100),
      text: c.text,
    }))
    res.write(`data: ${JSON.stringify({ chunks: formattedChunks })}\n\n`)

    // Stream text
    for await (const chunk of stream) {
      const text = chunk.choices[0]?.delta?.content || ''
      if (text) res.write(`data: ${JSON.stringify({ text })}\n\n`)
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`)
    res.end()

  } catch (err) {
    console.error('Chat API error:', err)
    res.write(`data: ${JSON.stringify({ text: 'Error: ' + err.message, done: true })}\n\n`)
    res.end()
  }
}

export const config = { api: { bodyParser: true } }
