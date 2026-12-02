# Testing
Run `python -m unittest discover -s tests -v`, `python -m compileall -q custom_components`, `node --check custom_components/ambient_display/frontend/clock.js` and `node --test tests/frontend/clock.test.cjs`. CI validates metadata and these tests. A second job runs adapter smoke tests inside the upstream HA Core 2026.8.1 container, with simulated registry and dashboard objects. This Docker image is for development CI only, not a runtime dependency. Neither unit tests nor smoke tests constitute physical-device or complete running-HA integration tests.

## Physical checkpoint (not yet run)
1. Record HA version, display model/firmware, resource mode, Cast reachability (without URL secrets).
2. Backup test instance, install build, select both display devices. Confirm speakers are excluded and no IP was needed.
3. Open isolated preview; verify timezone, minute rollover and optional weather; vary lux and confirm only background intensity changes. Verify missing values are safe.
4. Start one idle display at a time; visually verify render and record actual time to render. Repeat on each model. Try while playing media; confirm rejection and uninterrupted playback. Native voice/alarm activity may not be visible to HA: test separately.
5. Rename a Cast entity, then verify correct target resolution. Reload options; remove integration; confirm own resource/panel removed and other dashboards unchanged. Restart after removal.
6. Collect 15-minute baseline and 15-minute active measurements under equivalent workload; record CPU, memory, JS performance if observable. Do not publish private diagnostics.
7. Record results in COMPATIBILITY and BENCHMARKS; leave release gate open for any unexecuted or failed criterion.

## v0.2.0
Verify unique-source suggestions, ambiguous choices, clearing optional fields, old configurations, AQI scale, PM units, stale/unavailable readings, lunar phase versus angles, and unchanged clock/background on both devices. These physical tests remain pending.

In a test instance with explicit location-sharing consent, enable the optional modelled provider without native AQI. Verify one shared sensor and model attribution, current UTC time and one hourly fetch. Simulate API failures and invalid units/time; unavailable must not show zero. Disable or select native AQI and verify no new requests. Test sensor disable and reload. Record resource use separately with provider disabled and enabled.

## v0.3.0
Run node --test tests/frontend/*.test.cjs. Renderer unit tests use simulated canvas and timer objects; browser-smoke.html additionally checks actual Canvas pixels and lifecycle in headless Chrome in CI. Neither test proves embedded display performance. On both reference displays, verify every HA weather condition, clear/day/night/twilight transitions, valid/invalid Sun and Moon inputs, phase shape, contrast at 0/500 lux, no distracting lightning, low/static/reduced-motion, hide/disconnect/reconnect and memory/frame rate over 30 minutes. Use synthetic values or a test instance, not production weather entity changes. Compare resource use against v0.2.0.

## v0.4.0
Test automatic off by default, explicit enable, per-display pause/restore, schedule including overnight, presence unavailable/off, active timers/groups, off-device opt-in, renamed target, native HA dashboard protection, duplicate dispatch prevention, bounded retries, unload cancellation. Physical: on each display, record actual receiver recovery after music/video/Assistant/timer activity, verify unrelated apps remain untouched, and record 72 hours of operation, including HA/network restarts. Schedule/pause must prevent future starts, not stop currently running apps. Never assume a native service response proves visible rendering.

## v0.5.0
Check initial setup and options flow for two devices; clearing room sensors, inherited defaults, removing a display, rename and stable view routing. Preview both profile tabs, verify room lux, different styles and visibility, controls disabled by default, maximum four, supported domains only. On trusted test displays, tap a test light group and confirm real on/off feedback; unavailable and permission-denied states must not imply success. Verify duplicate taps, reconfiguration and disconnect, other room unaffected. Check 1024×600 and 800×480 with four controls, 12/24-hour locale, dark room contrast, and actual touch support in native Cast. No real device action in CI.

## v0.6.0
Check widget selection, limits, units, unavailable/stale values and explicit binary warning on/off/unknown. Enable messages on one profile only, verify show/clear service schema, non-admin denial, wrong/disabled target rejection, replacement, expiry, reload and removal. Confirm plain text, no arbitrary action forwarding, no wake or Cast dispatch, and that other profile does not show message. Verify HA recorder exclusion of message attributes and privacy caveats; do not use confidential test messages. Test 800×480 with maximum widgets and warning/message content and measure on physical displays.

v0.7.0: confirm borrowed resource survives unload, old timer cannot clear new timer, actions cannot replace an existing service, native admin wrapper denies non-admin, diagnostics contain no personal identifiers or content, disconnected touch controls are disabled, unrelated state updates do not rebuild, and 100 renderer reconnect cycles release timers/listeners. Run physical benchmark protocol in BENCHMARKS.md; CI is not evidence of hardware resource consumption.

v0.8.0: verify all locale keys and placeholders, selector options, date/time and localized weather/AQI/astronomy/control feedback; use each language in running HA and Cast. Verify clean install, configuration reload, removal and upgrade on isolated HA. Check the CI package archive includes every runtime file. Obtain independent language review and beta feedback; record device model, HA version and results without private data.

Moon pictogram regression: verify all eight phase symbols, compact localized labels, valid phase without position, unavailable/stale phase hiding, astronomy visibility toggle, and independence from background opacity. Physical size and visibility on reference receivers remain pending.

Typography: test all approved palette colours against worst-case white background composited with 82% black, minimum 7:1 text contrast target; responsive viewport testing and physical viewing distance checks. Fonts are local system stacks, not remote downloads. This is not a full WCAG conformance audit.

Responsive qualification uses real Chrome iframe viewports at 1024×600, 800×480, 640×360 and 360×640 CSS pixels; four locales, four local font stacks, 12/24-hour formats and three alignments, with six widgets, four controls, a warning and a long message. It checks bounds, minimum text sizes, scroll reachability and 44px touch targets. These are browser geometry checks, not physical receiver measurements or aesthetic certification. W3C reference: https://www.w3.org/TR/WCAG22/ (SC 1.4.3, 1.4.6, 2.5.5).

Observed results at `678c177`: [CI run 46932874350](https://github.com/ArrowSK/ha-ambient-display/actions/runs/46932874350) all four jobs pass; 17 Python, 22 JS, 29 HA adapter tests (68 total). Strict browser result contains 384 passing layout cases: 1024×600 clock 163.84px/details 21.504px; 800×480 120px/16.8px; 640×360 90px/16px; 360×640 43.2px/16px (classic clock). All six palette entries independently tested: 10.62–13.58:1 worst-case composited contrast; amber exercised in all responsive cases. Warning text 7.66:1 and urgent text 10.32:1 by colour calculation. Browser geometry and contrast only, not hardware viewing distance or full accessibility conformance.

## v0.9.0 qualification
Isolated HA runtime script boots actual Core 2026.8.1 with temporary configuration and synthetic registry-only display; exercises config flow, native setup, messages, reload and removal. No receiver calls or AQI network opt-in. Failure-injection tests cover setup cleanup and unknown restored auto state. Official distribution checks run separately without ignores. Full physical gate remains open.
