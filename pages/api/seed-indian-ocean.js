export default async function handler(req, res) {
  try {
    const BACKEND = process.env.BACKEND_URL || 'http://localhost:8000'
    const response = await fetch(`${BACKEND}/seed-indian-ocean`)
    if (!response.ok) throw new Error(`Backend returned ${response.status}`)
    const data = await response.json()
    res.status(200).json(data)
  } catch (err) {
    res.status(500).json({ error: err.message, message: 'Error starting seed — check if backend is running' })
  }
}
