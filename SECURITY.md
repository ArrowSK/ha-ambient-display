# Security
Report suspected vulnerabilities privately through GitHub private vulnerability reporting if enabled; otherwise open a minimal issue requesting a private contact, without exploit details, logs or credentials. Do not publish HA tokens, URLs containing credentials, identifiers or addresses.

No new authentication bypass or state endpoint. Native HA Cast uses its existing authenticated receiver and system user, whose permissions are governed by HA. Use only a properly secured HA instance and trusted physical displays. The only new HTTP route serves public static JavaScript. No developer telemetry, automatic recasting or third-party API calls in v0.1.0. The idle guard is conservative but cannot guarantee detection of all Google Assistant, alarm or timer activity. Do not treat it as a safety-critical control.

v0.2.0: optional Open-Meteo provider makes outbound HTTPS requests only after opt-in and with no native AQI mapping. Rounded HA coordinates are transmitted, no access tokens or device IDs. Do not publish coordinates or request URLs; errors are intentionally generic. The free endpoint is for eligible non-commercial use. Native-only mode sends no extra requests.
