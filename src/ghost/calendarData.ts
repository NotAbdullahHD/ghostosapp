import { useEffect, useState } from "react";

export interface CalendarEvent { id: string; title: string; date: string; duration: number; location: string }
const KEY = "ghost.calendar.v1";
const EVENT = "ghost-calendar-change";
export function normalizeEvents(value: unknown): CalendarEvent[] {
  if (!Array.isArray(value)) return [];
  return value.filter((e): e is CalendarEvent => !!e && typeof e === "object" && typeof e.id === "string" && typeof e.title === "string" && e.title.trim().length > 0 && typeof e.date === "string" && Number.isFinite(Date.parse(e.date)) && typeof e.duration === "number" && e.duration > 0 && typeof e.location === "string");
}
export function readEvents() {
  try { return normalizeEvents(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch { return []; }
}
export function writeEvents(events: CalendarEvent[]) {
  localStorage.setItem(KEY, JSON.stringify(normalizeEvents(events)));
  window.dispatchEvent(new Event(EVENT));
}
export function useCalendarEvents() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  useEffect(() => {
    const sync = () => setEvents(readEvents());
    sync(); window.addEventListener(EVENT, sync); window.addEventListener("storage", sync);
    return () => { window.removeEventListener(EVENT, sync); window.removeEventListener("storage", sync); };
  }, []);
  return events;
}