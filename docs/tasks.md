# Tasks

## Done (this session)

- Fixed `firestore.rules` public read/write hole (`if true` → `if false`).
- Bootstrapped `docs/` per `AGENTS.md` (this file and its siblings).
- Added `applicationType` to `projects` (create + list + validation).
- Added `logEvents` batch endpoint (`trialService.js` + `index.js`) writing
  to `clients/{clientDocId}/events`.
- Added 6 tests; full suite 33/33 passing.
- Fixed flag rendering on Windows by replacing emoji flags with `flagcdn.com` images in the admin panel.
- Implemented hybrid Session Close tracking (Solution A server-side error check in `sessionGrouping.js` + Solution C next-boot recovery & heartbeat in `AnalyticsLifecycleTracker.cs`).
- Implemented unified `RS256` asymmetric Online + Offline licensing across `functions/trialService.js`, `functions/index.js`, `admin-panel/src/pages/ClientRegistry.jsx`, and Unity `Assets/Modules/License Verifier - Online/Script/LicenseVerifier.cs` & `LicenseSample.cs`.
- Made `admin-panel` fully mobile-responsive across the layout shell, slide-over sidebar drawer, header, notification panel, toast stack, modals, and all pages (`Login`, `Dashboard`, `GlobalSearch`, `ClientRegistry`, `HardwareInsights`, `AnalyticsDashboard`, `ClientAnalytics`, `Insights`, `LiveEvents`, `IntegrationHub`, `ProjectSettings`).
- Replaced external `grainy-gradients.vercel.app/noise.svg` overlay with inline `.obsidian-noise-bg` SVG data URI in `admin-panel/src/index.css`, `Layout.jsx`, and `Login.jsx`.
- Added `COLLECTION_GROUP` single-field `fieldOverrides` for `events.receivedAt` in `firestore.indexes.json` to resolve `/recent-events` `FAILED_PRECONDITION` 500 errors.

## Next up

- Deploy `firestore.rules`, `functions`, and `admin-panel` changes to Firebase — **ask the
  user first**, this touches a live production project shared with the
  existing license-verification flow.
- Add `AnalyticsDashboard.jsx` admin panel page.
- Extend `postman/` collection with `logEvents` sample requests.
- Add Firestore index if `events` subcollection queries need one beyond the
  default (subcollection queries scoped to a single client doc don't need a
  composite index; a future cross-client analytics query might).

## Backlog

See roadmap.md "Not started / blocked".
