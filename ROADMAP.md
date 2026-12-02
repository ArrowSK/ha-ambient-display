# Roadmap to v1.0.0

| Version | Scope | Exit checkpoint |
|---|---|---|
| 0.1.0 | Core, discovery, native Cast, clock, optional weather/lux | CI passes; both reference displays render clock without IP entry; secure setup and initial benchmarks |
| 0.2.0 | Environmental providers, AQI, sun/moon | Entity discovery and missing/stale/units tests; no mandatory API key |
| 0.3.0 | Procedural weather and celestial rendering | Both displays render smoothly with reduced-motion mode |
| 0.4.0 | Session lifecycle, controlled recovery, schedules | 72-hour test; no unwanted media interruption |
| 0.5.0 | Per-display profiles, configuration and preview | UI-only setup and independent settings |
| 0.6.0 | Widgets, warnings, controls and automation actions | Feature complete |
| 0.7.0 | Security and performance | Pi 4 resource budget and security review |
| 0.8.0 | Community beta | Independent installation and compatibility feedback |
| 0.9.0 | Release candidate | 168-hour stability, rollback, no critical/high issues |
| 1.0.0 | Stable release | All release gates; submit to applicable distribution catalog |

## v0.1.0 checkpoint
- [x] Development implementation written.
- [x] Initial compile, metadata and policy CI checks passed (commit cb25330).
- [x] Expanded v0.1.0 frontend and HA API smoke checks passed (b242bb9).
- [ ] Clean installation in HA and device selection verified.
- [ ] Lenovo Smart Display 10 renders preview through Cast.
- [ ] Google Nest Hub renders preview through Cast.
- [ ] Background responds to illuminance without changing foreground.
- [ ] Active media not interrupted in test.
- [ ] Unload/reload and dashboard collision tests in running HA.
- [ ] Raspberry Pi 4 baseline and incremental measurements recorded.
- [ ] Release approval/tag after verification.

## v0.2.0 checkpoint (stacked on unreleased v0.1.0)
- [x] Native environmental mapping, setup suggestions and UI controls implemented.
- [x] Unit/scale/freshness handling and astronomy text implemented.
- [x] Optional shared modelled AQI provider implemented with opt-in, attribution and native precedence.
- [x] Expanded CI passed on v0.2.0 (5b3193f, 23 tests).
- [ ] Running-HA setup, options reload, live sources and both displays verified.
- [ ] Optional model provider tested live with location-sharing consent; verify fetch and unload.
- [ ] Resource benchmark and all v0.1.0 physical release gates passed.
- [ ] Merge/tag after verification.

## v0.3.0 checkpoint (stacked on unreleased v0.2.0)
- [x] Procedural local sky, landscape and native weather condition mapping implemented.
- [x] Solar elevation palette, celestial projection, reduced-motion and adaptive quality implemented.
- [x] Independent sky opacity, foreground and environmental text preserved.
- [x] Expanded v0.3.0 CI passed (4517ef1, 33 tests plus browser smoke).
- [ ] Browser and physical display rendering, contrast, actual frame rate and resource use verified.
- [ ] Earlier physical release gates passed; merge/tag after verification.

## v0.4.0 checkpoint (stacked on unreleased v0.3.0)
- [x] Opt-in event-driven automatic idle casting, pause/resume, schedule, presence and inhibitors.
- [x] Bounded retry, stable identity resolution, shared dispatch guard and unload cancellation.
- [x] v0.4.0 CI passed (3d6e8ec, 42 tests plus browser smoke).
- [ ] Running-HA restart, options reload, manual controls, scheduling and recovery tested.
- [ ] Actual media/voice/timers/groups and 72-hour physical stability test passed.
- [ ] Earlier physical release gates passed; merge/tag after verification.

## v0.5.0 checkpoint (stacked on unreleased v0.4.0)
- [x] Stable per-display profiles and dedicated Cast views, UI configuration and safe shared defaults.
- [x] Per-room illumination, visual options, widget visibility and configurable touch controls.
- [x] v0.5.0 expanded CI passed (aec2edd, 45 tests plus browser smoke; run 46925456821).
- [ ] Running HA setup/options upgrade, per-display profile preview and live Cast routing verified.
- [ ] Touch controls, actual entity feedback and permission behavior verified on both displays.
- [ ] Inherited physical qualification and performance gates complete.

## v0.6.0 checkpoint (stacked on unreleased v0.5.0)
- [x] Per-profile read-only widgets and explicit binary warning sources.
- [x] Opt-in temporary messages, expiry, targeted admin-only actions and safe text rendering.
- [x] v0.6.0 expanded CI passed (d35506a, 52 tests plus browser smoke; run 46926859523).
- [ ] Running-HA setup, action selector, recorder/privacy behavior and live display validation.
- [ ] Feature-complete physical qualification and inherited release gates.

## v0.7.0 checkpoint (stacked on unreleased v0.6.0)
- [x] Review ownership, timer generation, message action registration and frontend data paths.
- [x] Correct pre-existing resource ownership and stale timer defects; add aggregate diagnostics and disconnected control protection.
- [x] Add selected-state update filtering, asset budget and lifecycle regressions.
- [x] v0.7.0 code CI passed (9cff467, 61 tests plus browser smoke; run 46928458001); custom JS 11,173 gzip bytes.
- [ ] Independent security review and full running-HA authorization/lifecycle verification.
- [ ] Actual Pi CPU/RAM, physical frame rate, recovery latency and soak benchmarks.
- [ ] Resolve high/critical findings and all inherited gates before stable release.

## v0.8.0 checkpoint (beta candidate)
- [x] English, Hungarian, Russian and Ukrainian setup, selector, action and display translations.
- [x] Per-profile language selection and local fallback.
- [x] Beta installation guide, troubleshooting, issue forms, packaging and brand asset.
- [x] v0.8.0 code CI passed (6879e5d, 65 tests, Chrome smoke, structural HACS checks and ZIP integrity/upload; run 46931418526).
- [ ] Official HACS distribution validation and installation on a qualified distribution revision.
- [ ] Initial real HA install and both reference display checks; independent beta feedback.
- [ ] Publish prerelease only after initial qualification; no production installation without consent.

## v0.9.0 release candidate
- [x] Consolidated candidate including all previous development commits and public main history.
- [x] Freeze feature scope; strengthen failure cleanup and conservative switch restoration.
- [x] Add full isolated HA lifecycle test, official HACS/hassfest workflows, release checklist and candidate package gate.
- [x] Expanded CI and isolated HA lifecycle passed on runtime/package revision `3348b70`.
- [x] Official HACS (10 checks) and hassfest passed without ignores on `3348b70`.
- [ ] Actual prior-version upgrade/rollback and options wizard on running HA; physical qualification remains open.
- [ ] Physical display validation, actual Pi benchmarks and independent security/language review.
- [ ] Seven-day soak and no unresolved high/critical issues; release approval.

Runtime/package revision `3348b70` passed [all five CI jobs](https://github.com/ArrowSK/ha-ambient-display/actions/runs/46935389872) and [both official distribution checks](https://github.com/ArrowSK/ha-ambient-display/actions/runs/46935389895), 71 automated unit/adapter tests (17 Python, 22 JS, 32 HA API), 384 responsive browser cases and the isolated Core 2026.8.1 lifecycle. [Candidate archive + checksum](https://github.com/ArrowSK/ha-ambient-display/actions/runs/46935389872/artifacts/15635704029), expires 2 March 2027. Later test-only commit `b0b9e8f` also passed live HA, browser and distribution checks; its HA adapter job encountered a GHCR image download EOF before tests and was retried. The distributable code is unchanged by that test-only commit. Test harness emits a temporary-directory cleanup warning, not an integration runtime failure. Physical device compatibility, actual prior-version upgrade/rollback, options-flow qualification, independent audit and hardware benchmarks remain pending.

Default-branch distribution fix: promote the automated-validated 0.9.0 RC to `main` to enable controlled Marketplace custom-link installation as an Integration. This changes distribution readiness only, not hardware qualification or stable release status.
