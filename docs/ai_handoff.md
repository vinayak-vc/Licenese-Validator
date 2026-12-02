# AI Handoff

## Current state (2026-12-02)

Analytics extension and mobile responsiveness pass complete: Unity client -> logEvents
Cloud Function -> Firestore `events` subcollection -> React
`AnalyticsDashboard` page. Admin panel Vite build verified after full mobile-responsive layout pass across all shells, panels, modals, and pages. Backend tests 33/33 (last run prior session). Undeployed. Firestore rules locked down but also undeployed.

## Modified files (this session, both repos)

### ReactApp/LicenceRegistration

- `firestore.rules` — locked down (`if true` -> `if false`).
- `docs/*` — new: project-overview, architecture, roadmap, tasks, decisions,
  ai_handoff.
- `functions/trialService.js` — `applicationType` on projects; `logEvents`
  batch endpoint (writes to `clients/{projectId}__{deviceId}/events`);
  `adminListClientEvents` read endpoint; new CODES:
  `INVALID_APPLICATION_TYPE`, `INVALID_EVENTS`, `CLIENT_NOT_FOUND`,
  `EVENTS_LOGGED`.
- `functions/index.js` — public `logEvents` `onRequest`; admin
  `GET /projects/:projectId/clients/:deviceId/events` route.
- `functions/__tests__/trialService.test.js` — 6 new tests; suite is 33/33.
- `admin-panel/src/lib/api.js` — `getClientEvents`.
- `admin-panel/src/pages/AnalyticsDashboard.jsx` (new) — event
  counts/top-events/app-type filter; client-side aggregation like
  `HardwareInsights.jsx`.
- `admin-panel/src/App.jsx`, `components/layout/Sidebar.jsx` — routing +
  sidebar entry for `/analytics`.
- `postman/Trial-Licensing.postman_collection.json` — `logEvents` request.
- `admin-panel/src/lib/systemInfo.js` — updated `countryToFlag` to return ISO codes for images.
- `admin-panel/src/components/ui/FlagIcon.jsx` (new) — component to render `flagcdn.com` images.
- `admin-panel/src/pages/ClientRegistry.jsx`, `GlobalSearch.jsx`, `HardwareInsights.jsx`, `components/ClientDetailModal.jsx` — integrated `FlagIcon` to bypass Windows' missing native flag emojis; added `.vcreq` upload modal & per-row `.vclic` offline license download in `ClientRegistry.jsx`.
- `admin-panel/src/lib/sessionGrouping.js`, `ClientAnalytics.jsx` — implemented Solution A (clean session evaluation based on error absence during idle timeout / stream tail).
- `Unity/unityvc-base-project/.../AnalyticsLifecycleTracker.cs` — implemented Solution C (next-boot session recovery via PlayerPrefs, 10s heartbeat, and error tracking).
- `functions/trialService.js`, `functions/index.js` — upgraded token signing to asymmetric `RS256` (with `HS256` backward compatibility), added automatic token re-issuance on `verifyTrial` (`8888` and post-`adminExtendTrial`), and added `adminIssueOfflineLicense` (`POST /adminApi/issueOfflineLicense`).
- `Unity/Kayunet/Assets/Modules/License Verifier - Online/Script/LicenseVerifier.cs`, `LicenseSample.cs`, `InternetChecker.cs` — implemented RSA-2048 offline signature verification, hardware/project binding, multi-path AES-256 + HMAC-SHA256 anti-clock-rollback security anchor, and `.vcreq` / `.vclic` offline activation UI.
- `admin-panel/src/` (mobile responsiveness pass across all screens and panels):
  - `index.css`, `components/layout/Layout.jsx`, `Sidebar.jsx`, `Header.jsx` — responsive slide-over sidebar drawer (`< lg`) with backdrop/close button, header hamburger toggle and responsive truncation, responsive Intel Feed footer, and `transform: none` end-state on `.nexus-page-unfold` so fixed modals/bars are viewport-anchored.
  - `components/NotificationPanel.jsx`, `context/ToastContext.jsx`, `components/ui/Card.jsx`, `components/ClientDetailModal.jsx`, `components/modals/CreateProjectModal.jsx` — full-width mobile anchoring, `max-h-[90dvh]` modal scrolling, and stacked mobile key-value rows.
  - `pages/Login.jsx`, `Dashboard.jsx`, `GlobalSearch.jsx`, `ClientRegistry.jsx`, `HardwareInsights.jsx`, `AnalyticsDashboard.jsx`, `ClientAnalytics.jsx`, `Insights.jsx`, `LiveEvents.jsx`, `IntegrationHub.jsx`, `ProjectSettings.jsx` — mobile card views for `ClientRegistry` (with shared `ClientRowActions`, mobile sort/select-all bar, and visible telemetry) and `GlobalSearch`, responsive floating batch action bar, scrollable retention table and tabs, `min-w-0` grid guards for code blocks, and non-overlapping `Login` Intel footer.
- `admin-panel/src/index.css`, `Layout.jsx`, `Login.jsx` — replaced external `noise.svg` URL (402 Payment Required) with local `.obsidian-noise-bg` inline SVG data URI.
- `firestore.indexes.json` — added `fieldOverrides` on `events.receivedAt` (`COLLECTION` + `COLLECTION_GROUP` ASC/DESC) for `adminRecentEvents` and project-wide `collectionGroup("events")` queries.

### Unity/unityvc-base-project

- `AGENTS.md` — added section 16 (Documentation), rest untouched.
- `docs/*` — mirrored from ReactApp.
- `Assets/BaseScripts/Internal/Scripts/Models/Data/GameInfo/ViitorCloudGameInfo.cs`
  — added `ApplicationType` enum + `applicationType` field.
- `Assets/BaseScripts/Internal/Scripts/Analytics/` (new folder):
  `IAnalyticsProvider`, `AnalyticsManager`, `AnalyticsEventTaxonomy`,
  `LicenseRegistrationAnalyticsProvider`, `FirebaseAnalyticsProvider`
  (guarded by `FIREBASE_ANALYTICS_ENABLED`), `UIAutoCapture`,
  `AnalyticsIgnoreAttribute`, `AnalyticsEventName`, `AnalyticsLifecycleTracker`,
  `AnalyticsBootstrapper`, `GameAnalyticsEvents`, `EnterpriseAnalyticsEvents`,
  `KioskAnalyticsEvents`.
- `Assets/BaseScripts/Internal/Editor/Analytics/AnalyticsTaxonomyValidator.cs`
  (new) — `[InitializeOnLoad]` script scanning taxonomy for duplicate event
  names / oversized names / duplicate param keys on every domain reload.

## What still needs a human

1. **Deploy backend changes.** `firebase deploy --only firestore:rules,functions`
   is undeployed. Rules deploy is safe (Cloud Functions bypass rules via
   Admin SDK). Functions deploy adds `logEvents` and the admin
   `list-events` endpoint. **Ask before running** — production Firebase
   project shared with the live license-verification flow.
2. **Open the Unity project in the Editor.** Every `.cs` and `.meta`
   file this session was written without a Unity Editor available, so no
   compile check was run. On first open, watch the Console for import
   errors — hand-authored `.meta` GUIDs may collide (extremely unlikely,
   but Unity is the only tool that can confirm).
3. **Import the Firebase Unity SDK** if you want the Firebase provider to
   actually send events. `FirebaseAnalyticsProvider.cs` compiles as a
   no-op today; define `FIREBASE_ANALYTICS_ENABLED` in Player Settings once
   the SDK is imported.
4. **Attach `AnalyticsBootstrapper`** to a scene that loads at boot, drag
   the active `ViitorCloudGameInfoSo` into its `gameInfo` field. Nothing
   fires until this bootstrapper runs.
5. **Consent flow** — for EU/enterprise/kiosk deployments handling PII,
   set `consentRequired = true` on the bootstrapper and call
   `AnalyticsManager.SetCollectionEnabled(true)` from your consent UI
   after acceptance. Not done here (needs your consent UI).

## Cross-repo contract

The only coupling is the HTTP request/response shape of
`POST /logEvents`. If you change it in either repo, update both. See
each repo's `docs/architecture.md`.
