export default async function handler(req, res) {
  const { id } = req.query
  if (!id) return res.status(400).json({ error: 'Missing float id' })

  try {
    const BACKEND = process.env.BACKEND_URL || 'http://localhost:8000'
    const response = await fetch(`${BACKEND}/float/${encodeURIComponent(id)}/timeseries`)
    if (!response.ok) throw new Error(`Backend returned ${response.status}`)
    const data = await response.json()
    res.status(200).json(data)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}
