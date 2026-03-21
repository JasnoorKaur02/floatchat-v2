const BACKEND = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000'

export async function getFloats() {
  const res = await fetch(`${BACKEND}/floats`)
  return res.json()
}

export async function getFloatProfile(wmoId) {
  const res = await fetch(`${BACKEND}/float/${encodeURIComponent(wmoId)}/profile`)
  return res.json()
}

export async function getTimeSeries(wmoId) {
  const res = await fetch(`${BACKEND}/float/${encodeURIComponent(wmoId)}/timeseries`)
  return res.json()
}

export async function getAllProfiles() {
  const res = await fetch(`${BACKEND}/profiles/all`)
  return res.json()
}
