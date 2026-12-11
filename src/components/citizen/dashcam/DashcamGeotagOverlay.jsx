import React from 'react'

/** Visual annotation only. The authoritative location is event metadata. */
export default function DashcamGeotagOverlay({ geotag, compact = false }) {
  const lat = geotag?.latitude
  const lng = geotag?.longitude
  const available = Number.isFinite(lat) && Number.isFinite(lng) &&
    geotag?.gps_status !== 'unavailable'
  const time = geotag?.frame_timestamp || geotag?.captured_at
  const timestamp = time && !Number.isNaN(Date.parse(time))
    ? new Date(time).toLocaleTimeString()
    : null

  return (
    <div
      className={`absolute top-2 right-2 z-30 pointer-events-none rounded-lg border border-white/20 bg-slate-950/85 backdrop-blur-sm text-white shadow-lg ${compact ? 'px-1.5 py-1 max-w-[95%]' : 'px-2.5 py-2 max-w-[75%]'}`}
      aria-label={available ? 'Frame geotag, approximate device GPS position' : 'Frame location unavailable'}
    >
      {available ? (
        <>
          <p className={`font-semibold text-emerald-300 ${compact ? 'text-[8px]' : 'text-[10px]'}`}>{geotag?.location_source === 'simulated_gps' ? 'SIMULATED GPS · DEMO' : 'DEVICE GPS · APPROX.'}</p>
          <p className={`font-mono leading-snug ${compact ? 'text-[8px]' : 'text-[11px]'}`}>
            {lat.toFixed(compact ? 4 : 6)}, {lng.toFixed(compact ? 4 : 6)}
          </p>
          {!compact && (
            <>
              <p className="text-[10px] text-slate-200">
                {Number.isFinite(geotag.gps_accuracy) ? `GPS ±${Math.round(geotag.gps_accuracy)} m` : 'GPS accuracy unknown'}
                {geotag.gps_status === 'low_accuracy' ? ' · Low accuracy' : ''}
              </p>
              {timestamp && <p className="text-[10px] text-slate-300">{timestamp}</p>}
              <p className="text-[9px] text-slate-300">Camera position, not exact pothole</p>
            </>
          )}
        </>
      ) : (
        <p className={`font-semibold text-amber-300 ${compact ? 'text-[8px]' : 'text-[10px]'}`}>
          Location unavailable
        </p>
      )}
    </div>
  )
}
