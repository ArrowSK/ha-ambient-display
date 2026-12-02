# Controlled beta installation

**Status: 0.9.0 release candidate, not a qualified release.** Use an isolated test instance. No verified physical receiver compatibility yet.

## Prerequisites
- HA Core 2026.8.1 is the automated API test target; storage-mode Lovelace resources.
- Native Google Cast integration with a discovered screen, reachable trusted HTTPS HA URL and certificate. Confirm native Cast works first. Do not bypass authentication, disable TLS or open router ports for this test.
- Backup and a recovery path. Keep automatic casting, messages and touch controls disabled initially.

## Candidate installation
The default branch remains a documentation landing page until initial physical validation. Do not add it to HACS yet. Use the verified [v0.9.0 release-candidate artifact and SHA-256 checksum](https://github.com/ArrowSK/ha-ambient-display/actions/runs/46935389872/artifacts/15635704029) from revision `3348b70`. CI artifacts expire; these are not permanent release assets. The previous v0.8.0 archive is available for rollback: https://github.com/ArrowSK/ha-ambient-display/actions/runs/46932874350/artifacts/15636585479 . Unpack the artifact, then verify the inner ZIP against its checksum. For manual installation extract only the `ambient_display` directory under `custom_components` into the test HA configuration's `custom_components` directory. Do not copy the repository root or overwrite unrelated files. Restart HA. In Settings → Devices & services → Add integration, select Ambient Display.

Select one screen, choose optional native weather and lux sensors, then personalize the profile and language. Open Ambient Display in the sidebar. Verify the preview first. Press the corresponding Start button only when the screen is idle. Stop using native receiver controls. Verify both displays separately before enabling automatic casting. Add a non-critical test light group before enabling touch controls. Test messages without confidential content.

## HACS (after a qualified distribution revision)
HACS → Custom repositories → repository URL `https://github.com/ArrowSK/ha-ambient-display` → Integration. Select a qualified version, download and restart. This is not a default HACS catalog listing. No release has been published by this candidate.

## Rollback
Disable automatic casting, exit the receiver using its own controls, remove the Ambient Display config entry, remove only its integration directory (or uninstall via HACS if installed there), and restart. Restore the backup if needed. Do not remove unrelated dashboard resources; a previously borrowed resource is intentionally preserved. If the integration prevents startup, use your normal HA recovery method and restore the backup. Do not edit .storage manually.

## Report results
Use the compatibility report template, one device at a time. Include HA version, device model and firmware if known, setup, preview, Cast, controls, language and reload outcomes. Review all diagnostic metadata before sharing; omit IP addresses, tokens, private URLs, names and messages.
