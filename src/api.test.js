import assert from 'node:assert/strict'
import test from 'node:test'
import { apiEndpoint, destinationMapApiUrl } from './api.js'

test('full map calls the configured API with the current draft coordinates', () => {
  assert.equal(destinationMapApiUrl({ latitude: '8.300095', longitude: '123.505903' }), apiEndpoint('/admin/destinations/map/?latitude=8.300095&longitude=123.505903'))
  assert.equal(destinationMapApiUrl({ latitude: 0, longitude: 0 }), apiEndpoint('/admin/destinations/map/?latitude=0&longitude=0'))
  assert.equal(destinationMapApiUrl({ latitude: '-90', longitude: '180' }), apiEndpoint('/admin/destinations/map/?latitude=-90&longitude=180'))
})

test('full map is unavailable until both coordinates are valid', () => {
  for (const [latitude, longitude] of [['', 123], [' ', 123], [8, null], [undefined, 123], [true, 123], ['NaN', 123], [8, Infinity], [91, 123], [8, -181]]) {
    assert.equal(destinationMapApiUrl({ latitude, longitude }), '')
  }
})
