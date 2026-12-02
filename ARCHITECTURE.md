# Architecture
Native HA Cast is the only transport in v0.1.0. Config flow stores Cast unique IDs, resolves current media-player entity IDs at manual press time, and rejects non-idle or known active-app states. Native Cast is asynchronous; request acceptance is not receiver confirmation. It uses HA's own authenticated receiver and system user (admin in the inspected HA 2026.8.1 source); the integration does not create tokens or weaken authentication.

The bundled JS card renders a responsive clock and optional weather/illuminance from HA-provided state, with minute-boundary updates on the display. The CSS background layer alone responds to lux. No new Python dependencies, external API calls, polling, video stream, or server rendering. Native HA frontend subscriptions and payload size are not under this integration's direct control.

The Lovelace adapter registers an ephemeral read-only panel at ambient-display and its own module resource in storage mode. It refuses collisions rather than overwrite existing dashboards. This adapter uses internal HA Lovelace objects, inspected against Core 2026.8.1; compatibility must be tested. Static module route is registered once per HA process and remains until restart; no private data is served there. Resource is removed on normal unload. No direct edits to .storage.

Future transport adapters may use a project-owned receiver if native Cast fails reliability/performance gates. No third-party receiver dependency in this version.

## v0.2.0 native environmental engine
Existing HA state subscription supplies all selected entities. Discovery scans states only during initial setup; ambiguous sources need manual selection. No backend polling or additional runtime packages for native sources. Old config entries remain compatible. The display renders environmental text and checks timestamps on local minute ticks and incoming HA updates. Cast transport unchanged.

Optional modelled AQI is a single HA CoordinatorEntity using the existing aiohttp session. Created only on explicit opt-in and absent native AQI mapping. One refresh on entity addition, then hourly while the entity is loaded; HA controls polling and unload cancellation. Failed/malformed/expired data is unavailable. Rounded coordinates only, no keys or telemetry. Native mode has no external calls or new polling. Modelled AQI and PM share one sensor. The selected registry entity ID is resolved at setup/reload; reload after renaming this or another configured environmental entity.
