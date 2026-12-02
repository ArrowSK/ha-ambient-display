# Controlled beta installation

**Status: 0.9.0 release candidate, not a qualified release.** Use an isolated test instance. No verified physical receiver compatibility yet.

## Prerequisites
- HA Core 2026.8.1 is the automated API test target; storage-mode Lovelace resources.
- Native Google Cast integration with a discovered screen, reachable trusted HTTPS HA URL and certificate. Confirm native Cast works first. Do not bypass authentication, disable TLS or open router ports for this test.
- Backup and a recovery path. Keep automatic casting, messages and touch controls disabled initially.

## Candidate installation
The default branch contains the installable 0.9.0 RC for controlled testing; physical qualification remains pending. Use the verified [v0.9.0 release-candidate artifact and SHA-256 checksum](https://github.com/ArrowSK/ha-ambient-display/actions/runs/46935389872/artifacts/15635704029) from revision `3348b70`. CI artifacts expire; these are not permanent release assets. The previous v0.8.0 archive is available for rollback: https://github.com/ArrowSK/ha-ambient-display/actions/runs/46932874350/artifacts/15636585479 . Unpack the artifact, then verify the inner ZIP against its checksum. For manual installation extract only the `ambient_display` directory under `custom_components` into the test HA configuration's `custom_components` directory. Do not copy the repository root or overwrite unrelated files. Restart HA. In Settings → Devices & services → Add integration, select Ambient Display.

Select one screen, choose optional native weather and lux sensors, then personalize the profile and language. Open Ambient Display in the sidebar. Verify the preview first. Press the corresponding Start button only when the screen is idle. Stop using native receiver controls. Verify both displays separately before enabling automatic casting. Add a non-critical test light group before enabling touch controls. Test messages without confidential content.

## Marketplace / HACS custom installation
HA 2026.11+: Settings → Marketplace → Add from a GitHub link → `https://github.com/ArrowSK/ha-ambient-display` → Integration (not Dashboard) → Add → Install. On earlier HA versions use HACS → Custom repositories → the same URL → Integration. Follow any restart prompt. With no GitHub release, the default branch supplies the candidate. This is not a catalog listing or stable release; actual Marketplace installation remains to be verified.

## Rollback
Disable automatic casting, exit the receiver using its own controls, remove the Ambient Display config entry, remove only its integration directory (or uninstall via HACS if installed there), and restart. Restore the backup if needed. Do not remove unrelated dashboard resources; a previously borrowed resource is intentionally preserved. If the integration prevents startup, use your normal HA recovery method and restore the backup. Do not edit .storage manually.

## Report results
Use the compatibility report template, one device at a time. Include HA version, device model and firmware if known, setup, preview, Cast, controls, language and reload outcomes. Review all diagnostic metadata before sharing; omit IP addresses, tokens, private URLs, names and messages.

## Current 0.9.2 UI candidate
Update from Marketplace as an Integration; restart HA and restart the Cast view to load the new frontend. In Configure, select the correct AQI scale for the sensor (OpenWeather uses 1–5); select Sun and Moon phase entities. Existing settings remain valid; display density defaults to automatic. v0.9.2 UI candidate (`588f75b`): all seven CI jobs passed, 74 distinct unit/adapter tests (17 Python, 23 JS, 34 HA adapter tests on each Core version), real HA lifecycle on 2026.8.1 and 2026.11.3, 384 responsive browser cases and ZIP integrity. Custom JS 59,657 raw / 18,095 gzip bytes. [CI](https://github.com/ArrowSK/ha-ambient-display/actions/runs/46992302802) · [Candidate archive](https://github.com/ArrowSK/ha-ambient-display/actions/runs/46992302802/artifacts/15666455144). Physical visual quality, actual receiver viewport strip, touch interaction and performance remain pending. Sun glyph labels distinguish daylight, civil twilight (0 to −6 degrees), and darker night presentation. This is a simplified visual state, not sunrise/sunset prediction.
