export function destinationMapUrl(destination) {
  const coordinates = destination.coordinates
  const valid = Array.isArray(coordinates) && coordinates.length === 2 && coordinates.every((value) => value !== null && value !== '' && Number.isFinite(Number(value))) && Math.abs(Number(coordinates[0])) <= 90 && Math.abs(Number(coordinates[1])) <= 180
  const query = valid ? coordinates.join(',') : [destination.name, destination.address || destination.area].filter(Boolean).join(', ')
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
}

export function straightLineDistance(distance) {
  if (distance == null || distance === '' || !Number.isFinite(Number(distance)) || Number(distance) < 0) return 'Not available'
  return `${new Intl.NumberFormat('en-PH', { maximumFractionDigits: 1 }).format(Number(distance))} km`
}
