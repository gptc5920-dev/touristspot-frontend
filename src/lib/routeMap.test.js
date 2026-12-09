import assert from 'node:assert/strict'
import test from 'node:test'
import { coordinatePair, routeDistance, routeDuration, tripDirectionsUrl } from './routeMap.js'

test('road time and distance labels use routing units', () => {
  assert.equal(routeDuration(43500), '12 hr 5 min')
  assert.equal(routeDuration(480), '8 min')
  assert.equal(routeDuration(3600), '1 hr')
  assert.equal(routeDistance(520000), '520 km')
  assert.equal(routeDistance(3210), '3.2 km')
  assert.equal(routeDistance(null), 'Distance unavailable')
})

test('Google directions preserve start pin, stop order, and return journey', () => {
  const input = { startingLocation: 'Town center', latitude: 8.3, longitude: 123.5,
    stops: [{ coordinates: [8.31, 123.53] }, { coordinates: [8.32, 123.54] }], transportation: 'private' }
  const query = new URL(tripDirectionsUrl(input)).searchParams
  assert.equal(query.get('origin'), '8.3,123.5')
  assert.equal(query.get('destination'), '8.32,123.54')
  assert.equal(query.get('waypoints'), '8.31,123.53')
  const round = new URL(tripDirectionsUrl({ ...input, roundTrip: true, transportation: 'walking' })).searchParams
  assert.equal(round.get('destination'), '8.3,123.5')
  assert.equal(round.get('waypoints'), '8.31,123.53|8.32,123.54')
  assert.equal(round.get('travelmode'), 'walking')
})

test('typed origins are encoded and missing origins have no directions link', () => {
  const data = { startingLocation: 'Poblacion, Osmeña', stops: [{ name: 'River park' }], transportation: 'public' }
  const query = new URL(tripDirectionsUrl(data)).searchParams
  assert.equal(query.get('origin'), data.startingLocation)
  assert.equal(query.get('travelmode'), 'transit')
  assert.equal(tripDirectionsUrl({ ...data, startingLocation: '' }), '')
  assert.equal(coordinatePair([null, null]), false)
  assert.equal(coordinatePair([0, 0]), true)
})
