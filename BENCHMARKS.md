# Benchmarks
No Raspberry Pi or physical receiver measurements have been executed. Record baseline and active CPU, memory, transfer size, and observed clock responsiveness separately. Native HA frontend overhead must be included in receiver measurements. Targets are in REQUIREMENTS.md.

## v0.7.0 reproducible CI checks
- Gzip custom JS <=150,000 bytes (not total native HA frontend transfer).
- 1,000 irrelevant HA state updates must cause zero extra selected-content rebuilds in mock test.
- 100 renderer connect/disconnect cycles must leave zero active animation timers and visibility/motion listeners; this is a lifecycle proxy, not heap profiling.
- No new Python runtime requirements.

## Physical measurement protocol (not yet run)
Use the same HA version, hardware and integrations for both phases. Record an idle 30-minute baseline with integration unloaded and a 30-minute sample with two displays, first static then worst-case precipitation, native-only provider, then optional model provider separately. Sample HA Core process/container CPU and RSS using the same measurement method at 30-second intervals; report mean, p95 and incremental difference; repeat 3 times. Do not compare host CPU and process CPU without normalization. Measure receiver frame timing/compositor FPS with supported tooling, if unavailable report unknown. Record network transfer including native frontend, 72h recovery and 168h final soak. Do not share private logs. Targets: <=1 percentage point additional mean Core CPU, <=20 MB incremental RSS, <=30s supported-media recovery; actual values unknown.

### Observed CI results
Code commit `9cff467`, [CI run 46928458001](https://github.com/ArrowSK/ha-ambient-display/actions/runs/46928458001): 35,345 bytes raw, 11,173 bytes gzip (7.45% of 150,000-byte budget); 1,000 irrelevant updates and 100 renderer reconnect cycles passed their assertions. 61 unit/adapter tests and headless Chrome smoke passed. These do not measure heap retention, physical FPS or Pi CPU/RSS.

## v0.8.0 CI
Code revision `6879e5d`: 43,686 raw bytes and 13,810 gzip bytes for the custom frontend (9.21% of 150,000-byte budget); 65 automated tests, headless Chrome and ZIP integrity/upload passed. [CI run](https://github.com/ArrowSK/ha-ambient-display/actions/runs/46931418526). Physical CPU/RSS and frame-rate measurements remain pending.

Typography refinement `678c177`: custom JS 47,939 raw / 15,011 gzip bytes. 384 real browser layout cases, 68 automated tests, package integrity passed. Physical performance remains unknown.
