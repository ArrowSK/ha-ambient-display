<p align="center">
  <img src="docs/branding/logo.svg" width="124" alt="Ambient Display logo">
</p>
<h1 align="center">Ambient Display</h1>
<p align="center"><strong>Weather-aware ambient screens for Home Assistant</strong></p>
<p align="center">
  <a href="https://github.com/ArrowSK/ha-ambient-display/pull/15"><img alt="Beta candidate" src="https://img.shields.io/badge/development-v0.8.0%20beta%20candidate-orange"></a>
  <a href="https://github.com/ArrowSK/ha-ambient-display/actions/workflows/ci.yml?query=branch%3Adevelop%2Fv0.8.0"><img alt="Development branch CI" src="https://github.com/ArrowSK/ha-ambient-display/actions/workflows/ci.yml/badge.svg?branch=develop%2Fv0.8.0"></a>
  <a href="https://github.com/ArrowSK/ha-ambient-display/blob/main/LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-3b82a0"></a>
  <a href="https://hacs.xyz/"><img alt="HACS custom repository planned" src="https://img.shields.io/badge/HACS-custom%20repo%20planned-41BDF5"></a>
  <a href="https://github.com/ArrowSK/ha-ambient-display/issues/16"><img alt="Hardware validation pending" src="https://img.shields.io/badge/hardware-validation%20pending-lightgrey"></a>
</p>
<p align="center">
  <a href="#features">Features</a> · <a href="#installation">Installation</a> · <a href="#configuration">Configuration</a> · <a href="#compatibility">Compatibility</a> · <a href="#development">Development</a>
</p>

![Illustrative day and night ambient display concepts](docs/branding/preview.svg)

*Illustrative design concept with simulated readings, not a screenshot or claim of device compatibility.*

> [!IMPORTANT]
> Active development; no published release or verified physical-device compatibility yet. The default branch is a project landing page, not an installable integration. The current development code is on [develop/v0.8.0](https://github.com/ArrowSK/ha-ambient-display/tree/develop/v0.8.0). Do not install on production HA until the relevant release gates are complete.

Ambient Display turns compatible Google Cast screens into weather-aware clocks using Home Assistant's existing entities and a locally rendered background. No server-side graphics, mandatory paid API or extra runtime package.

## Features
- Discover native Cast devices by name; no manual IP entry.
- Large clock, weather, optional AQI, humidity, wind and Sun/Moon information.
- Procedural rain, snow, fog, cloud, storm and clear-sky scenes, plus independent room-light-aware background darkness.
- Automatic, low and static graphics modes with reduced-motion support.
- Experimental opt-in automatic idle casting, pause/resume, schedules, presence and activity inhibitors.
- Individual display profiles, room lux and weather, clock styles, widget visibility and configurable darkness.
- Optional corner touch icons for a room light group, fan, switch or input boolean, with state feedback.
- Additional read-only sensor widgets, explicit weather-warning sources and optional temporary automation messages.
- Native-first environmental data; optional modelled Open-Meteo AQI only on explicit opt-in.

## Languages

[English · Magyar · Русский · Українська](https://github.com/ArrowSK/ha-ambient-display/blob/develop/v0.8.0/docs/LANGUAGES.md). Setup follows HA's language; each screen can select its own language. Translated weather, AQI, astronomy and control feedback. User entity names and automation messages are preserved as supplied. Native-speaker review remains pending.

## Installation
HACS custom integration packaging is implemented on the development branch. No release has been published and default HACS catalog listing has not been requested or approved. A beta-candidate archive is built by CI after successful validation. Installation is intended to be UI-first: HACS custom repository (Integration) → download a qualified version → restart HA → Settings → Devices & services → Add integration. Development testers can consult the [controlled beta installation guide](https://github.com/ArrowSK/ha-ambient-display/blob/develop/v0.8.0/docs/BETA.md) and [troubleshooting guide](https://github.com/ArrowSK/ha-ambient-display/blob/develop/v0.8.0/docs/TROUBLESHOOTING.md). The default branch is not yet installable via HACS; use a test instance and candidate archive only.

Requirements: native Google Cast, a reachable trusted HTTPS HA URL, storage-mode Lovelace resources and a supported HA version. Core 2026.8.1 is the first automated API test target, not a verified physical deployment.

## Configuration
Select displays and existing weather/environmental sensors, then personalize each display in the profile wizard. Set room illumination, clock style, layout and widget visibility independently. Enable up to four selected touch controls on trusted displays; select an existing HA light group to control all room lights together. Controls operate real entities even in the profile preview. Native Cast uses HA's own potentially privileged system user; do not expose security or safety-critical devices. Physical touchscreen behavior is not yet verified. Automatic casting is off by default. Configure a shared local-time window, optional presence and explicit activity inhibitors, then use each display's Auto switch. Pause and schedule exit prevent future launches; they do not stop existing applications. Native Cast does not expose dashboard ownership or all Assistant/timer activity. Never bypass authentication to make casting work.


Select up to six additional sensor widgets and three active binary warning sources per profile. Optionally enable temporary plain-text messages via native HA actions. Messages expire automatically, never wake a display or interrupt media, and are not a confidential delivery channel.

## Security and performance
Aggregate-only diagnostics, conservative resource ownership and lifecycle protections. The v0.8.0 custom frontend measured 13,810 gzip bytes in CI (excluding native HA frontend). The v0.7.0 hardening checkpoint passed 61 automated tests and a headless browser smoke test. Read the [security review](https://github.com/ArrowSK/ha-ambient-display/blob/develop/v0.8.0/SECURITY_REVIEW.md) and [benchmark protocol](https://github.com/ArrowSK/ha-ambient-display/blob/develop/v0.8.0/BENCHMARKS.md). Independent security review and physical resource measurements are pending.

## Compatibility
| Device / environment | Evidence |
| --- | --- |
| HA Core 2026.8.1 | Automated API smoke tests |
| Chrome | Automated Canvas rendering smoke tests |
| Lenovo Smart Display 10 | Physical validation pending |
| Google Nest Hub | Physical validation pending |
| Raspberry Pi 4 | Resource measurements pending |

No claim of native Google Ambient Mode replacement, continuous display availability, measured FPS or zero interruptions. Native Cast still loads the HA frontend. No physical backlight changes.

## Development
| Milestone | Code checkpoint | Release qualification |
| --- | --- | --- |
| [0.1.0 Core](https://github.com/ArrowSK/ha-ambient-display/pull/1) | Implemented | [Pending](https://github.com/ArrowSK/ha-ambient-display/issues/2) |
| [0.2.0 Environment](https://github.com/ArrowSK/ha-ambient-display/pull/3) | Implemented | [Pending](https://github.com/ArrowSK/ha-ambient-display/issues/4) |
| [0.3.0 Rendering](https://github.com/ArrowSK/ha-ambient-display/pull/5) | Implemented | [Pending](https://github.com/ArrowSK/ha-ambient-display/issues/6) |
| [0.4.0 Sessions](https://github.com/ArrowSK/ha-ambient-display/pull/7) | Implemented | [Pending](https://github.com/ArrowSK/ha-ambient-display/issues/8) |
| [0.5.0 Profiles and touch controls](https://github.com/ArrowSK/ha-ambient-display/pull/9) | Implemented; [CI passed](https://github.com/ArrowSK/ha-ambient-display/actions/runs/46925456821) | [Pending](https://github.com/ArrowSK/ha-ambient-display/issues/10) |
| [0.6.0 Widgets and messages](https://github.com/ArrowSK/ha-ambient-display/pull/11) | Implemented; [CI passed](https://github.com/ArrowSK/ha-ambient-display/actions/runs/46926859523) | [Pending](https://github.com/ArrowSK/ha-ambient-display/issues/12) |
| [0.7.0 Hardening](https://github.com/ArrowSK/ha-ambient-display/pull/13) | Implemented; [CI passed](https://github.com/ArrowSK/ha-ambient-display/actions/runs/46928458001) | [Pending](https://github.com/ArrowSK/ha-ambient-display/issues/14) |
| [0.8.0 Community beta candidate](https://github.com/ArrowSK/ha-ambient-display/pull/15) | Implemented; [CI](https://github.com/ArrowSK/ha-ambient-display/actions/runs/46931418526) | [Pending](https://github.com/ArrowSK/ha-ambient-display/issues/16) |
| 0.9.0–1.0.0 | Planned | Pending |

[Roadmap](https://github.com/ArrowSK/ha-ambient-display/blob/develop/v0.8.0/ROADMAP.md) · [Architecture](https://github.com/ArrowSK/ha-ambient-display/blob/develop/v0.8.0/ARCHITECTURE.md) · [Testing](https://github.com/ArrowSK/ha-ambient-display/blob/develop/v0.8.0/TESTING.md) · [Troubleshooting and issues](https://github.com/ArrowSK/ha-ambient-display/issues) · [Security](https://github.com/ArrowSK/ha-ambient-display/blob/develop/v0.8.0/SECURITY.md) · [Contributing](https://github.com/ArrowSK/ha-ambient-display/blob/develop/v0.8.0/CONTRIBUTING.md)

MIT licensed. Original branding and procedural graphics. No developer telemetry.
