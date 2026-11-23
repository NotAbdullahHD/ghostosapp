import { useEffect, useState, type ReactNode } from "react";
import { Image, Bell, Monitor, Shield, Gauge, Wand2, Globe, Palette, Volume2, Search, Lock, Battery, Zap, Code2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { GhostModsPanel } from "../GhostModsPanel";
import { useGhost, SEARCH_ENGINES, PROXY_PROVIDERS } from "../store";
import { useMusic } from "../music";
import { useMods } from "../mods";

const SECTIONS = [
  { id: "mods", name: "Ghost Mods", icon: Wand2 }, { id: "wallpaper", name: "Wallpaper", icon: Image },
  { id: "performance", name: "Performance", icon: Gauge }, { id: "browser", name: "Browser", icon: Globe },
  { id: "privacy", name: "Privacy", icon: Shield }, { id: "appearance", name: "Appearance", icon: Palette },
  { id: "sound", name: "Sound", icon: Volume2 }, { id: "notifications", name: "Notifications", icon: Bell },
  { id: "display", name: "Display", icon: Monitor },
];
export function SettingsApp() {
  const { settings, updateSettings, redeemCode, pushNotification, triggerPanic, setShowWallpaperPicker, wallpaperId } = useGhost();
  const music = useMusic();
  const mods = useMods();
  const [section, setSection] = useState("mods");
  const [search, setSearch] = useState("");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [display, setDisplay] = useState<{ width: number; height: number; ratio: number; depth: number } | null>(null);
  useEffect(() => {
    const update = () => setDisplay({ width: window.innerWidth, height: window.innerHeight, ratio: window.devicePixelRatio, depth: window.screen.colorDepth });
    update(); window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  const selected = SECTIONS.find(s => s.id === section);
  return <div className="flex h-full min-w-0 bg-background text-foreground">
    <aside className="w-14 shrink-0 overflow-y-auto border-r border-border bg-surface p-2 sm:w-44 sm:p-3">
      <div className="mb-4 hidden text-lg font-semibold sm:block">Settings</div>
      <label className="mb-4 hidden items-center gap-2 rounded-md border border-input px-2 py-2 sm:flex"><Search className="size-3 text-muted-foreground" /><input aria-label="Search settings" placeholder="Find a setting" value={search} onChange={e => setSearch(e.target.value)} className="w-full min-w-0 bg-transparent text-xs outline-none" /></label>
      <nav className="space-y-1">{SECTIONS.filter(s => s.name.toLowerCase().includes(search.toLowerCase())).map(s => <Button key={s.id} variant="desktop" size="sm" aria-label={s.name} title={s.name} aria-current={section === s.id ? "page" : undefined} onClick={() => setSection(s.id)} className={`w-full justify-start px-2 ${section === s.id ? "bg-accent text-primary" : "text-muted-foreground"}`}><s.icon /><span className="hidden sm:inline">{s.name}</span></Button>)}</nav>
    </aside>
    <main className="min-w-0 flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-2xl space-y-5">
        {section !== "mods" && <header><div className="mb-1 text-xs text-muted-foreground">System / {selected?.name}</div><h2 className="text-xl font-semibold">{selected?.name}</h2></header>}
        {section === "mods" && <GhostModsPanel />}
        {section === "wallpaper" && <>
          <Setting label="Current background"><span className="text-xs text-muted-foreground">{wallpaperId}</span></Setting>
          <Button onClick={() => setShowWallpaperPicker(true)}><Image />Choose background</Button>
          <form className="flex flex-wrap gap-2 border-t border-border pt-5" onSubmit={e => { e.preventDefault(); const result = redeemCode(code); setMessage(result.ok ? `Unlocked ${result.wallpaper?.name || "wallpaper"}` : result.reason || "Code not recognized"); setCode(""); }}><input aria-label="Wallpaper code" value={code} onChange={e => setCode(e.target.value)} placeholder="Wallpaper code" className="min-w-0 flex-1 rounded-md border border-input bg-surface p-2 text-sm" /><Button variant="secondary" type="submit">Redeem</Button></form>
          {message && <p role="status" className="text-xs text-muted-foreground">{message}</p>}
        </>}
        {section === "performance" && <>
          <Setting label="Power mode"><select aria-label="Power mode" className="rounded-md border border-input bg-surface p-2 text-xs" value={settings.powerMode} onChange={e => { const mode = e.target.value as typeof settings.powerMode; updateSettings({ powerMode: mode, animationQuality: mode === "battery" ? "reduced" : "high", blurEffects: mode !== "battery", wallpaperEffects: mode !== "battery", motionEffects: mode === "performance" }); }}>{["balanced", "performance", "battery"].map(m => <option key={m} value={m}>{m === "battery" ? "Battery saver" : m === "balanced" ? "Balanced" : "Performance"}</option>)}</select></Setting>
          <Setting label="Animations"><select aria-label="Animation quality" className="rounded-md border border-input bg-surface p-2 text-xs" value={settings.animationQuality} onChange={e => updateSettings({ animationQuality: e.target.value as typeof settings.animationQuality })}>{["high", "reduced", "off"].map(v => <option key={v} value={v}>{v}</option>)}</select></Setting>
          <Setting label="Blur effects"><Switch aria-label="Blur effects" checked={settings.blurEffects} onCheckedChange={v => updateSettings({ blurEffects: v })} /></Setting>
          <Setting label="Animated wallpapers"><Switch aria-label="Animated wallpapers" checked={settings.wallpaperEffects} onCheckedChange={v => updateSettings({ wallpaperEffects: v })} /></Setting>
          <Setting label="Motion effects"><Switch aria-label="Motion effects" checked={settings.motionEffects} onCheckedChange={v => updateSettings({ motionEffects: v })} /></Setting>
          <Setting label="Developer mode"><Switch aria-label="Developer mode" checked={settings.developerMode} onCheckedChange={v => updateSettings({ developerMode: v })} /></Setting>
          <StorageCard />
        </>}
        {section === "browser" && <>
          <Setting label="Search engine"><select aria-label="Search engine" value={settings.searchEngine} onChange={e => updateSettings({ searchEngine: e.target.value as typeof settings.searchEngine })} className="rounded-md border border-input bg-surface p-2 text-xs">{SEARCH_ENGINES.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Setting>
          <Setting label="Proxy"><select aria-label="Proxy provider" value={settings.proxyProvider} onChange={e => updateSettings({ proxyProvider: e.target.value as typeof settings.proxyProvider })} className="rounded-md border border-input bg-surface p-2 text-xs">{PROXY_PROVIDERS.map(s => <option key={s.id} value={s.id} disabled={!s.available}>{s.name}</option>)}</select></Setting>
          <label className="block space-y-2 text-sm">Homepage<input aria-label="Homepage" type="url" value={settings.homepage} onChange={e => updateSettings({ homepage: e.target.value })} className="w-full rounded-md border border-input bg-surface p-2 text-sm" /></label>
          <Setting label="New tab"><select aria-label="New tab" value={settings.newTab} onChange={e => updateSettings({ newTab: e.target.value as typeof settings.newTab })} className="rounded-md border border-input bg-surface p-2 text-xs"><option value="ghost">Ghost start page</option><option value="homepage">Homepage</option><option value="blank">Blank</option></select></Setting>
        </>}
        {section === "privacy" && <>
          <Setting label="Idle lock"><select aria-label="Idle lock" value={settings.idleLockMinutes} onChange={e => updateSettings({ idleLockMinutes: Number(e.target.value) })} className="rounded-md border border-input bg-surface p-2 text-xs">{[0, 1, 5, 10, 30].map(n => <option key={n} value={n}>{n ? `${n} minutes` : "Off"}</option>)}</select></Setting>
          <Setting label="Confirm leaving GhostOS"><Switch aria-label="Confirm leaving GhostOS" checked={settings.redirectConfirm} onCheckedChange={v => updateSettings({ redirectConfirm: v })} /></Setting>
          <Setting label="Tab title"><select aria-label="Tab title" value={settings.tabCloak} onChange={e => updateSettings({ tabCloak: e.target.value })} className="rounded-md border border-input bg-surface p-2 text-xs">{["off", "google", "classroom", "docs", "drive", "canvas", "classlink"].map(v => <option key={v} value={v}>{v === "off" ? "GhostOS" : v}</option>)}</select></Setting>
          <Setting label="Panic key"><input aria-label="Panic key" maxLength={1} value={settings.panicKey} onChange={e => updateSettings({ panicKey: e.target.value })} className="w-12 rounded-md border border-input bg-surface p-2 text-center" /></Setting>
          <Button variant="secondary" onClick={triggerPanic}><Shield />Minimize all windows</Button>
          <Button variant="desktop" onClick={() => setSection("mods")}><Lock />Lock password</Button>
        </>}
        {section === "appearance" && <>
          <Setting label="Theme"><span className="text-sm text-muted-foreground">Ghost Obsidian</span></Setting>
          <Setting label="Window opacity"><span className="text-sm text-muted-foreground">{Math.round(mods.windowOpacity * 100)}%</span></Setting>
          <Setting label="Dock position"><select aria-label="Dock position" value={settings.dockPosition} onChange={e => updateSettings({ dockPosition: e.target.value as typeof settings.dockPosition })} className="rounded-md border border-input bg-surface p-2 text-xs">{["left", "bottom", "right"].map(v => <option key={v} value={v}>{v}</option>)}</select></Setting>
          <Button variant="secondary" onClick={() => setSection("mods")}><Wand2 />Customize</Button>
        </>}
        {section === "sound" && <Setting label={`Music volume · ${music.volume}%`}><input aria-label="Music volume" type="range" min={0} max={100} value={music.volume} onChange={e => music.setVolume(Number(e.target.value))} className="w-36 accent-primary" /></Setting>}
        {section === "notifications" && <><Setting label="Notifications"><span className="text-xs text-muted-foreground">GhostOS notification center</span></Setting><Button variant="secondary" onClick={() => pushNotification({ title: "GhostOS", body: "Your notifications are working." })}><Bell />Send test notification</Button></>}
        {section === "display" && display && <><Setting label="Desktop viewport"><span className="font-mono text-xs">{display.width} × {display.height}</span></Setting><Setting label="Pixel ratio"><span className="font-mono text-xs">{display.ratio}×</span></Setting><Setting label="Color depth"><span className="font-mono text-xs">{display.depth}-bit</span></Setting></>}
      </div>
    </main>
  </div>;
}
function Setting({ label, children }: { label: string; children: ReactNode }) {
  return <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-3 text-sm"><span>{label}</span>{children}</div>;
}
function StorageCard() {
  const [storage, setStorage] = useState<{ used: number; quota: number } | null>(null);
  useEffect(() => {
    let cancelled = false;
    const read = () => navigator.storage?.estimate?.().then(e => { if (!cancelled && e.quota && typeof e.usage === "number") setStorage({ used: e.usage, quota: e.quota }); }).catch(() => { /* Omit unavailable readings. */ });
    void read(); const timer = window.setInterval(() => void read(), 30000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, []);
  if (!storage) return null;
  const percent = Math.min(100, storage.used / storage.quota * 100);
  return <section className="border-t border-border pt-5"><div className="flex items-center justify-between text-sm"><h3 className="font-semibold">GhostOS storage</h3><span className="text-muted-foreground">{percent.toFixed(1)}%</span></div><progress aria-label="GhostOS storage usage" max={storage.quota} value={storage.used} className="my-3 h-2 w-full accent-primary" /><p className="text-xs text-muted-foreground">{(storage.used / 1048576).toFixed(1)} MB used · {(storage.quota / 1073741824).toFixed(1)} GB browser allowance</p></section>;
}
