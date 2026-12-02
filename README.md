# Ambient Display for Home Assistant

A lightweight, Google Cast-powered ambient clock with optional weather and room-light-aware background darkness.

**Status: v0.4.0 development alpha. Physical device compatibility and resource use are not yet verified.** Not a replacement for Google's firmware or Ambient Mode. Automatic recovery is experimental and disabled by default.

## Install for testing

1. Back up Home Assistant. Use a test instance if possible. Target Core 2026.8 or newer; the first compatibility target is 2026.8.1.
2. Install the integration from a qualified release (not the development branch) via HACS custom repositories, category Integration, or copy the `custom_components/ambient_display` directory into your config directory and restart. This is a development build until the checkpoint passes.
3. Set up native Google Cast and ensure your display appears in Home Assistant. Native Cast requires a reachable HTTPS URL with a valid certificate; do not disable authentication or expose the server just for this project. A .local address is insufficient for many Cast devices.
4. In Settings → Devices & services → Add integration, select Ambient Display. Choose one or more discovered Cast displays by name. Select optional existing weather, AQI, particulate, Sun, Moon and illuminance entities (shared by all displays in this alpha). Unambiguous sources are suggested on first setup. For existing installs, open Configure to select additional sources.
5. Open the Ambient Display sidebar preview. Press the corresponding Start button in the integration's entities when the display is idle. Use the display's normal controls to leave Cast.
6. Review [TESTING.md](TESTING.md) and report results, not credentials.

No YAML, extra packages, processes, external APIs or persistent polling by default. Storage-mode dashboard resources are required. The integration creates its own ephemeral preview and registers only its own frontend resource; it does not edit existing dashboards. Use the standard native Cast transport, which uses Home Assistant's built-in Cast authentication and system user. The full HA frontend is still loaded by native Cast; a lightweight independent receiver is a future investigation, not a feature of this version.

## Environmental sources
Native HA weather, Sun, Moon, AQI and particulate sensors are supported. Select the AQI scale documented by the source; unknown scales show a number without category. Unitless PM values are not concentrations. Lunar phase and position are separate; optional elevation/azimuth sensors must report degrees. Missing and expired readings are omitted. HA report times are not guaranteed measurement times.

Optional Open-Meteo / CAMS modelled European AQI and PM concentrations are available only when explicitly enabled and no native AQI is selected. One shared hourly fetch; no API key for eligible non-commercial use. Sends HA latitude/longitude rounded to 2 decimals to Open-Meteo. No device identifiers are sent. Data attribution: Open-Meteo (CC BY 4.0), CAMS ENSEMBLE / Copernicus. See https://open-meteo.com/en/docs/air-quality-api and https://open-meteo.com/en/terms. Disable this option if ineligible or location sharing is unwanted. Model time must be within 2 hours.

## Atmospheric backgrounds
The bundled Canvas renderer supports all native HA weather conditions. Solar elevation controls day/twilight/night palette; valid elevation and azimuth place Sun and Moon in a symbolic panoramic sky (N/E/S/W from left to right). Moon illumination is an approximation based on phase, not measured orientation. Missing position data never invents a celestial location. Unknown weather is neutral; exceptional weather does not imply a specific hazard. Room lux still adjusts only the background layer.

Choose Automatic (up to 30 FPS, downgrades after sustained slow rendering or late frame delivery), Low (up to 15 FPS), or Static (no animation). The renderer respects device reduced-motion preference, stops when hidden/disconnected, and idle clear skies do not need continuous drawing. These are caps, not measured frame rates. No extra asset downloads or server rendering.

## Automatic display management (experimental)
Enable automatic casting explicitly in Configure. Each selected display has an Auto switch (pause/resume), and a manual Start button. The switch restores its last state when HA restarts. A local-time window (equal start/end means all day), optional on-state presence sensor and optional inhibitor entities control eligibility. Only known idle/backdrop states are eligible by default; off without a known backdrop requires a separate opt-in (may wake televisions). Wait 20 seconds of reported idle, then make one native Cast request; failed/unconfirmed requests back off for 1, 2, 4, 8 and 15 minutes, then wait for a fresh eligibility cycle. Native HA Cast app is always treated as occupied; it does not identify which dashboard is active. Pausing, schedule exit or inhibitor changes cancel future starts, but do not stop an existing app. Configure a speaker group/timer inhibitor if HA exposes it. Google Assistant, timers and media can be invisible to Cast state; no guarantee of zero interruptions. Manual Start ignores schedule/presence but respects inhibitors and the original idle guard. No periodic scanning or aggressive keepalive.

## Limitations
- Native idle-device casting, optional automatic recovery, not a permanent ambient replacement. Native Cast dispatch success does not prove that the receiver rendered.
- Speakers and groups are excluded when identifiable. Other video-capable Cast devices may appear; select only intended displays.
- Shared environmental mapping and animation settings; per-device profiles arrive later.
- Storage resource and dashboard registry adapters rely on HA implementation details; test compatibility before production use.
- No physical backlight changes. Clock contrast is independent of background darkness.
- No telemetry. No secrets or personal configuration in the repository.

See [ROADMAP.md](ROADMAP.md), [ARCHITECTURE.md](ARCHITECTURE.md), [SECURITY.md](SECURITY.md) and [COMPATIBILITY.md](COMPATIBILITY.md).
