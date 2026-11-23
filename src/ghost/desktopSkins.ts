import { useEffect, useState } from "react";

export type SkinId = "note" | "focus" | "calendar";
export interface SkinSetting { enabled: boolean; x: number; y: number }
export interface DesktopSkins {
  style: "minimal" | "glass" | "solid";
  opacity: number;
  skins: Record<SkinId, SkinSetting>;
  note: string;
  focusMinutes: number;
  focusEnd: number | null;
  focusRemaining: number;
}
export const DEFAULT_SKINS: DesktopSkins = {
  style: "minimal", opacity: 1,
  skins: {
    note: { enabled: false, x: 16, y: 58 },
    focus: { enabled: false, x: 16, y: 235 },
    calendar: { enabled: false, x: 280, y: 58 },
  },
  note: "", focusMinutes: 25, focusEnd: null, focusRemaining: 25 * 60,
};
const KEY = "ghost.skins.v1";
const EVENT = "ghost-skins-change";
function numberIn(value: unknown, fallback: number, min: number, max: number) {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
}
export function normalizeSkins(value: unknown): DesktopSkins {
  const v = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const raw = v["skins"] && typeof v["skins"] === "object" ? v["skins"] as Record<string, unknown> : {};
  const skins = { ...DEFAULT_SKINS.skins };
  for (const id of Object.keys(skins) as SkinId[]) {
    const r = raw[id] && typeof raw[id] === "object" ? raw[id] as Record<string, unknown> : {};
    skins[id] = { enabled: r["enabled"] === true, x: numberIn(r["x"], skins[id].x, 8, 8000), y: numberIn(r["y"], skins[id].y, 42, 8000) };
  }
  const minutes = numberIn(v["focusMinutes"], 25, 1, 120);
  return {
    skins, style: v["style"] === "glass" || v["style"] === "solid" ? v["style"] : "minimal",
    opacity: numberIn(v["opacity"], 1, 0.4, 1),
    note: typeof v["note"] === "string" ? v["note"].slice(0, 10000) : "",
    focusMinutes: minutes,
    focusEnd: typeof v["focusEnd"] === "number" && Number.isFinite(v["focusEnd"]) && v["focusEnd"] > 0 ? v["focusEnd"] : null,
    focusRemaining: numberIn(v["focusRemaining"], minutes * 60, 0, 7200),
  };
}
export function readSkins(): DesktopSkins {
  try { return normalizeSkins(JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { return normalizeSkins(null); }
}
export function writeSkins(patch: Partial<DesktopSkins>) {
  const next = normalizeSkins({ ...readSkins(), ...patch });
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* Device storage may be blocked. */ }
  window.dispatchEvent(new Event(EVENT));
}
export function useDesktopSkins() {
  const [skins, setSkins] = useState(DEFAULT_SKINS);
  useEffect(() => {
    const sync = () => setSkins(readSkins());
    sync(); window.addEventListener(EVENT, sync); window.addEventListener("storage", sync);
    return () => { window.removeEventListener(EVENT, sync); window.removeEventListener("storage", sync); };
  }, []);
  return skins;
}
export function remainingFocus(settings: DesktopSkins, now: number) {
  return settings.focusEnd === null ? settings.focusRemaining : Math.max(0, Math.ceil((settings.focusEnd - now) / 1000));
}