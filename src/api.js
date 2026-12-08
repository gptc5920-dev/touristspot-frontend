const API_BASE_URL = (import.meta.env?.VITE_API_URL || '/api').replace(/\/$/, '')

export function apiEndpoint(path) {
  return `${API_BASE_URL}/${path.replace(/^\//, '')}`
}

export function destinationMapApiUrl({ latitude, longitude }) {
  const values = [latitude, longitude]
  if (values.some((value) => !['string', 'number'].includes(typeof value) || String(value).trim() === '' || !Number.isFinite(Number(value)))
    || Math.abs(Number(latitude)) > 90 || Math.abs(Number(longitude)) > 180) return ''
  const query = new URLSearchParams({ latitude: String(Number(latitude)), longitude: String(Number(longitude)) })
  return apiEndpoint(`/admin/destinations/map/?${query}`)
}

export function resolveMediaUrl(url) {
  if (!url || !url.startsWith('/media/')) return url || ''
  return `${new URL(API_BASE_URL, window.location.origin).origin}${url}`
}

export function resolveDestinationMedia(destination) {
  return {
    ...destination,
    image_url: resolveMediaUrl(destination.image_url),
    supporting_photos: (destination.supporting_photos || []).map((photo) => ({ ...photo, image_url: resolveMediaUrl(photo.image_url) })),
  }
}

export function resolveItineraryMedia(itinerary) {
  return {
    ...itinerary,
    stops: (itinerary.stops || []).map(resolveDestinationMedia),
    alternatives: (itinerary.alternatives || []).map(resolveDestinationMedia),
    map: (itinerary.map || []).map(resolveDestinationMedia),
  }
}

export async function readApiJson(response) {
  const payload = await response.text()
  if (!payload) return {}
  try {
    return JSON.parse(payload)
  } catch {
    const source = response.url || 'the server'
    if (response.status === 413) throw new Error('The server rejected the upload as too large. Choose a smaller image or increase the server upload limit.')
    if (response.status >= 500) throw new Error(`The API failed while processing this request (HTTP ${response.status}) at ${source}. Check the server logs for the cause.`)
    throw new Error(`The server returned a non-JSON response (HTTP ${response.status}) from ${source}. Please retry or check the server logs.`)
  }
}
