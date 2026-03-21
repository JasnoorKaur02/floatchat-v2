export default async function handler(req, res) {
  const { id } = req.query
  if (!id) return res.status(400).json({ error: 'Missing float id' })

  try {
    const BACKEND = process.env.BACKEND_URL || 'http://localhost:8000'
    const response = await fetch(`${BACKEND}/float/${encodeURIComponent(id)}/profile`)
    if (!response.ok) throw new Error(`Backend returned ${response.status}`)
    const data = await response.json()
    // Normalize: backend returns { floatId, profiles: [...] }
    // Frontend expects { floatId, depths: [{ depth, temp, salinity }] }
    const raw = data.profiles || data.depths || []
    const depths = raw.map(p => ({
      depth:    p.depth    ?? 0,
      temp:     p.temp     ?? 0,
      salinity: p.salinity ?? 0,
    }))
    res.status(200).json({ floatId: data.floatId || id, depths })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}
