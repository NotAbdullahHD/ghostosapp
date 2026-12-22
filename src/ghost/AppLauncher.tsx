import { useEffect, useMemo, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Search, X, Pin, PinOff, LayoutGrid } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AppId } from "./apps";
import { AppIcon } from "./AppIcon";
import { useGhost } from "./store";
import { LAUNCHER_CATEGORIES, searchLauncher, type LauncherCategory } from "./launcherSearch";

export function AppLauncher() {
  const { showLauncher, toggleLauncher, openApp, installedApps, pinned, pinApp, unpinApp, locked } = useGhost();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<LauncherCategory>("All apps");
  const [selected, setSelected] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);
  const grid = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => { try { const saved: unknown = JSON.parse(localStorage.getItem("ghost.recentApps.v1") || "[]"); setRecent(Array.isArray(saved) ? saved.filter((v): v is string => typeof v === "string").slice(0, 6) : []); } catch { /* History is optional. */ } }, []);
  useEffect(() => { if (!showLauncher) { setQuery(""); setSelected(0); setCategory("All apps"); } }, [showLauncher]);
  useEffect(() => { if (locked && showLauncher) toggleLauncher(); }, [locked, showLauncher, toggleLauncher]);
  const apps = useMemo(() => searchLauncher(query, category, installedApps, recent), [query, category, installedApps, recent]);
  const activeIndex = Math.min(selected, Math.max(0, apps.length - 1));
  const launch = (id: AppId, name: string) => {
    const next = [id, ...recent.filter(r => r !== id)].slice(0, 6); setRecent(next);
    try { localStorage.setItem("ghost.recentApps.v1", JSON.stringify(next)); } catch { /* History is optional. */ }
    openApp(id, name);
  };
  return <Dialog.Root open={showLauncher && !locked} onOpenChange={open => { if (open !== showLauncher) toggleLauncher(); }}>
    <Dialog.Portal>
      <Dialog.Overlay className="desktop-launcher fixed inset-0 z-[800]" />
      <Dialog.Content aria-describedby="launcher-help" onOpenAutoFocus={e => { e.preventDefault(); search.current?.focus(); }} className="desktop-panel fixed left-1/2 top-1/2 z-[801] flex max-h-[calc(100dvh-48px)] w-[calc(100vw-32px)] max-w-[920px] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-3xl outline-none" data-no-ctx>
        <header className="flex shrink-0 items-center justify-between gap-3 px-5 pb-4 pt-5 sm:px-7">
          <div className="flex items-center gap-3"><span className="rounded-2xl bg-chrome-hover p-3"><LayoutGrid className="size-5" /></span><div><Dialog.Title className="font-display text-xl">All apps</Dialog.Title><Dialog.Description id="launcher-help" className="text-xs text-chrome-muted">Your tools, a little closer.</Dialog.Description></div></div>
          <Dialog.Close asChild><Button variant="desktop" size="icon" title="Close apps" aria-label="Close apps" className="rounded-full"><X /></Button></Dialog.Close>
        </header>
        <div className="mx-5 flex shrink-0 items-center gap-3 rounded-2xl border border-chrome-border bg-chrome-hover px-4 py-3 sm:mx-7">
          <Search className="size-4 shrink-0 text-chrome-muted" />
          <input ref={search} aria-label="Search apps" placeholder="Search all apps…" className="min-w-0 flex-1 bg-transparent text-sm text-chrome-foreground outline-none placeholder:text-chrome-muted" value={query} onChange={e => { setQuery(e.target.value); setSelected(0); }} onKeyDown={e => {
            const n = apps.length;
            if (!n) return;
            const columns = grid.current ? getComputedStyle(grid.current).gridTemplateColumns.split(" ").length : 4;
            if (["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(e.key)) {
              e.preventDefault();
              const move = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : e.key === "ArrowDown" ? columns : -columns;
              const next = ((activeIndex + move) % n + n) % n;
              setSelected(next);
              grid.current?.querySelector(`[data-app-index="${next}"]`)?.scrollIntoView({ block: "nearest" });
            }
            if (e.key === "Enter") { e.preventDefault(); const app = apps[activeIndex]; if (app) launch(app.id, app.name); }
          }} />
          {query && <Button variant="desktop" size="icon" aria-label="Clear app search" className="size-6 rounded-full" onClick={() => { setQuery(""); setSelected(0); search.current?.focus(); }}><X /></Button>}
        </div>
        <div role="group" aria-label="App categories" className="flex shrink-0 flex-wrap gap-2 px-5 py-4 sm:px-7">
          {LAUNCHER_CATEGORIES.map(item => <Button key={item} variant="desktop" size="sm" aria-pressed={category === item} className={`rounded-full ${category === item ? "bg-chrome-hover ring-1 ring-chrome-border" : "text-chrome-muted"}`} onClick={() => { setCategory(item); setSelected(0); }}>{item}</Button>)}
        </div>
        <div className="min-h-0 overflow-y-auto px-5 pb-5 sm:px-7">
          <div ref={grid} className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {apps.map((app, i) => <div key={app.id} data-app-index={i} className={`group relative rounded-2xl border transition-colors ${activeIndex === i ? "border-chrome-border bg-chrome-hover" : "border-transparent hover:bg-chrome-hover"}`}>
              <Button variant="desktop" aria-label={`Open ${app.name}`} className="h-36 w-full flex-col gap-2 rounded-2xl px-3 pb-3 pt-5 whitespace-normal" onMouseEnter={() => setSelected(i)} onClick={() => launch(app.id, app.name)}>
                <AppIcon id={app.id} size={44} /><span className="w-full truncate text-sm font-semibold">{app.name}</span><span className="w-full truncate text-[11px] text-chrome-muted">{app.description}</span>
              </Button>
              <Button variant="desktop" size="icon" aria-label={`${pinned.includes(app.id) ? "Unpin" : "Pin"} ${app.name} ${pinned.includes(app.id) ? "from" : "to"} dock`} title={pinned.includes(app.id) ? "Unpin from dock" : "Pin to dock"} className="absolute right-1 top-1 size-7 rounded-full text-chrome-muted" onClick={() => pinned.includes(app.id) ? unpinApp(app.id) : pinApp(app.id)}>{pinned.includes(app.id) ? <PinOff /> : <Pin />}</Button>
            </div>)}
          </div>
          {!apps.length && <div role="status" className="flex flex-col items-center gap-3 py-12 text-center"><Search className="size-8 text-chrome-muted" /><p className="text-sm">No matching apps</p><p className="text-xs text-chrome-muted">Try another name or choose All apps.</p><Button variant="desktop" onClick={() => { setQuery(""); setCategory("All apps"); setSelected(0); search.current?.focus(); }}>Reset search</Button></div>}
        </div>
        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-chrome-border px-5 py-3 text-[11px] text-chrome-muted sm:px-7"><span aria-live="polite">{apps.length} {apps.length === 1 ? "app" : "apps"}</span><span>Arrow keys to browse · Enter to open · Esc to close</span></footer>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
