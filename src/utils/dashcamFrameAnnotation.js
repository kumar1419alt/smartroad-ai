/**
 * Render a DISPLAY/EVIDENCE copy of an extracted camera frame with its own
 * capture-time geotag. The original JPEG is kept unchanged for YOLO and audit.
 * GPS here is the camera device's approximate position, not the pothole's.
 */

export function geotagLabelLines(geotag) {
  const lat = geotag?.latitude
  const lon = geotag?.longitude
  const measured = Number.isFinite(lat) && Number.isFinite(lon) &&
    geotag?.gps_status !== 'unavailable'
  if (!measured) return ['LOCATION UNAVAILABLE']
  const lines = [
    geotag?.location_source === 'simulated_gps' ? 'SIMULATED GPS - DEMO' : 'CAMERA GPS - APPROXIMATE',
    `LAT: ${lat.toFixed(6)}`,
    `LON: ${lon.toFixed(6)}`,
  ]
  if (Number.isFinite(geotag?.gps_accuracy)) {
    lines.push(`ACCURACY: +/- ${Math.round(geotag.gps_accuracy)} m`)
  } else {
    lines.push('ACCURACY: UNKNOWN')
  }
  if (geotag?.gps_status === 'low_accuracy') lines.push('LOW GPS ACCURACY')
  const rawTime = geotag?.frame_timestamp || geotag?.captured_at
  if (rawTime && !Number.isNaN(Date.parse(rawTime))) {
    lines.push(`CAPTURE: ${new Date(rawTime).toISOString().slice(11, 19)} UTC`)
  }
  return lines
}

function loadImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Unable to decode captured frame'))
    img.src = dataUrl
  })
}

/**
 * Produces a second JPEG with its geotag burned into the top-right corner.
 * Never mutate or replace the unannotated input data URL.
 * If image rendering is not available, return null so the caller can render
 * the ordinary HTML overlay instead.
 */
export async function annotateDashcamFrame(originalDataUrl, geotag, jpegQuality = 0.82) {
  if (!originalDataUrl || typeof document === 'undefined' || typeof Image === 'undefined') return null
  try {
    const image = await loadImage(originalDataUrl)
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth || image.width
    canvas.height = image.naturalHeight || image.height
    const ctx = canvas.getContext('2d')
    if (!ctx || !canvas.width || !canvas.height) return null

    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)

    const lines = geotagLabelLines(geotag)
    const scale = Math.max(0.85, Math.min(canvas.width / 640, 2))
    const fontSize = Math.round(12 * scale)
    const lineHeight = Math.round(fontSize * 1.4)
    const margin = Math.round(10 * scale)
    const padding = Math.round(9 * scale)
    ctx.font = `600 ${fontSize}px system-ui, Arial, sans-serif`

    const textWidth = Math.max(...lines.map(line => ctx.measureText(line).width))
    const width = Math.min(canvas.width - margin * 2, Math.ceil(textWidth + 2 * padding))
    const height = Math.ceil(lines.length * lineHeight + padding * 2)
    const x = canvas.width - margin - width
    const y = margin

    ctx.fillStyle = 'rgba(3, 10, 27, 0.84)'
    ctx.fillRect(x, y, width, height)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)'
    ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1)

    ctx.textBaseline = 'top'
    lines.forEach((line, index) => {
      ctx.fillStyle = index === 0 ? (
        geotag?.gps_status === 'low_accuracy' || geotag?.gps_status === 'unavailable'
          ? '#fcd34d' : '#86efac'
      ) : '#ffffff'
      ctx.fillText(line, x + padding, y + padding + index * lineHeight, width - 2 * padding)
    })
    return canvas.toDataURL('image/jpeg', jpegQuality)
  } catch {
    return null
  }
}
