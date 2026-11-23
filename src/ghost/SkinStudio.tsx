import { CalendarDays, StickyNote, Timer, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { DEFAULT_SKINS, useDesktopSkins, writeSkins, type SkinId } from "./desktopSkins";

const SKINS = [{ id: "note", name: "Sticky note", icon: StickyNote }, { id: "focus", name: "Focus timer", icon: Timer }, { id: "calendar", name: "Agenda", icon: CalendarDays }] as const;
export function SkinStudio() {
  const config = useDesktopSkins();
  const toggle = (id: SkinId, enabled: boolean) => writeSkins({ skins: { ...config.skins, [id]: { ...config.skins[id], enabled } } });
  return <section className="space-y-4 border-t border-border pt-5">
    <div className="flex items-center justify-between"><h3 className="font-semibold">Desktop skins</h3><Button variant="desktop" size="icon" title="Reset skin positions" aria-label="Reset skin positions" onClick={() => writeSkins({ skins: Object.fromEntries(Object.entries(config.skins).map(([id, s]) => [id, { ...s, x: DEFAULT_SKINS.skins[id as SkinId].x, y: DEFAULT_SKINS.skins[id as SkinId].y }])) as typeof config.skins })}><RotateCcw /></Button></div>
    {SKINS.map(s => <div key={s.id} className="flex items-center justify-between border-b border-border pb-3"><label htmlFor={`skin-${s.id}`} className="flex items-center gap-3 text-sm"><s.icon className="size-4 text-primary" />{s.name}</label><Switch id={`skin-${s.id}`} checked={config.skins[s.id].enabled} onCheckedChange={v => toggle(s.id, v)} /></div>)}
    <label className="flex items-center justify-between gap-4 text-sm">Skin style<select aria-label="Skin style" value={config.style} onChange={e => writeSkins({ style: e.target.value as typeof config.style })} className="rounded-md border border-input bg-surface p-2 text-xs">{["minimal", "glass", "solid"].map(s => <option key={s} value={s}>{s[0]?.toUpperCase()}{s.slice(1)}</option>)}</select></label>
    <label className="flex flex-wrap items-center justify-between gap-4 text-sm">Opacity · {Math.round(config.opacity * 100)}%<input aria-label="Skin opacity" type="range" min={40} max={100} value={config.opacity * 100} onChange={e => writeSkins({ opacity: Number(e.target.value) / 100 })} className="w-36 accent-primary" /></label>
    <label className="flex items-center justify-between gap-4 text-sm">Focus duration<select aria-label="Focus duration" value={config.focusMinutes} onChange={e => { const mins = Number(e.target.value); writeSkins({ focusMinutes: mins, focusRemaining: mins * 60, focusEnd: null }); }} className="rounded-md border border-input bg-surface p-2 text-xs">{[5, 15, 25, 45, 60].map(n => <option key={n} value={n}>{n} minutes</option>)}</select></label>
  </section>;
}