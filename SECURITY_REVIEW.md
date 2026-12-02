# v0.7.0 security and reliability review

Scope: first-party integration code inherited through v0.6.0, native HA 2026.8.1 adapter contracts, configuration, local frontend and CI. This is a source review and controlled regression testing, not an independent penetration test or full HA/dependency vulnerability audit.

| Finding | Severity estimate | Treatment |
|---|---|---|
| Matching pre-existing Lovelace module resource adopted and deleted on unload | Medium (configuration integrity) | Borrow without deletion; regression test |
| Stale cancelled Cast timer clears current timer handle | Medium (duplicate scheduling risk) | Check generation before clearing handle; regression test |
| Existing message action names could be overwritten | Medium (service integrity) | Reject collision before registration |
| Touch buttons may appear usable after HA disconnect | Low–medium (misleading state/operation) | Disable when disconnected, recheck at dispatch |
| All incoming HA updates rebuild selected environmental presentation | Low (performance) | Bounded selected-state fingerprint; minute tick still checks freshness |
| Native Cast system user has broad privileges; physical screen access can operate configured entities | Material residual risk | Explicit opt-in, restricted domains, no security-critical controls; no claim of per-profile auth |
| Cast reports may omit media/Assistant/timer activity and dashboard identity | Material residual risk | No forced stops, stable idle dwell, inhibitors, bounded retries; physical tests needed |
| Optional model provider sends rounded location | Privacy tradeoff | Off by default, disclosed opt-in, HTTPS, no redirect |
| Temporary messages may be retained by other integrations or logs | Privacy tradeoff | No confidential messages; bounded expiry and unrecorded attrs; live recorder behavior pending |

Native HA authentication is unchanged. No custom privileged websocket or HTTP endpoint; static JS only. Message actions use native admin wrapper (system-context HA automations remain permitted). No arbitrary service forwarding. User-configured switch domains can include unsafe devices; avoid exposing them. Only fixed SVG markup enters innerHTML; runtime entity values and messages use textContent. No mandatory external runtime packages; HA/aiohttp and Cast dependencies belong to the host. A complete software composition/CVE scan of the host and independent review remain release gates. Severity is a qualitative assessment, not measured exploit probability.

Known limitation: borrowed or crash-leftover resource remains in Lovelace until its owner/admin removes it; this is intentional to preserve existing configuration.

Validation: [CI run 46928458001](https://github.com/ArrowSK/ha-ambient-display/actions/runs/46928458001), code commit `9cff467`. 14 Python, 19 JS and 28 HA adapter tests passed, including the actual HA admin wrapper's rejection of a non-admin caller, plus Chrome smoke. Real HA authorization and independent security testing still pending.
