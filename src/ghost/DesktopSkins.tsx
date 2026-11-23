import { useEffect, useRef, useState, type ReactNode } from "react";
import { GripHorizontal, Pause, Play, RotateCcw, X, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { readSkins, remainingFocus, useDesktopSkins, writeSkins, type SkinId } from "./desktopSkins";
import { useCalendarEvents } from "./calendarData";
import { useGhost } from "./store";

export function DesktopSkins() {
  const config = useDesktopSkins();
  const events = useCalendarEvents();
  const { locked, hasFullscreen, openApp, pushNotification } = useGhost();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!config.focusEnd) return;
    const tick = () => {
      const time = Date.now(); setNow(time);
      if (config.focusEnd && time >= config.focusEnd && readSkins().focusEnd === config.focusEnd) {
        writeSkins({ focusEnd: null, focusRemaining: 0 });
        pushNotification({ title: "Focus complete", body: "Your focus session has finished." });
      }
    };
    tick(); const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [config.focusEnd, pushNotification]);
  const remaining = remainingFocus(config, now);
  const upcoming = events.filter(e => Date.parse(e.date) + e.duration * 60000 >= now).sort((a, b) => Date.parse(a.date) - Date.parse(b.date)).slice(0, 3);
  if (locked || hasFullscreen) return null;
  const frame = (id: SkinId, title: string, content: ReactNode) => config.skins[id].enabled && <SkinFrame key={id} id={id} title={title}>{content}</SkinFrame>;
  return <>
    {frame("note", "Note", <textarea aria-label="Desktop note" placeholder="Write a note…" value={config.note} onChange={e => writeSkins({ note: e.target.value })} className="min-h-24 w-full resize-y bg-transparent text-sm leading-relaxed outline-none placeholder:text-muted-foreground" />)}
    {frame("focus", "Focus", <>
      <div className="py-2 text-center font-mono text-4xl tabular-nums" role="timer">{Math.floor(remaining / 60).toString().padStart(2, "0")}:{(remaining % 60).toString().padStart(2, "0")}</div>
      <div className="flex justify-center gap-2"><Button variant="desktop" size="icon" aria-label={config.focusEnd ? "Pause focus" : "Start focus"} title={config.focusEnd ? "Pause" : "Start"} onClick={() => { const left = remainingFocus(config, Date.now()); setNow(Date.now()); writeSkins(config.focusEnd ? { focusEnd: null, focusRemaining: left } : { focusEnd: Date.now() + (left || config.focusMinutes * 60) * 1000 }); }}>{config.focusEnd ? <Pause /> : <Play />}</Button><Button variant="desktop" size="icon" title="Reset focus" aria-label="Reset focus" onClick={() => writeSkins({ focusEnd: null, focusRemaining: config.focusMinutes * 60 })}><RotateCcw /></Button></div>
    </>)}
    {frame("calendar", "Agenda", <div className="space-y-3">
      {upcoming.length ? upcoming.map(e => <div key={e.id}><div className="truncate text-sm">{e.title}</div><div className="mt-1 text-xs text-muted-foreground">{new Date(e.date).toLocaleDateString([], { month: "short", day: "numeric" })} · {new Date(e.date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div></div>) : <div className="py-2 text-sm text-muted-foreground">No upcoming events</div>}
      <Button variant="desktop" size="sm" onClick={() => openApp("calendar", "Calendar")}><CalendarDays />Calendar</Button>
    </div>)}
  </>;
}

function SkinFrame({ id, title, children }: { id: SkinId; title: string; children: ReactNode }) {
  const config = useDesktopSkins();
  const skin = config.skins[id];
  const start = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  return <section data-no-ctx data-desktop-skin={id} aria-label={`${title} skin`} className={`desktop-skin desktop-skin-${config.style} absolute z-[3] w-60 max-w-[calc(100vw-32px)] rounded-lg p-3 text-foreground`} style={{ left: `min(${skin.x}px, calc(100vw - 256px))`, top: `min(${skin.y}px, max(42px, calc(100dvh - 230px)))`, opacity: config.opacity }}>
    <div className="mb-2 flex items-center justify-between">
      <div className="flex flex-1 touch-none cursor-grab items-center gap-2 text-xs text-muted-foreground active:cursor-grabbing" onPointerDown={e => { if (e.button !== 0) return; const rect = e.currentTarget.parentElement?.parentElement?.getBoundingClientRect(); if (!rect) return; start.current = { x: rect.x, y: rect.y, px: e.clientX, py: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={e => { const s = start.current; if (!s) return; const latest = readSkins(); writeSkins({ skins: { ...latest.skins, [id]: { ...latest.skins[id], x: Math.max(8, Math.min(window.innerWidth - 248, s.x + e.clientX - s.px)), y: Math.max(42, Math.min(window.innerHeight - 180, s.y + e.clientY - s.py)) } } }); }} onPointerUp={() => { start.current = null; }} onPointerCancel={() => { start.current = null; }}><GripHorizontal className="size-3" />{title}</div>
      <Button variant="desktop" size="icon" className="size-5" title={`Hide ${title}`} aria-label={`Hide ${title} skin`} onClick={() => writeSkins({ skins: { ...config.skins, [id]: { ...skin, enabled: false } } })}><X /></Button>
    </div>{children}
  </section>;
}