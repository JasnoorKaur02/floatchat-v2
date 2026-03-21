export default async function handler(req, res) {
  try {
    const BACKEND = process.env.BACKEND_URL || 'http://localhost:8000'
    const response = await fetch(`${BACKEND}/floats`)
    if (!response.ok) throw new Error(`Backend returned ${response.status}`)
    const data = await response.json()
    // Normalize: backend returns { floats: [...], total: N }
    const floats = Array.isArray(data) ? data : (data.floats || [])
    res.status(200).json(floats)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}
