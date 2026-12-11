/**
 * Keep the GPS fix that belongs to a CAPTURE, not the fix at the time a slow
 * inference request finishes. A device position is NOT an exact pothole position.
 */
export const MAX_GPS_FIX_AGE_MS = 15000
export const MAX_AUTO_REPORT_ACCURACY_M = 50

export function snapshotGpsForFrame(gps, capturedAt = Date.now(), source = 'device_gps') {
  const frameTime = Number(capturedAt)
  const captureTime = Number.isFinite(frameTime) ? frameTime : Date.now()
  const timestamp = Number(gps?.timestamp)
  const lat = Number(gps?.latitude)
  const lng = Number(gps?.longitude)
  const accuracy = Number(gps?.accuracy)
  const valid = gps != null &&
    Number.isFinite(lat) && lat >= -90 && lat <= 90 &&
    Number.isFinite(lng) && lng >= -180 && lng <= 180 &&
    Number.isFinite(accuracy) && accuracy >= 0 &&
    Number.isFinite(timestamp) &&
    timestamp <= captureTime + 2000 &&
    captureTime - timestamp <= MAX_GPS_FIX_AGE_MS

  if (!valid) {
    return {
      latitude: null,
      longitude: null,
      gps_accuracy: null,
      gps_timestamp: null,
      gps_status: 'unavailable',
      location_source: null,
      frame_timestamp: new Date(captureTime).toISOString(),
      location_quality: 'unavailable',
    }
  }
  return {
    latitude: lat,
    longitude: lng,
    gps_accuracy: accuracy,
    gps_timestamp: new Date(timestamp).toISOString(),
    gps_status: accuracy <= MAX_AUTO_REPORT_ACCURACY_M ? 'approximate' : 'low_accuracy',
    location_source: source,
    frame_timestamp: new Date(captureTime).toISOString(),
    location_quality: accuracy <= MAX_AUTO_REPORT_ACCURACY_M ? 'approximate' : 'low_accuracy',
  }
}

export function hasUsableGeotag(event) {
  return event != null &&
    Number.isFinite(event.latitude) &&
    Number.isFinite(event.longitude) &&
    Number.isFinite(event.gps_accuracy) &&
    event.gps_accuracy <= MAX_AUTO_REPORT_ACCURACY_M &&
    event.gps_status !== 'unavailable' &&
    event.location_source !== 'simulated_gps'
}
