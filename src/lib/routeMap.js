export function routeDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return 'Time unavailable'
  const minutes = Math.max(1, Math.round(seconds / 60))
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} hr${minutes % 60 ? ` ${minutes % 60} min` : ''}`
}

export function routeDistance(meters) {
  if (!Number.isFinite(meters) || meters < 0) return 'Distance unavailable'
  return `${new Intl.NumberFormat('en-PH', { maximumFractionDigits: 1 }).format(meters / 1000)} km`
}

export function coordinatePair(coordinates) {
  return Array.isArray(coordinates) && coordinates.length === 2
    && coordinates.every((value) => value !== '' && value != null && typeof value !== 'boolean' && Number.isFinite(Number(value)))
    && Math.abs(Number(coordinates[0])) <= 90 && Math.abs(Number(coordinates[1])) <= 180
}

export function tripDirectionsUrl({ startingLocation, latitude, longitude, stops, transportation, roundTrip }) {
  const origin = coordinatePair([latitude, longitude]) ? `${latitude},${longitude}` : startingLocation?.trim()
  // Let Google resolve destination listings instead of reusing potentially
  // incorrect saved pins. Itinerary stops retain their full address.
  const places = stops.map((stop) => {
    const place = [stop.name || stop.title, stop.address]
      .filter((part) => typeof part === 'string' && part.trim())
      .map((part) => part.trim()).join(', ')
    return place || (coordinatePair(stop.coordinates) ? stop.coordinates.join(',') : '')
  }).filter(Boolean)
  if (!origin || !places.length) return ''
  const destination = roundTrip ? origin : places.pop()
  const params = new URLSearchParams({ api: '1', origin, destination,
    travelmode: transportation === 'walking' ? 'walking' : transportation === 'public' ? 'transit' : transportation === 'motorcycle' ? 'two-wheeler' : 'driving' })
  if (places.length) params.set('waypoints', places.join('|'))
  return `https://www.google.com/maps/dir/?${params}`
}
