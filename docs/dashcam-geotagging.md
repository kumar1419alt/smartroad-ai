# Dashcam geotagged evidence

This feature adds **capture-time device GPS metadata** to SmartRoad AI dashcam detections.

## User experience

- The existing live video continues to show a current GPS status badge.
- Extracted-frame preview, detection history thumbnails, and detection details show a small GPS label on the **top-right**.
- With a usable GPS fix the label shows latitude/longitude, horizontal accuracy, and capture time. Without a usable fix it shows **Location unavailable**.
- Device coordinates are explicitly labelled *approximate camera position*, **not exact pothole coordinates**.
- Real detection events record `latitude`, `longitude`, `gps_accuracy`, `gps_timestamp`, `frame_timestamp`, `gps_status`, and `location_source`.

## How frame association works

A timestamp is captured when the frame is extracted. The most recent device GPS fix available at that time is matched to that frame, rather than selecting a later position after YOLO inference completes.

The GPS fix must be no more than 15 seconds old; otherwise the frame is labelled `unavailable`. Fixes with more than 50 m of reported horizontal uncertainty remain visible as low accuracy but do **not** qualify for automatic filing.

This is **device GPS**, not a calibrated estimate of a pothole's precise ground position. Do not interpret the number of decimal places as real measurement precision.

## Server storage

On a successful **real backend complaint** submission, the saved complaint's existing `srpsBreakdown` JSON includes a `detectionGeotag` record with GPS source, coordinate accuracy, frame and GPS timestamps, and the original session/event identifiers. This avoids a database schema migration in the current repository.

The unannotated captured JPEG is kept unchanged for YOLO inference and original evidence. A separate annotated JPEG is now generated for each extracted frame's preview and detection-history display, with GPS or an explicit 'Location unavailable' label printed into its pixels. The annotations stay paired with frame-capture timestamps; the raw JPEG remains the original evidence. Complaint submissions persist geotag fields in existing structured metadata, not as invented GPS data.

**Important:** The existing repository has no authenticated, database-backed video detection session API. Unsubmitted detection events remain in the current in-memory session, and are not claimed to be server-persistent. A future authenticated events API is required for server-side saving of *every* unsubmitted extraction and its image.

## Reporting safeguard

The video system no longer substitutes fixed Pune coordinates when registering a dashcam complaint. An automatic complaint requires the configured explicit opt-in and a recent, reasonably accurate **real** GPS fix. Simulated GPS data cannot be submitted as a genuine geotag.

The browser may not provide GPS at all on laptops. Chrome and mobile browsers need location permissions and a secure origin (HTTPS or localhost).

## Development checks

```bash
npm run test:geotag
npm run build
npm run lint
```

The first command executes the location snapshot tests. The last two should be run in the full project checkout with dependencies installed.
