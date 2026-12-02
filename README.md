<p align="center">
  <img src="docs/branding/logo.svg" width="124" alt="Ambient Display logo">
</p>
<h1 align="center">Ambient Display</h1>
<p align="center"><strong>Weather-aware ambient screens for Home Assistant</strong></p>
<p align="center">
  <a href="https://github.com/ArrowSK/ha-ambient-display/pull/20"><img alt="Release candidate" src="https://img.shields.io/badge/development-v0.9.4%20release%20candidate-orange"></a>
  <a href="https://github.com/ArrowSK/ha-ambient-display/actions/workflows/ci.yml?query=branch%3Amain"><img alt="Main branch CI" src="https://github.com/ArrowSK/ha-ambient-display/actions/workflows/ci.yml/badge.svg?branch=main"></a>
  <a href="https://github.com/ArrowSK/ha-ambient-display/blob/main/LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-3b82a0"></a>
  <a href="https://hacs.xyz/"><img alt="Marketplace custom integration" src="https://img.shields.io/badge/Marketplace-custom%20integration-41BDF5"></a>
  <a href="https://github.com/ArrowSK/ha-ambient-display/issues/18"><img alt="Hardware validation pending" src="https://img.shields.io/badge/hardware-validation%20pending-lightgrey"></a>
</p>
<p align="center">
  <a href="#features">Features</a> · <a href="#installation">Installation</a> · <a href="#configuration">Configuration</a> · <a href="#compatibility">Compatibility</a> · <a href="#development">Development</a>
</p>

![Illustrative day and night ambient display concepts](docs/branding/preview.svg)

*Illustrative design concept with simulated readings, not a screenshot or claim of device compatibility.*

> [!IMPORTANT]
> Active development; no published release or verified physical-device compatibility yet. The default branch contains the installable v0.9.4 candidate for controlled testing, not a stable release. Back up HA and initially disable automatic casting, messages and touch controls.

A lightweight, Google Cast-powered ambient clock with optional weather and room-light-aware background darkness.

**Status: v0.9.4 safety release candidate. Physical device compatibility and resource use are not yet verified.** Not a replacement for Google's firmware or Ambient Mode. Automatic casting is temporarily disabled in v0.9.4, including existing saved opt-ins.

## Release qualification
Runtime/package revision `3348b70` passed [all five CI jobs](https://github.com/ArrowSK/ha-ambient-display/actions/runs/46935389872) and [both official distribution checks](https://github.com/ArrowSK/ha-ambient-display/actions/runs/46935389895), 71 automated unit/adapter tests (17 Python, 22 JS, 32 HA API), 384 responsive browser cases and the isolated Core 2026.8.1 lifecycle. [Candidate archive + checksum](https://github.com/ArrowSK/ha-ambient-display/actions/runs/46935389872/artifacts/15635704029), expires 2 March 2027. Later test-only commit `b0b9e8f` also passed live HA, browser and distribution checks; its HA adapter job encountered a GHCR image download EOF before tests and was retried. The distributable code is unchanged by that test-only commit. Test harness emits a temporary-directory cleanup warning, not an integration runtime failure. Physical device compatibility, actual prior-version upgrade/rollback, options-flow qualification, independent audit and hardware benchmarks remain pending.

See [release checklist](docs/RELEASE_CHECKLIST.md). All development history is consolidated into this candidate, with the public landing page history retained. The default branch is available for custom-link installation to enable physical qualification. No stable release or catalog submission until required checks pass.

## Accessible typography
Each display offers four local font stacks and six contrast-protected text colours. Normal text is designed for at least 7:1 contrast, using an adaptive black scrim that caps the scene behind text to RGB 63 or darker. The minimum approved palette contrast is above 7:1, including the amber colour at 8.235:1. The clock and weather retain priority; secondary details scroll instead of shrinking. Warning/message colours remain independent. Tested at four browser viewport sizes; actual physical legibility, native receiver compatibility and full WCAG conformance are not yet established.

## Languages
English · Magyar · Русский · Українська. The setup flow follows Home Assistant's language; each screen can follow HA or select its own language. Entity names, sensor values and automation message text are retained as supplied. See [beta installation](docs/BETA.md), [troubleshooting](docs/TROUBLESHOOTING.md) and [language quick starts](docs/LANGUAGES.md).

## Installation

The v0.9.3 release candidate package is built by [GitHub Actions](https://github.com/ArrowSK/ha-ambient-display/actions/workflows/ci.yml?query=branch%3Amain) after software qualification. The prior v0.8.0 package remains available for rollback. GitHub Actions artifacts expire; this is not a permanent published release. Follow the controlled beta guide on an isolated HA instance.

1. Back up Home Assistant. Use a test instance if possible. Target Core 2026.8 or newer; the first compatibility target is 2026.8.1.
2. On HA 2026.11 or newer, open Settings → Marketplace → Add from a GitHub link, enter `https://github.com/ArrowSK/ha-ambient-display`, and select **Integration** (not Dashboard). Add and install the `main` candidate. On older HA versions use HACS custom repositories, category Integration. Follow any restart prompt. This is an RC test installation, not a stable release.
3. Set up native Google Cast and ensure your display appears in Home Assistant. Native Cast requires a reachable HTTPS URL with a valid certificate; do not disable authentication or expose the server just for this project. A .local address is insufficient for many Cast devices.
4. In Settings → Devices & services → Add integration, select Ambient Display. Choose one or more discovered Cast displays by name. Select optional existing weather, AQI, particulate, Sun, Moon and illuminance entities (shared defaults). Unambiguous sources are suggested on first setup. For existing installs, open Configure to select additional sources.
5. Open the Ambient Display sidebar preview. Press the corresponding Start button in the integration's entities when the display is idle. Use the display's normal controls to leave Cast.
6. Review [TESTING.md](TESTING.md) and report results, not credentials.

No YAML, extra packages, processes, external APIs or persistent polling by default. Storage-mode dashboard resources are required. The integration creates its own ephemeral preview and registers only its own frontend resource; it does not edit existing dashboards. Use the standard native Cast transport, which uses Home Assistant's built-in Cast authentication and system user. The full HA frontend is still loaded by native Cast; a lightweight independent receiver is a future investigation, not a feature of this version.

## Configuration

The **Controls** dashboard tab provides a master Automatic casting switch and per-display Auto and Start controls. Off pauses future automatic Cast requests for all displays; it does not stop existing playback. On resumes all selected displays, subject to the existing global opt-in and safety guards. This separate native HA view is never cast to the screen.

### Environmental sources
Native HA weather, Sun, Moon, AQI and particulate sensors are supported. Select the AQI scale documented by the source; unknown scales show a number without category. Unitless PM values are not concentrations. Lunar phase and position are separate. A compact, phase-specific SVG pictogram and localized phase label are shown when a valid phase sensor is available and astronomy is enabled, even without position data. Symbols use conventional northern-hemisphere illumination, not exact apparent orientation. Optional elevation/azimuth sensors must report degrees. Missing and expired readings are omitted. HA report times are not guaranteed measurement times.

Optional Open-Meteo / CAMS modelled European AQI and PM concentrations are available only when explicitly enabled and no native AQI is selected. One shared hourly fetch; no API key for eligible non-commercial use. Sends HA latitude/longitude rounded to 2 decimals to Open-Meteo. No device identifiers are sent. Data attribution: Open-Meteo (CC BY 4.0), CAMS ENSEMBLE / Copernicus. See https://open-meteo.com/en/docs/air-quality-api and https://open-meteo.com/en/terms. Disable this option if ineligible or location sharing is unwanted. Model time must be within 2 hours.

### Atmospheric backgrounds
The bundled Canvas renderer supports all native HA weather conditions. Solar elevation controls day/twilight/night palette; valid elevation and azimuth place Sun and Moon in a symbolic panoramic sky (N/E/S/W from left to right). Moon illumination is an approximation based on phase, not measured orientation. Missing position data never invents a celestial location. Unknown weather is neutral; exceptional weather does not imply a specific hazard. Room lux still adjusts only the background layer.

Choose Automatic (up to 30 FPS, downgrades after sustained slow rendering or late frame delivery), Low (up to 15 FPS), or Static (no animation). The renderer respects device reduced-motion preference, stops when hidden/disconnected, and idle clear skies do not need continuous drawing. These are caps, not measured frame rates. No extra asset downloads or server rendering.

### Display profiles and touch controls
The setup wizard opens a separate profile page for every chosen display. Select a room-specific illuminance sensor, optionally override weather, choose clock style and 12/24-hour format, alignment, animation quality, widget visibility and darkness curve. Each profile is a dedicated dashboard tab and Cast view; the original shared Clock tab stays control-free. Profile previews are live controls, not simulated.

To add a room light icon: create or reuse a native Home Assistant light group containing the room lights. In the display profile, choose the group in Control entities, enable touch controls, and choose the top-left or top-right corner. Up to four light/fan/switch/input_boolean entities may be selected. Icon colour reflects actual HA state; unavailable entities are disabled; service failures or lack of confirmation are shown. No arbitrary service names or scripts. Touch controls are off by default. Anyone with access to a trusted screen can operate them; native HA Cast uses HA's own potentially privileged system user. Do not select security or safety-critical switches. Physical touch support remains unverified.

### Widgets, warnings and automation messages
Add up to six read-only sensor or binary sensor widgets per profile. Units and labels come from the selected entities; unknown/unavailable and old reported values are omitted. Select up to three binary sensors for weather or other warnings; only an explicit on state creates a visible warning. The integration does not infer official warnings from weather conditions or AQI. Configure your regional warning provider in HA separately if desired.

Enable temporary messages per profile. The native actions ambient_display.show_message and ambient_display.clear_message accept a selected Cast media player entity ID. Messages are plain text (160 characters), with info/warning/urgent visual styling and 5–300 second expiry. Only the matching opted-in profile sees the message banner. They do not wake a device, play sound or interrupt media. Preview can show the same message; not a private delivery channel. HA users and other integrations may see entity state or service events; do not send confidential messages. Use native button.press and switch.turn_on/off for existing Start and Auto controls.

Example automation action (replace the example entity with a configured, message-enabled Cast display):

```yaml
action: ambient_display.show_message
data:
  display: media_player.example_display
  message: "Laundry finished"
  level: info
  duration: 30
```

This changes only the message state. It never requests a Cast session. To dismiss before expiry, use `ambient_display.clear_message` with the same display entity.

### Automatic display management (experimental)
Enable automatic casting explicitly in Configure. Each selected display has an Auto switch (pause/resume), and a manual Start button. The switch restores its last state when HA restarts. A local-time window (equal start/end means all day), optional on-state presence sensor and optional inhibitor entities control eligibility. Only known idle/backdrop states are eligible by default; off without a known backdrop requires a separate opt-in (may wake televisions). Wait 20 seconds of reported idle, then make one native Cast request; failed/unconfirmed requests back off for 1, 2, 4, 8 and 15 minutes, then wait for a fresh eligibility cycle. Native HA Cast app is always treated as occupied; it does not identify which dashboard is active. Pausing, schedule exit or inhibitor changes cancel future starts, but do not stop an existing app. Configure a speaker group/timer inhibitor if HA exposes it. Google Assistant, timers and media can be invisible to Cast state; no guarantee of zero interruptions. Manual Start ignores schedule/presence but respects inhibitors and the original idle guard. No periodic scanning or aggressive keepalive.

## Diagnostics and resource limits
Download aggregate-only diagnostics from the integration menu in Home Assistant. The integration does not include entity IDs, device identifiers, names, locations, message content or raw configuration in its diagnostics payload. Review the entire HA-generated diagnostics file before sharing. The custom JavaScript gzip size is checked in CI; actual Pi resource measurements and receiver performance remain pending. See [SECURITY_REVIEW.md](SECURITY_REVIEW.md) and [BENCHMARKS.md](BENCHMARKS.md).

## Compatibility

### Limitations
- Native idle-device casting, optional automatic recovery, not a permanent ambient replacement. Native Cast dispatch success does not prove that the receiver rendered.
- Speakers and groups are excluded when identifiable. Other video-capable Cast devices may appear; select only intended displays.
- Shared AQI, astronomy and session schedule; per-display presentation and room lux/weather overrides.
- Storage resource and dashboard registry adapters rely on HA implementation details; test compatibility before production use.
- No physical backlight changes. Clock contrast is independent of background darkness.
- No telemetry. No secrets or personal configuration in the repository.

See [ROADMAP.md](ROADMAP.md), [ARCHITECTURE.md](ARCHITECTURE.md), [SECURITY.md](SECURITY.md) and [COMPATIBILITY.md](COMPATIBILITY.md).

## Features

Native Cast discovery, environmental sources, procedural atmospheric backgrounds and optional automatic display management. No mandatory external runtime packages or server rendering.

## Development
See the [roadmap](ROADMAP.md), [testing instructions](TESTING.md), [compatibility matrix](COMPATIBILITY.md), [security policy](SECURITY.md), and [contributing guide](CONTRIBUTING.md). Report problems in [GitHub issues](https://github.com/ArrowSK/ha-ambient-display/issues). MIT licensed.

## v0.9.2 design candidate
The main screen has a clock, weather icon, readable AQI category and environmental values, plus Sun horizon state and Moon phase pictograms. Exact angles, PM readings and extra widgets remain in Details. Display density can be selected in each profile, bounded by actual viewport dimensions. The full-screen scrim protects the existing palette. OpenWeather AQI (1–5) is explicitly selectable; see https://openweathermap.org/api/air-pollution. Do not select a scale solely from a number. Physical appearance and receiver viewport coverage still require retesting.

v0.9.2 UI candidate (`588f75b`): all seven CI jobs passed, 74 distinct unit/adapter tests (17 Python, 23 JS, 34 HA adapter tests on each Core version), real HA lifecycle on 2026.8.1 and 2026.11.3, 384 responsive browser cases and ZIP integrity. Custom JS 59,657 raw / 18,095 gzip bytes. [CI](https://github.com/ArrowSK/ha-ambient-display/actions/runs/46992302802) · [Candidate archive](https://github.com/ArrowSK/ha-ambient-display/actions/runs/46992302802/artifacts/15666455144). Physical visual quality, actual receiver viewport strip, touch interaction and performance remain pending. Sun glyph labels distinguish daylight, civil twilight (0 to −6 degrees), and darker night presentation. This is a simplified visual state, not sunrise/sunset prediction.

## v0.9.3 visual correction candidate
Wider metric columns, adaptive contrast scrim with no duplicate dimming at low lux, explicit AQI scale and visible missing-Moon indication. CI renders real component screenshots at desktop, 1024×600 and 800×480 with synthetic data; physical appearance still requires review.

v0.9.3 runtime revision `6dc5162`: [all seven CI jobs passed](https://github.com/ArrowSK/ha-ambient-display/actions/runs/46993922914), including 17 Python, 24 JS and 34 HA adapter tests on each Core target (75 distinct tests), 384 responsive cases, isolated HA lifecycle and packaging. Six actual [rendered Chrome screenshots](https://github.com/ArrowSK/ha-ambient-display/actions/runs/46993922914/artifacts/15665258000) were inspected with synthetic day/night data at 1472×1048, 1024×600 and 800×480. [Candidate archive](https://github.com/ArrowSK/ha-ambient-display/actions/runs/46993922914/artifacts/15667056215). Foreground worst-case contrast for amber is 8.235:1. Actual Cast receiver and user-side visual acceptance remain pending. A missing phase is shown as no data, not an invented lunar phase.

## Safety notice (0.9.4)
Manual Start only. Automatic casting is blocked at runtime, even for existing entries with saved opt-in. The manager closes before platform unload. A receiver app already launched by native Cast may remain active independently; removal does not guarantee its termination, and in-flight native commands cannot be recalled. Use receiver controls or Google Home to stop an existing Cast session. Do not stop unrelated playback. If a new Cast starts after removal and HA restart, inspect HA activity/traces and other Cast senders; source is not established by this report. Auto recovery remains unavailable until deliberate exit, ownership and physical coexistence are qualified.
