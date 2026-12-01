import { test } from 'node:test'
import assert from 'node:assert/strict'
import { destinationMapUrl, straightLineDistance } from './recommendationDisplay.js'

test('formats straight-line distance without presenting it as travel time', () => {
  assert.equal(straightLineDistance(2278), '2,278 km')
  assert.equal(straightLineDistance(0), '0 km')
  assert.equal(straightLineDistance(null), 'Not available')
  assert.equal(straightLineDistance(-1), 'Not available')
})

test('maps use valid coordinates and fall back to destination information', () => {
  assert.match(destinationMapUrl({ coordinates: [8.3, 123.5] }), /query=8.3%2C123.5/)
  assert.match(destinationMapUrl({ name: 'Gantao Hills', area: 'Tuburan', coordinates: [null, null] }), /query=Gantao%20Hills%2C%20Tuburan/)
  assert.match(destinationMapUrl({ name: 'Gantao Hills' }), /query=Gantao%20Hills/)
})
