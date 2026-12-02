# Permanent engineering rules
- Preserve working behavior and change the smallest necessary layer. Never touch unrelated dashboards, entities, automations or production configuration.
- No private data, IPs, tokens, personal device identifiers, or logs containing secrets in commits, issues or examples.
- Prefer HA official integrations, stable entity/device registry identities, event-driven designs and standard HA authentication. Never use trusted-network auth bypasses or public unauthenticated state endpoints.
- No required custom dependencies, server daemons, server-side animation, paid APIs, polling by default or telemetry. Optional providers must be opt-in, shared and attributed.
- Render locally on the display. Background intensity and foreground contrast must remain independent. Support reduced motion and resource-constrained devices.
- Isolate internal HA API adapters and explicitly test supported versions. Do not copy third-party code without licence review.
- Keep ROADMAP, CHANGELOG, TESTING, COMPATIBILITY and BENCHMARKS accurate. Mark unexecuted tests as pending.
- Use small recoverable commits and PRs. Never claim a release checkpoint is complete until automated and physical tests pass. No automatic casting that knowingly interrupts other apps.
