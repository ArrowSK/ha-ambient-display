# Release qualification — 0.9.0

This checklist distinguishes automated software tests from physical qualification. All inherited checkpoint issues #2, #4, #6, #8, #10, #12, #14 and #16 remain traceable. No physical compatibility claim until observed.

## Software
- [ ] Unit, HA API, Chrome layout (384 cases), locale and contrast tests.
- [ ] Isolated running HA Core with synthetic Cast registry, real configuration flow, message, reload and removal. No real device calls.
- [ ] Official hassfest and HACS checks, no ignored checks. Default branch currently documentation only; HACS may require publication of a distribution revision.
- [ ] Archive integrity and checksum. Confirm clean install and rollback on isolated HA.
- [ ] Independent review of auth boundaries, host dependencies, disclosure and diagnostics.

## First physical test (manual, not automated)
Back up HA. Use an isolated instance if possible; otherwise explicitly approve a controlled production change. Confirm native Cast works with a trusted HTTPS URL. Begin with one display; disable auto, messages and touch. Verify setup, preview, manual Cast, actual screen size, viewing distance, brightness adaptation and languages. Enable a non-critical test light group; test state feedback and permission failures. Repeat on the second display. Never expose locks, alarms or safety-critical switches. Do not force stop other applications.

## Stability and performance
Measure same HA workload baseline/active per BENCHMARKS.md. Record CPU/RSS and recovery latency, actual visual quality and touch. Verify playback, voice, timers, network outage and restart coexistence. 72-hour recovery check, 168-hour final soak, zero unresolved high/critical defects. Record unknown where instrumentation is unavailable.

## Distribution
Only after initial running-HA and physical checks: merge consolidated PR, create prerelease with immutable artifact and checksum, test HACS custom install. Only after full qualification: stable 1.0.0, accurate compatibility matrix, release notes, HACS catalog submission. Never claim catalog approval in advance.

## Rollback
Disable automatic Cast, exit using native receiver controls, remove integration entry and verify owned panel/resource/actions disappear; preserve borrowed resources. Uninstall only its directory or revert to previous known-good package and restart. Restore a backup if required. Config schema remains version 1; newly added optional settings default safely. Do not modify .storage directly.
