import { readApiJson } from '../api.js'
import { coordinatePair } from './routeMap.js'

function preferencesWithPin(preferences, coordinates) {
  const { latitude: savedLatitude, longitude: savedLongitude, ...fields } = preferences
  const latitude = coordinates.latitude ?? savedLatitude ?? ''
  const longitude = coordinates.longitude ?? savedLongitude ?? ''
  // Empty pins are not itinerary fields on older API versions.
  if (latitude !== '' || longitude !== '') return { ...fields, latitude, longitude }
  return fields
}

export async function requestItinerary(apiFetch, path, preferences, coordinates = {}, itinerary) {
  const fields = preferencesWithPin(preferences, coordinates)
  async function send(payload) {
    const response = await apiFetch(path, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(itinerary === undefined ? payload : { preferences: payload, itinerary }),
    })
    return { response, body: await readApiJson(response) }
  }
  const result = await send(fields)
  const unknownFields = result.body?.errors?.request
  if (result.response.status === 400 && Array.isArray(unknownFields)
    && unknownFields.includes('Unexpected fields are not allowed.')
    && coordinatePair([fields.latitude, fields.longitude])) {
    // This validation failure happens before generation or saving. Retry once
    // with the previous API's schema; the client retains the pin for the map.
    const { latitude: _latitude, longitude: _longitude, ...legacyFields } = fields
    return send(legacyFields)
  }
  return result
}
