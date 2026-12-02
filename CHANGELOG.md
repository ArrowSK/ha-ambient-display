# Changelog
## 0.9.4 (safety RC)
- Disable automatic casting at runtime, including saved opt-ins; no retry or unsolicited launch.
- Close manager before entity/platform unload; do not restore automatic opt-in on restart.
- Retain manual Start and inhibitors; communicate receiver-side session persistence.
- Add cancellation, failed-unload and legacy configuration regression coverage.

## 0.9.3 (visual correction candidate)
- Correct metric column collapse and spacing; increase expanded clock scale.
- Adapt contrast protection to scene opacity instead of double-dimming, preserve 7:1 palette target.
- Show AQI scale explicitly and indicate missing Moon data without inventing phase.
- Produce real browser screenshots as CI evidence.

## 0.9.2 (RC UI refinement)
- Integrated contrast-safe background, larger clock, structured glance values and separate details.
- Visual solar horizon state and all eight lunar phase pictograms with localized labels on main view.
- Explicit OpenWeather 1–5 AQI scale option and health category; unknown scales remain unclassified.
- Responsive density, soft cloud gradients and weather icons; hardware visual acceptance pending.

## 0.9.1 (RC hotfix)
- Add native Controls dashboard tab with all-displays and per-display automatic casting switches, and manual Start buttons.
- Ignore malformed options attributes during environmental discovery.
- Test supported HA 2026.8.1 and Marketplace-era 2026.11.3 Core in CI.

## 0.9.0 (release candidate, unreleased)
- Consolidate all prior development and public documentation history.
- Preserve owned-resource cleanup on setup errors and avoid resuming automatic casting after unknown restored state.
- Add isolated real HA lifecycle qualification, official distribution checks and release checklist.
- No new features or runtime dependencies; physical and publication gates remain pending.

## 0.8.0 (beta candidate, unreleased)
- Responsive readable typography, locally available font families, restricted accessible colour palette, protected text background and scrollable secondary details.
- Eight local SVG lunar phase pictograms with compact localized labels; no position sensors required. Conventional northern-hemisphere symbols, not exact apparent orientation.
- English, Hungarian, Russian and Ukrainian setup, selectors, action descriptions and display text.
- Per-display language preference, English fallback for unsupported interface languages.
- Beta package, brand PNG, installation and troubleshooting guides, structured feedback.
- No new runtime dependencies; hardware and independent beta testing pending.

## 0.7.0 (development, unreleased)
- Protect pre-existing Lovelace resources and message actions; correct stale Cast timer generation handling.
- Disable touch controls when disconnected, tolerate missing environmental attributes.
- Skip unrelated HA state updates; add aggregate-only diagnostics.
- Add compressed asset budget, admin wrapper and lifecycle tests; document review findings and physical benchmark protocol.

## 0.6.0 (development, unreleased)
- Per-display read-only sensor widgets and explicit binary warning sources.
- Opt-in transient messages with bounded expiry and native admin-only show/clear actions.
- Plain-text rendering and no receiver wake or media interruption.
- Expanded widget, warning, service and browser regression coverage. Live HA and hardware qualification pending.

## 0.5.0 (development, unreleased)
- Independent per-display UI profiles and stable Cast view paths; shared legacy view retained.
- Room-specific illumination and optional weather, 12/24-hour clock, three styles, alignment, independent widget visibility and darkness curve parameters.
- Opt-in corner touch controls for lights (including light groups), fans, switches and input booleans with real state feedback and native HA actions.
- Profile tabs provide browser preview; actual physical touch compatibility remains pending.

## 0.4.0 (development, unreleased)
- Opt-in event-driven idle casting and bounded recovery; per-display automatic pause/resume switch.
- Shared local-time schedule, optional presence and explicit activity inhibitors, conservative off-device protection.
- Recheck eligibility before dispatch, cancel pending work on pause/unload, preserve manual Cast guard.
- No active-app termination, no blind keepalive. Native HA Cast status does not establish dashboard ownership. Physical 72-hour validation pending.

## 0.3.0 (development, unreleased)
- Procedural sky and landscape with animated native weather conditions, day/twilight/night gradients and symbolic celestial projection.
- Independent background opacity retained; automatic, low and static modes; reduced-motion support and hidden/disconnected cleanup.
- Bounded-resolution local Canvas renderer, no new assets, dependencies, backend tasks or network requests.
- Added renderer mapping, projection, lifecycle and quality tests. Physical rendering and measured frame rate pending.

## 0.2.0 (development, unreleased)
- Native environmental source suggestions, AQI, PM2.5, PM10, Sun, Moon phase and optional lunar angles.
- Explicit AQI scales, unit-aware particulate display, weather humidity/wind, stale/missing data handling.
- Optional shared key-free Open-Meteo/CAMS modelled AQI, disabled by default; native AQI takes priority.
- Automated environmental mapping and frontend regression tests.
- No changes to native Cast transport or manual start policy. Pending running-HA, physical display and performance validation.

## 0.1.0 (development, unreleased)
- Native Cast manual start controls and stable registry discovery.
- UI config and options flow; isolated read-only clock preview.
- Optional weather and lux background intensity; no extra dependencies.
- Development policies, roadmap, basic automated checks and physical test protocol.
- Pending: HA runtime validation, physical receiver tests, resource measurements, release approval.
