import { useEffect, useRef, useState, type ReactNode } from "react";
import { Wand2, KeyRound, RotateCcw, Download, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { SkinStudio } from "./SkinStudio";
import { DEFAULT_MODS, OPEN_ANIMATIONS, checkLockPassword, hasLockPassword, normalizeMods, readMods, setLockPassword, useMods, writeMods, type OpenAnimation } from "./mods";
import { normalizeSkins, readSkins, writeSkins } from "./desktopSkins";

const ACCENTS = ["#66d9ff", "#fb542b", "#a78bfa", "#34d399", "#f472b6", "#facc15", "#ffffff"];
function Row({ label, children }: { label: string; children: ReactNode }) {
  return <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-3"><div className="text-sm">{label}</div><div className="flex min-w-0 flex-wrap gap-1">{children}</div></div>;
}
export function GhostModsPanel() {
  const m = useMods();
  const [pwSet, setPwSet] = useState(false);
  const [pw, setPw] = useState("");
  const [currentPw, setCurrentPw] = useState("");
  const [msg, setMsg] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => { setPwSet(hasLockPassword()); }, []);
  const changePassword = async (next: string | null) => {
    try {
      if (pwSet && !await checkLockPassword(currentPw)) { setMsg("Current password is incorrect."); return; }
      await setLockPassword(next); setPw(""); setCurrentPw(""); setPwSet(!!next); setMsg(next ? "Password saved on this device." : "Password removed.");
    } catch { setMsg("This browser could not save the password."); }
  };
  const exportMods = () => {
    const blob = new Blob([JSON.stringify({ version: 1, mods: readMods(), skins: readSkins() }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = "ghostos-customization.json"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <div className="space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-3"><h2 className="flex items-center gap-2 text-xl font-semibold"><Wand2 className="size-5 text-primary" />Ghost Mods</h2><div className="flex gap-1"><Button variant="desktop" size="icon" aria-label="Export customization" title="Export customization" onClick={exportMods}><Download /></Button><Button variant="desktop" size="icon" aria-label="Import customization" title="Import customization" onClick={() => fileInput.current?.click()}><Upload /></Button><Button variant="desktop" size="icon" aria-label="Reset window mods" title="Reset window mods" onClick={() => writeMods(DEFAULT_MODS)}><RotateCcw /></Button></div></header>
    <input ref={fileInput} type="file" accept="application/json,.json" className="hidden" onChange={async e => { const file = e.target.files?.[0]; e.target.value = ""; if (!file) return; try { if (file.size > 100000) throw new Error(); const data: unknown = JSON.parse(await file.text()); if (!data || typeof data !== "object" || !("version" in data) || data.version !== 1 || !("mods" in data) || !("skins" in data)) throw new Error(); writeMods(normalizeMods(data.mods)); writeSkins(normalizeSkins(data.skins)); setMsg("Customization restored."); } catch { setMsg("Choose a valid GhostOS customization file."); } }} />
    <section><h3 className="mb-2 text-xs font-medium uppercase text-muted-foreground">Presets</h3><div className="flex flex-wrap gap-2"><Button variant="secondary" size="sm" onClick={() => writeMods({ ...DEFAULT_MODS, windowRadius: 8, compactTitlebars: false, snapLayouts: true, openAnimation: "zoom" })}>Windows</Button><Button variant="secondary" size="sm" onClick={() => writeMods({ ...DEFAULT_MODS, windowRadius: 4, compactTitlebars: true, openAnimation: "fade" })}>Linux</Button><Button variant="secondary" size="sm" onClick={() => writeMods({ ...DEFAULT_MODS, windowRadius: 0, reduceBlur: true, openAnimation: "none", dockScale: 0.8 })}>Minimal</Button></div></section>
    <section><h3 className="text-xs font-medium uppercase text-muted-foreground">Windows</h3>
      <Row label="Open animation"><select aria-label="Open animation" className="rounded-md border border-input bg-surface p-2 text-xs" value={m.openAnimation} onChange={e => writeMods({ openAnimation: e.target.value as OpenAnimation })}>{(Object.keys(OPEN_ANIMATIONS) as OpenAnimation[]).map(k => <option key={k} value={k}>{OPEN_ANIMATIONS[k].label}</option>)}</select></Row>
      <Row label={`Corners · ${m.windowRadius}px`}><input aria-label="Corner roundness" type="range" min={0} max={28} value={m.windowRadius} onChange={e => writeMods({ windowRadius: Number(e.target.value) })} className="w-36 accent-primary" /></Row>
      <Row label={`Window opacity · ${Math.round(m.windowOpacity * 100)}%`}><input aria-label="Window opacity" type="range" min={60} max={100} value={m.windowOpacity * 100} onChange={e => writeMods({ windowOpacity: Number(e.target.value) / 100 })} className="w-36 accent-primary" /></Row>
      {([{ key: "compactTitlebars", label: "Compact title bars" }, { key: "dimInactive", label: "Dim inactive windows" }, { key: "snapLayouts", label: "Snap layouts" }, { key: "hideDesktopIcons", label: "Hide desktop icons" }, { key: "hideIconLabels", label: "Hide icon labels" }, { key: "reduceBlur", label: "Reduce blur" }] as const).map(item => <Row key={item.key} label={item.label}><Switch aria-label={item.label} checked={m[item.key]} onCheckedChange={v => writeMods({ [item.key]: v })} /></Row>)}
      <Row label={`Dock size · ${Math.round(m.dockScale * 100)}%`}><input aria-label="Dock size" type="range" min={80} max={130} value={m.dockScale * 100} onChange={e => writeMods({ dockScale: Number(e.target.value) / 100 })} className="w-36 accent-primary" /></Row>
      <Row label="Accent color">{ACCENTS.map(c => <Button key={c} variant="desktop" size="icon" title={`Accent ${c}`} aria-label={`Accent ${c}`} aria-pressed={m.accent === c} onClick={() => writeMods({ accent: c })} className={`size-7 rounded-full border ${m.accent === c ? "border-foreground" : "border-transparent"}`}><span className="size-4 rounded-full" style={{ background: c }} /></Button>)}</Row>
    </section>
    <SkinStudio />
    <section className="space-y-3 border-t border-border pt-5"><h3 className="flex items-center gap-2 font-semibold"><KeyRound className="size-4 text-primary" />Lock password {pwSet && <span className="text-xs font-normal text-muted-foreground">On</span>}</h3>
      {pwSet && <input aria-label="Current lock password" type="password" autoComplete="current-password" value={currentPw} onChange={e => setCurrentPw(e.target.value)} placeholder="Current password" className="w-full rounded-md border border-input bg-surface p-2 text-sm" />}
      <form className="flex flex-wrap gap-2" onSubmit={e => { e.preventDefault(); if (pw.length >= 4) void changePassword(pw); }}><input aria-label="New lock password" type="password" autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} placeholder="New password (4+ characters)" className="min-w-0 flex-1 rounded-md border border-input bg-surface p-2 text-sm" /><Button type="submit" size="sm" disabled={pw.length < 4}>Save</Button>{pwSet && <Button type="button" variant="secondary" size="sm" onClick={() => void changePassword(null)}>Remove</Button>}</form>
    </section>
    {msg && <p role="status" className="text-xs text-muted-foreground">{msg}</p>}
  </div>;
}
