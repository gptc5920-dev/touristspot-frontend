import assert from 'node:assert/strict'
import test from 'node:test'
import { requestItinerary } from './itineraryRequest.js'

const preferences = { starting_location: 'Town center', interests: ['nature'], preferred_destinations: [2, 1], travelers: 2 }
const pin = { latitude: 8.3, longitude: 123.5 }
const rejectedFields = { errors: { request: ['Unexpected fields are not allowed.'] } }

test('blank pins are omitted so typed starting locations work with older backends', async () => {
  const result = await requestItinerary(async (_path, options) => {
    assert.deepEqual(JSON.parse(options.body), preferences)
    return Response.json({ itinerary: { stops: [] } })
  }, '/itineraries/generate/', preferences, { latitude: '', longitude: '' })
  assert.equal(result.response.status, 200)
})

test('supported pins reach the current API without a retry', async () => {
  let requests = 0
  await requestItinerary(async (_path, options) => {
    requests += 1
    assert.deepEqual(JSON.parse(options.body), { ...preferences, ...pin })
    return Response.json({ itinerary: { stops: [] } })
  }, '/itineraries/generate/', preferences, pin)
  assert.equal(requests, 1)
})

test('a legacy coordinate rejection retries once and preserves all trip preferences', async () => {
  const sent = []
  const result = await requestItinerary(async (_path, options) => {
    sent.push(JSON.parse(options.body))
    return sent.length === 1 ? Response.json(rejectedFields, { status: 400 }) : Response.json({ itinerary: { stops: [] } })
  }, '/itineraries/generate/', preferences, pin)
  assert.equal(result.response.status, 200)
  assert.deepEqual(sent, [{ ...preferences, ...pin }, preferences])
  assert.deepEqual(pin, { latitude: 8.3, longitude: 123.5 })
})

test('saving to a legacy API preserves the itinerary while retrying its preferences', async () => {
  const sent = []
  const itinerary = { map: [{ id: 2 }, { id: 1 }], stops: [{ id: 2 }] }
  const result = await requestItinerary(async (path, options) => {
    assert.equal(path, '/itineraries/')
    sent.push(JSON.parse(options.body))
    return sent.length === 1 ? Response.json(rejectedFields, { status: 400 }) : Response.json({ id: 7 }, { status: 201 })
  }, '/itineraries/', preferences, pin, itinerary)
  assert.equal(result.response.status, 201)
  assert.deepEqual(sent[1], { preferences, itinerary })
})

test('validation and authentication failures are returned without retrying', async () => {
  for (const status of [400, 401, 403, 422, 500]) {
    let requests = 0
    const result = await requestItinerary(async () => {
      requests += 1
      return Response.json({ errors: { latitude: ['Invalid latitude.'] } }, { status })
    }, '/itineraries/generate/', preferences, pin)
    assert.equal(requests, 1)
    assert.equal(result.response.status, status)
  }
})

test('unknown fields without a pin are not silently removed or retried', async () => {
  let requests = 0
  const result = await requestItinerary(async () => {
    requests += 1
    return Response.json(rejectedFields, { status: 400 })
  }, '/itineraries/generate/', { ...preferences, unknown: true })
  assert.equal(requests, 1)
  assert.equal(result.response.status, 400)
})

test('network failures are not retried', async () => {
  let requests = 0
  await assert.rejects(requestItinerary(async () => {
    requests += 1
    throw new TypeError('Offline')
  }, '/itineraries/', preferences, pin, { map: [{ id: 1 }] }), /Offline/)
  assert.equal(requests, 1)
})
