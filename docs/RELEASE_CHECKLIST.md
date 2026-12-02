# Release qualification — 0.9.0

This checklist distinguishes automated software tests from physical qualification. All inherited checkpoint issues #2, #4, #6, #8, #10, #12, #14 and #16 remain traceable. No physical compatibility claim until observed.

## Software
- [x] Unit, HA API, Chrome layout (384 cases), locale and contrast tests.
- [x] Isolated running HA Core with synthetic Cast registry, real configuration flow, message, reload and removal. No real device calls.
- [x] Official hassfest and HACS checks passed, no ignored checks. Actual Marketplace/HACS install still pending; default branch now contains the candidate for controlled testing.
- [x] Archive integrity and checksum; clean source install and removal tested on isolated HA.
- [ ] Actual previous-package upgrade/rollback and options wizard verification.
- [ ] Independent review of auth boundaries, host dependencies, disclosure and diagnostics.

## First physical test (manual, not automated)
Back up HA. Use an isolated instance if possible; otherwise explicitly approve a controlled production change. Confirm native Cast works with a trusted HTTPS URL. Begin with one display; disable auto, messages and touch. Verify setup, preview, manual Cast, actual screen size, viewing distance, brightness adaptation and languages. Enable a non-critical test light group; test state feedback and permission failures. Repeat on the second display. Never expose locks, alarms or safety-critical switches. Do not force stop other applications.

## Stability and performance
Measure same HA workload baseline/active per BENCHMARKS.md. Record CPU/RSS and recovery latency, actual visual quality and touch. Verify playback, voice, timers, network outage and restart coexistence. 72-hour recovery check, 168-hour final soak, zero unresolved high/critical defects. Record unknown where instrumentation is unavailable.

## Distribution
Default branch promotion enables custom-link installation for controlled physical tests. Create an immutable prerelease after initial physical checks; verify actual Marketplace/HACS installation. Only after full qualification: stable 1.0.0, accurate compatibility matrix, release notes, HACS catalog submission. Never claim catalog approval in advance.

## Rollback
Disable automatic Cast, exit using native receiver controls, remove integration entry and verify owned panel/resource/actions disappear; preserve borrowed resources. Uninstall only its directory or revert to previous known-good package and restart. Restore a backup if required. Config schema remains version 1; newly added optional settings default safely. Do not modify .storage directly.

## Evidence
Runtime/package revision `3348b70` passed [all five CI jobs](https://github.com/ArrowSK/ha-ambient-display/actions/runs/46935389872) and [both official distribution checks](https://github.com/ArrowSK/ha-ambient-display/actions/runs/46935389895), 71 automated unit/adapter tests (17 Python, 22 JS, 32 HA API), 384 responsive browser cases and the isolated Core 2026.8.1 lifecycle. [Candidate archive + checksum](https://github.com/ArrowSK/ha-ambient-display/actions/runs/46935389872/artifacts/15635704029), expires 2 March 2027. Later test-only commit `b0b9e8f` also passed live HA, browser and distribution checks; its HA adapter job encountered a GHCR image download EOF before tests and was retried. The distributable code is unchanged by that test-only commit. Test harness emits a temporary-directory cleanup warning, not an integration runtime failure. Physical device compatibility, actual prior-version upgrade/rollback, options-flow qualification, independent audit and hardware benchmarks remain pending.
