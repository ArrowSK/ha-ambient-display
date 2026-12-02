# Testing
Run `python -m unittest discover -s tests -v`, `python -m compileall -q custom_components` and `node --check custom_components/ambient_display/frontend/clock.js`. CI validates metadata and these tests. Unit tests are not physical-device or HA integration tests.

## Physical checkpoint (not yet run)
1. Record HA version, display model/firmware, resource mode, Cast reachability (without URL secrets).
2. Backup test instance, install build, select both display devices. Confirm speakers are excluded and no IP was needed.
3. Open isolated preview; verify timezone, minute rollover and optional weather; vary lux and confirm only background intensity changes. Verify missing values are safe.
4. Start one idle display at a time; visually verify render and record actual time to render. Repeat on each model. Try while playing media; confirm rejection and uninterrupted playback. Native voice/alarm activity may not be visible to HA: test separately.
5. Rename a Cast entity, then verify correct target resolution. Reload options; remove integration; confirm own resource/panel removed and other dashboards unchanged. Restart after removal.
6. Collect 15-minute baseline and 15-minute active measurements under equivalent workload; record CPU, memory, JS performance if observable. Do not publish private diagnostics.
7. Record results in COMPATIBILITY and BENCHMARKS; leave release gate open for any unexecuted or failed criterion.
