# Project rules

- Keep browser-device readings in a browser-only effect hook, with unavailable readings omitted; web apps cannot control host Wi-Fi or invent hardware telemetry.
- Desktop controls use the shared Button desktop variant and semantic chrome tokens; this keeps the reference styling consistent.
- Bundle icon URLs through Vite and provide glyph fallbacks; deployment must not depend on Lovable-only asset paths.
- Clock font pointers use an absolute published asset origin, so font requests work on external deployments too.
- Music presentation uses the shared audio engine and semantic music tokens; reference layouts must not replace real playback with a static clone.
- Browser navigation lives inside the Spectre page, not a second app toolbar, to avoid duplicate controls and unsupported privacy claims.
- Window snap layouts and inactive dimming use persisted Ghost Mods preferences so window behavior stays consistent across apps.
- Desktop skins are opt-in, validated local preferences and sit beneath app windows; this preserves a clean desktop without invented telemetry.
- Calendar and agenda skins share browser-persisted event data with empty defaults; user-created events must read back across both views.
- Task view operates on existing windows, preserving previously minimized windows when showing/restoring the desktop.
- First-run identity and regional settings are device-local, validated preferences, not online authentication; all desktop clocks consume them consistently.
- Device locks use salted PBKDF2 with legacy password verification and shared unlock controls; they are convenience screen locks, never file encryption.