# Requirements
v0.1.0: UI config, named Cast device selection without IP, stable registry IDs, manual idle-only casting, isolated fullscreen clock preview, optional native weather and illuminance, independent text/background contrast, no production dashboard modification.

v1.0: weather animations, solar/lunar visualization, AQI, optional providers, per-display profiles, user-selected widgets, schedules, safe recovery, accessible UI, HACS packaging and translations.

Targets (not measurements): Pi 4 <=1 percentage point additional average CPU and <=20 MB incremental backend memory; compressed custom frontend <=150 KB; adaptive 15–30 FPS; 99% eligible idle availability; recovery <=30 seconds after supported media ends; no observed unwanted interruptions; 168-hour stability; >=90% backend test coverage; no extra processes, required paid APIs, manual IP/YAML, mandatory custom integrations or telemetry.

v0.2.0: optional native environmental inputs and setup suggestions, explicit AQI scale, unit preservation, stale/missing suppression, native Sun and Moon data, optional shared Open-Meteo model provider with opt-in and attribution. No mandatory external service or key. Animation/celestial graphical rendering remains v0.3.0.

v0.3.0: local procedural sky/landscape, native weather conditions, solar palette, actual valid angle projection, independent opacity, bounded canvas, adaptive/low/static quality and cleanup; no extra runtime dependency or server work.

v0.4.0: explicit automatic opt-in, 20-second idle dwell, bounded retry, per-display pause, shared local-time launch window/presence/inhibitors, native app protection, no forced stops, unload cancellation, 72-hour physical qualification.

v0.5.0: UI-only per-display presentation, stable dedicated view routing, room-specific illumination, clock styles, layouts, widget toggles, configurable darkness and up to four explicitly enabled state-aware corner controls. No arbitrary services or new auth endpoints; profile preview is live, not a sandbox.

v0.6.0: up to six read-only widgets, three explicit warning binary sensors, opt-in temporary messages and admin-only targeted show/clear actions, bounded lifetimes and no wake, arbitrary service forwarding or new mandatory dependencies.

v0.7.0: preserve external resources, fail safely on action collision, correct stale timer generations, disconnect-safe controls, aggregate diagnostics, compressed frontend budget, source review and physical qualification before stable release.
