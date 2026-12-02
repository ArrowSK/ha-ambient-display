# Troubleshooting

| Symptom | Check |
|---|---|
| Integration missing after copying | Directory must be custom_components/ambient_display, manifest present; restart and inspect HA logs. |
| No display found | Confirm native Google Cast discovers a video-capable device; disabled entities and identified speakers are excluded. |
| Cast refuses to start | Check native Cast service, device idle state, explicit inhibitors and valid reachable HTTPS HA URL. |
| Preview works but receiver blank | Native Cast transport/receiver compatibility is not established by preview. Test a normal HA view first. Never bypass TLS or authentication. |
| Cannot register dashboard | Check storage-mode Lovelace resources and path/resource collision. Preserve existing dashboards. |
| Auto does not start | Global opt-in, per-display Auto switch, schedule, presence, inhibitors and idle state. Retries are bounded. Native HA Cast app is treated as occupied. |
| Background too bright | Select room lux sensor and check opacity bounds; this does not change screen hardware brightness. |
| Touch unavailable | Enable only trusted profile controls, verify entity availability and native user permissions; physical touch may not be supported. |
| Missing readings | Check selected entity, reported state, timestamps, documented units and AQI scale. |
| Wrong language | HA user language controls setup; profile language controls display. Unsupported labels fall back to English; user content is not translated. |
| No message | Opt in per profile, use admin/system-context action, correct selected Cast target, active profile and valid duration. No wake or recast. |

Download integration diagnostics when reporting, review the full file, redact metadata. See SECURITY.md and BENCHMARKS.md. Do not post confidential information.
