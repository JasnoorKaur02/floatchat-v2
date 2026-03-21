export default async function handler(req, res) {
  const { id } = req.query
  if (!id) return res.status(400).json({ error: 'Missing float id' })

  try {
    const BACKEND = process.env.BACKEND_URL || 'http://localhost:8000'
    const response = await fetch(`${BACKEND}/float/${encodeURIComponent(id)}/timeseries`)
    if (!response.ok) throw new Error(`Backend returned ${response.status}`)
    const data = await response.json()
    // Normalize: backend returns { floatId, timeseries: [{ date, lat, lon, temp, salinity }] }
    // Frontend expects { floatId, series: [{ date, lat, lon, temp_surface, salinity_surface }] }
    const raw = data.timeseries || data.series || []
    const series = raw.map(s => ({
      date:             s.date             ?? '',
      lat:              s.lat              ?? 0,
      lon:              s.lon              ?? 0,
      temp_surface:     s.temp_surface     ?? s.temp     ?? 0,
      salinity_surface: s.salinity_surface ?? s.salinity ?? 0,
    }))
    res.status(200).json({ floatId: data.floatId || id, series })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}
