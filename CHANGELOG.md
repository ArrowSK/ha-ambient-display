# Changelog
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
