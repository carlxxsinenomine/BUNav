# AGENTS.md — BUNav Development Guidelines

This document establishes the standards for working on **BUNav** (Bicol University Navigation System), a React 19 + Vite frontend paired with an Express/MongoDB backend and Mapbox GL JS. The goal is consistent, maintainable, testable code across the client, the API, and the seed/maintenance scripts. `package.json` is the source of truth for versions — keep this document in sync with it.

## OpenCode Custom Directives

### Tool & MCP Usage Rules
- **Mandatory documentation lookup:** Whenever a task involves writing code against an external library (Mapbox GL JS, React, Vite, Express, Mongoose, Turf.js, Mapbox Directions API, etc.), proactively consult up-to-date documentation before writing or modifying code. Do not rely entirely on pre-trained memory — these APIs move fast (React 19 RC, Express 5, Mongoose 9, Vite 7).
- **Context7 trigger condition:** If a specific library, framework, or version is requested, query the `context7` MCP index first for version-matched examples (e.g. Mapbox GL `v3` source/layer APIs, React 19 hooks, Mongoose 9 model APIs).
- **Repomix first for broad codebase context:** For cross-file discovery or tracing, prefer the `repomix` MCP server: pack the workspace, then grep/read the packed output. Targeted `grep`/`glob`/`read` calls remain fine for a single known file or symbol. Repomix packs on demand (no index/daemon); re-pack after meaningful changes and pass paths relative to the workspace root (`"."`).
- **Conditional on configuration:** Neither `context7` nor `repomix` is configured in this repo yet (there is no `opencode.json` at the root). Apply the rules above whenever those MCP servers are available; until then, fall back to targeted file reads and **say so explicitly** rather than pretending a lookup happened.
- **Existing custom agent:** `.github/agents/bunav.agent.md` defines a repo-scoped agent for React/Vite/UI/config work. Respect its scope: keep edits relevant to this repository and avoid unrelated side effects.
- **Update Core Tech Stack:** When a new library or tool is adopted, add it here and note its role. Distinguish *active* dependencies from installed-but-unused ones — do not assume a package in `package.json` is actually in use.
- **Secrets and env vars:** `.env` is ignored via `*.env` in `.gitignore`; never commit it. `VITE_*` variables are embedded in the browser bundle at build time — `VITE_MAPBOX_API_KEY` must be a **public** Mapbox token restricted by URL, never a secret token. Backend-only config (`MONGODB_URI`, `DATABASE_NAME`, `B_COL`, `C_COL`, `P_COL`, `PORT`) belongs in `.env` and must never be referenced from client code.

### Git Workflow
- **Commit and push after every change:** After any code, config, or documentation change, stage the relevant files, write a short descriptive commit message, and `git push` to the current branch's upstream (`origin/main` by default). Treat this as part of the task — do not leave work uncommitted waiting to be asked.
- **Verify before pushing:** check `git status --short` and confirm `.env`, credentials, `node_modules/`, and `dist/` are not staged. Never force-push, amend someone else's commit, or include unrelated files.
- **When verification passes:** run `npm run lint`, `npm test`, and `npm run build` before committing when the change affects code; include the result in the final report.
- **If the push fails** (auth, network, missing upstream), report the exact error and the commit hash instead of claiming success. Only use `git push -u origin <branch>` when the remote is explicitly authorised.
- **Keep commits focused:** one logical change per commit; for longer tasks, commit at natural checkpoints (e.g. once tests are green).

## Core Tech Stack

* **Frontend:** React 19 (`react ^19.0.0-rc.1`, `react-dom ^19.0.0-rc.1`), JSX `.jsx` files, Vite `^7.2.4` with `@vitejs/plugin-react ^5.1.1`. The package is ESM (`"type": "module"`). State is local React state via `useState`/`useRef`/`useEffect`/`useCallback` — no external state-management library.
* **Mapping (active):** `mapbox-gl ^3.17.0` is the renderer used by `src/components/Three3DMap.jsx`, which owns the map instance and coordinates all hooks/UI. Drawing tools come from `@mapbox/mapbox-gl-draw ^1.4.0`. Mapbox CSS is imported in the component, not in `App.css`.
* **Mapping (installed, verify before use):** `maplibre-gl ^5.15.0`, `leaflet ^1.9.4`, `react-leaflet ^5.0.0-rc.2`, and `osmbuildings ^0.2.0-b` are dependencies but are not the active map surface. Confirm with a quick search before building on them; do not mix renderers into the Mapbox map.
* **Geospatial:** `@turf/turf ^7.3.1` is available (geofencing is planned in `TODO.md`). Pure helpers live in `src/domain/entities/geo.js` (haversine `getDistance`, `findClosestCoordIndex`, `getBuildingCenterCoordinates`); `src/utils/geoUtils.js` is a compatibility re-export shim, and the Mapbox-specific bounds helper lives in `src/infrastructure/mapbox/mapboxMap.js`. **GeoJSON coordinates are `[lng, lat]`**, while UI/location state often uses `{ latitude, longitude }` — convert through `src/domain/entities/latLng.js`, never ad hoc.
* **Routing:** Mapbox Directions API v5 (`walking` / `cycling` / `driving` profiles) behind the `DirectionsService` port; the concrete client is `src/infrastructure/mapbox/mapboxDirections.js`, orchestrated by `navigateTo` in the domain. Step coordinates are used for live step advancement against the user's GPS position.
* **Backend:** Node.js + Express `^5.2.1`; `server.js` is a thin entry point and all wiring lives under `server/` (config, models, repository, routes, middleware, `index.js` composition root). **Vercel constraint:** `server.js` must keep a direct `import express from "express"` — Vercel's `@vercel/node` builder discovers the Express entrypoint by scanning for it — and default-export the assembled `app` (no `listen`) for serverless. `startServer()` runs only when Node invokes `server.js` directly. MongoDB connects via `connectDatabase()` lazily; on Vercel (`process.env.VERCEL`) it connects at import, locally from `startServer()`. `cors ^2.8.5`, `dotenv ^17.2.3`, and `express-rate-limit ^8.5.2` (global limiter: 200 requests/15 min on `/api/`; `postPatchLimiter`: 30 writes/15 min on mutation routes). All new write routes must use `postPatchLimiter`.
* **Database:** MongoDB via Mongoose `^9.1.3`. Each collection stores **one document that is a raw `FeatureCollection`** using a `strict: false` schema. Do not restructure or normalize this GeoJSON. Collection names come from env (`B_COL`, `C_COL`, `P_COL` with `college_poi` fallback); after mutating `doc.features`, always call `doc.markModified("features")` before `save()`.
* **Seed & maintenance scripts:** Root-level JSON (`buildings.json`, `campuses.json`, `college_poi.json`, `main_gates.json`) plus `check_db.cjs`, `seed_poi.cjs`, `migrate_gates.cjs`, `increase_radius.cjs`, `reduce_radius.cjs`. These are CommonJS by design (`.cjs` because the package is ESM) — keep new maintenance scripts as `.cjs` with `require()`.
* **API access (client):** `API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'` lives in `src/app/services.js` — the single composition root that creates the concrete adapters. Components and hooks obtain them through `ServicesProvider` / `useServices`, never by importing `fetch` directly. `vite.config.js` also defines `__VITE_MAPBOX_API_KEY__` from `process.env.VITE_MAPBOX_API_KEY`.
* **Analytics:** `@vercel/analytics ^1.6.1` — `track()` is used for usage events (e.g. toolbar actions). Keep analytics calls out of pure utils/hooks unless intentional.
* **Testing & tooling:** Vitest + React Testing Library + jsdom (frontend) and Supertest (API), configured in `vitest.config.js`; `npm test` / `npm run test:watch`. ESLint `^9.39.1` flat config (`eslint.config.js`) with browser globals, `react-hooks` and `react-refresh` plugins; `no-unused-vars` ignores names matching `^[A-Z_]`. Run `npm run lint`, `npm test`, `npm run build`, and `npm run preview` before considering a change complete.

## Architecture (Clean Architecture)

The dependency rule: **source code dependencies point only inward**. Inner rings know nothing about outer rings.

```text
Frameworks & Drivers ──▶ Interface Adapters ──▶ Application (use cases) ──▶ Domain (entities + ports)
```

* **Domain (innermost) — `src/domain/`:** entities (`entities/`), use cases (`useCases/`), and port contracts (`ports/`). Pure JavaScript: no React, Mapbox, Mongoose, `fetch`, or DOM. Entities own validation and coordinate rules; use cases orchestrate domain logic through ports; ports describe capabilities without naming implementations. Turf is permitted here because it is a pure geometry library.
* **Application:** the use cases in `src/domain/useCases/` (e.g. `navigateTo`, `placePoi`, `updateBuildingInfo`, `searchLocations`, `loadPlaceData`). They are the only place business rules live; hooks call them rather than reimplementing logic.
* **Interface Adapters — `src/hooks/`, `src/components/`, `src/adapters` concerns inside `src/infrastructure/mapbox/`:** hooks translate domain results into React state and inject ports via `useServices()`; components render UI and own the imperative Mapbox map instance. `SearchBar` depends on `PlaceRepository`, not `fetch`.
* **Frameworks & Drivers — `src/infrastructure/`, `server/`, React, Vite, Mapbox GL JS, Express, Mongoose, Turf, ESLint:** concrete implementations of the ports (`httpPlaceRepository`, `mapboxDirections`, `apiClient`, `mapboxMap`) plus the backend routers/models. `src/app/services.js` + `ServicesProvider` are the frontend composition root; `server/index.js` is the backend composition root.

Practical rules:

* A domain file must never import from `src/infrastructure/`, `src/hooks/`, `src/components/`, or any framework package (except Turf).
* A hook must never call `fetch` or import a concrete API client; it calls a use case with a port obtained from `useServices()`.
* A component must never parse GeoJSON validation or build a Directions URL; it renders and delegates.
* New capabilities start as a port + use case; infrastructure implements it; a hook exposes it. Do not add the logic directly to a component.
* Backend mirrors the same direction: `routes/` → `repositories/` → `models/`; `server/index.js` wires them.

## Directory Structure

Keep the rings separated. Dependencies flow inward: Components → Hooks → Use Cases → Domain; infrastructure implements ports at the edge and is injected by the composition roots.

```text
BUNav/
├── server.js                 # Thin entry: direct express import for Vercel, exports app, starts locally
├── server/                   # Backend composition root and adapters
│   ├── index.js              # Builds app, mounts routers/health check, exports app + startServer
│   ├── config/env.js
│   ├── models/geoJsonFeatureCollection.js
│   ├── repositories/geoJsonRepository.js
│   ├── routes/{buildings,campuses,collegePoi}.js
│   └── middleware/{rateLimiter,errorHandler}.js
├── AGENTS.md                 # This document
├── TODO.md                   # Product backlog (geofencing + enrollment flows)
├── *.json                    # Root seed data (FeatureCollections) for campuses/buildings/POIs/gates
├── *.cjs                     # CommonJS DB seed/maintenance scripts
├── public/
│   └── BUNav_logo.svg
├── src/
│   ├── domain/               # INNERMOST: no React/Mapbox/Mongoose/fetch
│   │   ├── entities/         # geo, latLng, poi, building, route, locationShare
│   │   ├── useCases/         # loadPlaceData, searchLocations, navigateTo, placePoi, updateBuildingInfo, shareLocation
│   │   └── ports/            # placeRepository, directionsService, locationService contracts
│   ├── infrastructure/       # OUTER: concrete adapters implementing ports
│   │   ├── api/apiClient.js
│   │   ├── http/httpPlaceRepository.js
│   │   └── mapbox/{mapboxDirections,mapboxMap}.js
│   ├── app/                  # Frontend composition root
│   │   ├── services.js       # Creates concrete adapters from env
│   │   ├── ServicesProvider.jsx
│   │   └── useServices.js    # Hook that reads the injected services
│   ├── hooks/                # Interface adapters: React state + use case calls
│   │   ├── useMapData.js     # GeoJSON loading state via PlaceRepository
│   │   ├── useNavigation.js
│   │   ├── usePoi.js
│   │   ├── useBuildingInfo.js
│   │   ├── useBuildingSelection.js
│   │   └── useSnackbar.js
│   ├── components/           # Presentational + map UI
│   │   ├── Three3DMap.jsx    # Map container: owns the map instance, wires hooks
│   │   └── ...               # SearchBar, toolbar, popups, modals, panels
│   ├── utils/geoUtils.js     # Compatibility shim → domain entities + mapboxMap
│   ├── App.jsx               # App shell (DisclaimerModal + Map)
│   ├── App.css               # Global styles
│   └── main.jsx              # React root; wraps App in ServicesProvider
├── vitest.config.js
├── server.test.js            # API tests (Supertest, mocked Mongoose)
├── vite.config.js
├── eslint.config.js
└── .env                      # Git-ignored; see README for required keys
```

New features should follow this shape. Existing rough edges are recorded under Known Deviations — do not copy them into new code.

## Layer Responsibilities

* **Domain entities:** Pure data + rules (validation, coordinate conversions, route/step math). No side effects, no framework imports.
* **Use cases:** Orchestrate entities and ports to perform one business operation. The only place business rules live; unit-testable with fake ports.
* **Ports:** JSDoc contracts for capabilities the app needs (places, directions, location). Implementations are injected, never imported by the domain.
* **Infrastructure:** Concrete implementations (`fetch`-based repository, Mapbox Directions client, imperative map helpers). Knows about SDKs and the network; knows nothing about React components.
* **Hooks (Interface Adapters):** Own React state, call use cases with injected ports, and expose values/handlers to components. Never call `fetch` or build API URLs.
* **Components (Presentation):** Render UI and wire callbacks. `Three3DMap.jsx` also owns the imperative Mapbox map instance and event handlers; keep new feature UI in its own component where possible.
* **Server (Data):** The single source of truth for GeoJSON collections. Routers wrap a repository that wraps Mongoose models; never let the client mutate DB documents directly. Return consistent error shapes (`{ error: "..." }`) with appropriate status codes (400/404/500).
* **Scripts & JSON (Maintenance):** Seed and repair helpers for local/Atlas MongoDB. Run them intentionally — some delete/replace data (e.g. `deleteMany({})` in `seed_poi.cjs`).

## Architecture Do's and Don'ts

### Do's
* **Keep hooks as the single source of their feature's state.** Components read the returned values and call the returned handlers rather than duplicating state.
* **Use refs for values read inside Mapbox event callbacks.** The existing pattern (`locationShareEnabledRef`, `tapPoiModeRef`, `clickedLocationRef`, `poiMarkersRef`) avoids stale closures — follow it for any new map listener state.
* **Validate before writing.** Check `FeatureCollection` shape and required properties (`original_id`, `label`, `color`) before trusting API data or persisting edits.
* **Mark modified nested fields:** always `doc.markModified("features")` on the server after editing a feature's properties, or the save will be silently lost.
* **Apply `postPatchLimiter` to every new write route** and keep mutation validation server-side.
* **Expose user-facing failures through `showSnackbar`** (with a variant like `'error'`/`'info'`) and log details with `console.error` for debugging.
* **Use refs for the map instance and imperative handles** (`mapRef`, `drawRef`, `geolocateControlRef`); access them as `mapRef.current`.
* **Add Turf-based geofence logic in `geoUtils.js` or a dedicated hook** when implementing `TODO.md` — keep geometry math out of components.

### Don'ts
* **Don't restructure the GeoJSON schema** on the server (`type: "FeatureCollection"`, `features: []`, `strict: false`). The client expects this exact shape.
* **Don't hardcode tokens, hosts, collection names, or ports.** Use `import.meta.env` on the client and `process.env` on the server, with the documented fallbacks.
* **Don't call the Mapbox Directions API or other external APIs from render/`useEffect` setup without cleanup**; guard requests and handle aborted/unmounted updates.
* **Don't request geolocation ad hoc from components.** Route it through the existing "Locate Me" flow and the geolocate control ref.
* **Don't mutate map sources/layers blindly.** Check `map.getSource('route')` / `getLayer(...)` before removing or adding, and remove layers before their sources (as `useNavigation.js` does).
* **Don't introduce a second state-management library or CSS framework** without a documented decision in this file.
* **Don't add secrets to client code** — anything under `VITE_*` is public in the built bundle.

## Structuring Components for Readability

* Keep `Three3DMap.jsx` from growing further: extract logical sections (map init, event wiring, POI markers, route visuals, share-location flow) into components or hooks. Aim for readable, focused files.
* Prefer small, single-purpose presentational components (see `Snackbar`, `LocationSharePopup`, `NavigationPanel`) over deeply nested JSX.
* Co-locate simple styling with the component it styles; shared/global rules go in `App.css`. Keep class names descriptive.
* Use early returns for loading/error/empty states instead of wrapping whole components in conditionals.

## Common React & Map Anti-Patterns

* **Stale closures in map listeners:** Mapbox callbacks capture props/state from the render that registered them. Use a ref that stays in sync (the `xxxRef` pattern above) or re-register handlers deliberately.
* **Missing listener cleanup:** `map.on(...)` listeners, geolocation watchers, and timers must be removed in cleanup functions returned from `useEffect`, or they leak across re-mounts (React StrictMode double-invokes effects in dev).
* **Setting state after unmount / on every map move:** throttle or guard callbacks like `move`, and avoid `setState` in hot handlers unless necessary.
* **Expensive work in render:** coordinate math, GeoJSON filtering, and DOM queries belong in `useMemo`/callbacks/hooks/effects, not in JSX.
* **Missing `key` props / index keys for dynamic lists** (POI lists, search results) — use stable feature ids where available.
* **Inline `fetch` scattered across components:** consolidate through `API_URL` and hooks so error handling and snackbar behavior stay consistent.

## Performance Optimization

* Cache and reuse DOM refs for the map container; initialize the map exactly once (`if (mapRef.current) return`).
* Debounce search and heavy map-move handlers; prefer `requestAnimationFrame` for visual updates.
* Keep GeoJSON features lean; hide/unhide via existing `setHiddenIds`/`setHiddenPoiLabels` rather than re-fetching.
* Avoid re-adding the same source/layer on each navigation update — update existing source data via `getSource('route').setData(...)`.
* Run heavy geospatial work (Turf, bounds over long routes) off the critical render path.

## Asynchronous Programming & Error Handling

* All `fetch` calls are `async` and wrapped in `try/catch`; surface a friendly message via `showSnackbar` and log the original error.
* Server routes return consistent JSON errors (`res.status(4xx/5xx).json({ error })`) and never leak stack traces to the client.
* Abort or ignore in-flight requests when navigation stops or a component unmounts; clear route layers in `stopNavigation`.
* Permission denial for GPS is a normal state — prompt via the Locate Me control and explain with a snackbar, never crash.
* Guard optional dependencies: check `mapRef.current` before map API calls, and validate geoJSON before reading `.features`.

## UI/UX and Accessibility

* Show the `DisclaimerModal` on first load (already wired in `main.jsx`), and keep navigation/status feedback visible via `NavigationPanel` and `Snackbar`.
* Keep interactive controls (toolbar buttons, popup actions) with clear labels/aria attributes and adequate touch targets.
* Selected/active states must not rely on color alone (e.g. location-share toggle uses an icon + pulsing dot plus color).
* Support keyboard dismissal of modals/popups and sensible focus order; test at common viewport sizes.
* Location sharing: only produce `@loc:lat,lng` strings on explicit map clicks while sharing is enabled, and never transmit user coordinates to the backend unless a feature explicitly requires it.

## Secure Backend Integration and Data Handling

* **API keys:** `VITE_MAPBOX_API_KEY` is public by design — use a Mapbox **public** token with URL restrictions. Secret tokens or DB credentials must never enter `src/`, `public/`, build output, or logs.
* **CORS & rate limits:** `cors()` currently allows all origins; tighten it before production. Keep global and write-specific rate limiters on `/api/` routes.
* **Data integrity:** Validate request bodies (`feature`, `info`) server-side; unknown/malformed features should get 400, not a 500.
* **DB config:** collection names and DB name come from env; never hardcode them into routes or scripts.
* **Location privacy (planned geofencing):** request location only while Locate Me/navigation is active, stop watchers on teardown, and do not persist raw GPS history.

## Known Deviations

The rules above are the target. These gaps exist today — do not copy them into new code; migrate opportunistically when touching an area:

* **`Three3DMap.jsx` is still a large orchestrator** (map setup, event handlers and UI state). Data fetching now lives in `useMapData` and imperative source/layer work in `mapboxMap`, but new features should still be split into their own component/hook rather than adding more code here.
* **Mapbox Directions is still a browser-side request** (now behind `DirectionsService`), exposing the public token in the request URL. Acceptable for a public token; if a private token or billing controls are ever needed, proxy through `server.js`.
* **`src/utils/geoUtils.js` is a re-export shim** kept for older imports. Prefer `src/domain/entities/geo.js` and `src/infrastructure/mapbox/mapboxMap.js` in new code; remove the shim once no imports remain.
* **`maplibre-gl`, `leaflet`/`react-leaflet`, and `osmbuildings` are installed but unused** by the current map screen. Confirm actual usage before extending them; don't mix into the Mapbox map.
* **A few `react-hooks/exhaustive-deps` warnings remain** in `Three3DMap.jsx` and `useNavigation.js` because the map init effect and step-advancement effect intentionally capture stable refs/callbacks. Do not "fix" them by adding unstable dependencies; use the same ref pattern when extending those effects.
* **No error boundary** around the React tree; a render error currently blanks the app. Consider adding one with the disclaimer/shell UI.
* **`.gitignore` uses `*.env` and `*.env.example`**, so an example env file would also be ignored. If you want to commit `.env.example`, add an explicit unignore rule (`!.env.example`).
* **CORS is wide open** and there is no authentication; rate limits are per-IP only. Add auth/allow-list rules before exposing the API publicly.
* **Seed scripts can delete data** (`seed_poi.cjs` uses `deleteMany({})`) and are CommonJS while the app is ESM — keep `.cjs` for scripts using `require()`.
* **Geofencing and the enrollment-info panels in `TODO.md` are not implemented.** Design them around Turf helpers + a dedicated hook, with user-facing explanation rather than a bare `alert()`.
