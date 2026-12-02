# Compatibility
| Device / environment | Status |
|---|---|
| HA Core 2026.8.1 | Source APIs inspected; runtime not yet verified |
| Lenovo Smart Display 10 | Planned physical test; not yet verified |
| Google Nest Hub | Planned physical test; not yet verified |
| Raspberry Pi 4 | Planned performance test; not yet measured |

Requires storage-mode Lovelace resources and native Cast HTTPS reachability. Native Google idle mode cannot be permanently replaced through Cast. Actual Cast behavior varies by firmware.

v0.2.0: environmental engine and modelled provider are development-only until live HA and hardware tests pass. No verified live-provider test yet. Native source units and scale depend on the selected integration.

 v0.3.0: Canvas renderer requires a working Canvas 2D context; CSS sky remains fallback if rendering fails. Older Lenovo and Nest Hub rendering, actual frame rate and reduced-motion behavior are unverified.

v0.4.0 session behavior remains unverified on physical devices; native Cast reports app identity but not dashboard ownership or all voice/timer activity. No zero-interruption claim until observed testing.

v0.5.0: independent profile views and browser controls require actual native Cast touch and frontend service-call support. Physical receiver interaction remains unverified.

v0.7.0: hardening tested against target HA API in CI; full HA instance and physical Cast compatibility remain pending.
