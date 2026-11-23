import { test, expect } from "bun:test";
import { DEFAULT_SKINS, normalizeSkins, remainingFocus } from "./desktopSkins.ts";
import { normalizeEvents } from "./calendarData.ts";

test("desktop skins are opt-in with no invented content", () => {
  expect(Object.values(DEFAULT_SKINS.skins).every(s => !s.enabled)).toBe(true);
  expect(DEFAULT_SKINS.note).toBe("");
  expect(normalizeEvents(null)).toEqual([]);
});
test("skin imports validate positions and opacity", () => {
  const config = normalizeSkins({ opacity: 5, skins: { note: { enabled: true, x: -100, y: -30 } } });
  expect(config.opacity).toBe(1);
  expect(config.skins.note).toEqual({ enabled: true, x: 8, y: 42 });
});
test("focus countdown uses elapsed time, pauses and completes at zero", () => {
  expect(remainingFocus({ ...DEFAULT_SKINS, focusEnd: 61000 }, 1000)).toBe(60);
  expect(remainingFocus({ ...DEFAULT_SKINS, focusEnd: 61000 }, 62000)).toBe(0);
  expect(remainingFocus({ ...DEFAULT_SKINS, focusEnd: null, focusRemaining: 32 }, 62000)).toBe(32);
});
test("calendar retains real events and rejects malformed dates", () => {
  const event = { id: "1", title: "Study", date: "2026-11-23T16:00:00Z", duration: 30, location: "" };
  expect(normalizeEvents([event, { ...event, date: "invalid" }])).toEqual([event]);
});