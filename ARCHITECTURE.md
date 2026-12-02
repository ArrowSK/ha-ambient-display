# Architecture
Native HA Cast is the only transport in v0.1.0. Config flow stores Cast unique IDs, resolves current media-player entity IDs at manual press time, and rejects non-idle or known active-app states. Native Cast is asynchronous; request acceptance is not receiver confirmation. It uses HA's own authenticated receiver and system user (admin in the inspected HA 2026.8.1 source); the integration does not create tokens or weaken authentication.

The bundled JS card renders a responsive clock and optional weather/illuminance from HA-provided state, with minute-boundary updates on the display. The CSS background layer alone responds to lux. No new Python dependencies, external API calls, polling, video stream, or server rendering. Native HA frontend subscriptions and payload size are not under this integration's direct control.

The Lovelace adapter registers an ephemeral read-only panel at ambient-display and its own module resource in storage mode. It refuses collisions rather than overwrite existing dashboards. This adapter uses internal HA Lovelace objects, inspected against Core 2026.8.1; compatibility must be tested. Static module route is registered once per HA process and remains until restart; no private data is served there. Resource is removed on normal unload. No direct edits to .storage.

Future transport adapters may use a project-owned receiver if native Cast fails reliability/performance gates. No third-party receiver dependency in this version.
