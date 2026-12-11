import test from 'node:test'
import assert from 'node:assert/strict'
import { snapshotGpsForFrame, hasUsableGeotag } from './dashcamGeotag.js'
import { geotagLabelLines, annotateDashcamFrame } from './dashcamFrameAnnotation.js'

const T = Date.parse('2026-12-11T10:00:00.000Z')
const fix = { latitude: 18.52043, longitude: 73.85674, accuracy: 8, timestamp: T - 500 }

test('keeps exact coordinates from a recent frame-time GPS fix', () => {
  const tag = snapshotGpsForFrame(fix, T)
  assert.equal(tag.latitude, fix.latitude)
  assert.equal(tag.longitude, fix.longitude)
  assert.equal(tag.gps_accuracy, 8)
  assert.equal(tag.gps_timestamp, new Date(T - 500).toISOString())
  assert.equal(tag.frame_timestamp, new Date(T).toISOString())
  assert.equal(tag.gps_status, 'approximate')
  assert.equal(hasUsableGeotag(tag), true)
})

test('never uses an old GPS fix for a new frame', () => {
  const tag = snapshotGpsForFrame({ ...fix, timestamp: T - 16000 }, T)
  assert.equal(tag.gps_status, 'unavailable')
  assert.equal(tag.latitude, null)
  assert.equal(hasUsableGeotag(tag), false)
})

test('rejects GPS fixes made after frame capture', () => {
  const tag = snapshotGpsForFrame({ ...fix, timestamp: T + 3000 }, T)
  assert.equal(tag.latitude, null)
  assert.equal(tag.gps_status, 'unavailable')
})

test('zero coordinates are valid, no falsey fallback to another city', () => {
  const tag = snapshotGpsForFrame({ latitude: 0, longitude: 0, accuracy: 10, timestamp: T }, T)
  assert.equal(tag.latitude, 0)
  assert.equal(tag.longitude, 0)
  assert.equal(hasUsableGeotag(tag), true)
})

test('poor GPS quality is visible but not eligible for automatic reporting', () => {
  const tag = snapshotGpsForFrame({ ...fix, accuracy: 125 }, T)
  assert.equal(tag.gps_status, 'low_accuracy')
  assert.equal(hasUsableGeotag(tag), false)
})

test('simulated GPS is never eligible for real reporting', () => {
  const tag = snapshotGpsForFrame(fix, T, 'simulated_gps')
  assert.equal(hasUsableGeotag(tag), false)
})

test('GPS coordinates outside Earth bounds are rejected', () => {
  const tag = snapshotGpsForFrame({ ...fix, latitude: 200 }, T)
  assert.equal(tag.gps_status, 'unavailable')
})

test('GPS without accuracy is not a valid fix', () => {
  const tag = snapshotGpsForFrame({ latitude: 18, longitude: 73, timestamp: T }, T)
  assert.equal(tag.gps_status, 'unavailable')
})

test('extracted-frame labels include low-accuracy GPS coordinates', () => {
  const tag = snapshotGpsForFrame({ ...fix, accuracy: 115 }, T)
  const lines = geotagLabelLines(tag)
  assert.ok(lines.includes('LAT: 18.520430'))
  assert.ok(lines.includes('LON: 73.856740'))
  assert.ok(lines.includes('ACCURACY: +/- 115 m'))
  assert.ok(lines.includes('LOW GPS ACCURACY'))
})

test('extracted-frame labels explicitly show when location is unavailable', () => {
  const tag = snapshotGpsForFrame(null, T)
  assert.deepEqual(geotagLabelLines(tag), ['LOCATION UNAVAILABLE'])
})

test('annotated frame burns GPS text into a separate JPEG without altering original', async () => {
  const originalImageClass = globalThis.Image
  const originalDocument = globalThis.document
  const renderedText = []
  let drawImageCount = 0
  const ctx = {
    drawImage: () => { drawImageCount++ },
    measureText: (value) => ({ width: value.length * 7 }),
    fillRect: () => {},
    strokeRect: () => {},
    fillText: (value) => renderedText.push(value),
  }
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => ctx,
    toDataURL: () => 'data:image/jpeg;base64,ANNOTATED',
  }
  class FakeImage {
    naturalWidth = 640
    naturalHeight = 360
    set src(value) {
      this.loadedSrc = value
      this.onload()
    }
  }
  globalThis.Image = FakeImage
  globalThis.document = { createElement: () => canvas }
  try {
    const raw = 'data:image/jpeg;base64,RAW'
    const tag = snapshotGpsForFrame({ ...fix, accuracy: 115 }, T)
    const result = await annotateDashcamFrame(raw, tag)
    assert.equal(result, 'data:image/jpeg;base64,ANNOTATED')
    assert.equal(raw, 'data:image/jpeg;base64,RAW')
    assert.equal(drawImageCount, 1)
    assert.ok(renderedText.includes('LAT: 18.520430'))
    assert.ok(renderedText.includes('LON: 73.856740'))
    assert.ok(renderedText.includes('ACCURACY: +/- 115 m'))
    assert.ok(renderedText.includes('LOW GPS ACCURACY'))
  } finally {
    if (originalImageClass === undefined) delete globalThis.Image
    else globalThis.Image = originalImageClass
    if (originalDocument === undefined) delete globalThis.document
    else globalThis.document = originalDocument
  }
})
