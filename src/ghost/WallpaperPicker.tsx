import { useEffect, useState } from "react";
import { useGhost, WALLPAPERS } from "./store";
import { usePersonalization } from "./PersonalizationProvider";
import { Button } from "@/components/ui/button";
import { X, Lock, Upload, Check, Trash2 } from "lucide-react";

export function WallpaperPicker() {
  const { showWallpaperPicker, setShowWallpaperPicker, wallpaperId, setWallpaperById, unlocked } = useGhost();
  const { images, customId, setCustomId, addImage, removeImage } = usePersonalization();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!showWallpaperPicker) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setShowWallpaperPicker(false); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [showWallpaperPicker, setShowWallpaperPicker]);
  if (!showWallpaperPicker) return null;

  const tile = "relative aspect-video w-full overflow-hidden rounded-xl border-2 bg-black/30 text-left transition hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-primary";
  return <div data-no-ctx role="dialog" aria-label="Backgrounds" className="fixed inset-0 z-[9500] grid place-items-center bg-black/40 p-4 backdrop-blur-sm" onMouseDown={() => setShowWallpaperPicker(false)}>
    <div className="desktop-panel flex max-h-[85vh] w-full max-w-[880px] flex-col overflow-hidden rounded-2xl text-chrome-foreground" onMouseDown={e => e.stopPropagation()}>
      <header className="flex items-center justify-between gap-3 border-b border-chrome-border px-5 py-3">
        <h2 className="font-display text-lg">Backgrounds</h2>
        <div className="flex items-center gap-2">
          <label className={`inline-flex cursor-pointer items-center gap-2 rounded-full bg-chrome-hover px-3 py-1.5 text-sm ${saving ? "opacity-50" : ""}`}>
            <Upload className="h-4 w-4"/>{saving ? "Saving…" : "Add your own"}
            <input type="file" accept="image/*" aria-label="Upload background" disabled={saving} className="sr-only" onChange={async event => {
              const file = event.target.files?.[0]; if (!file) return;
              setError(""); setSaving(true);
              try { await addImage(file); } catch (issue) { setError(issue instanceof Error ? issue.message : "Could not save the background."); }
              finally { setSaving(false); event.target.value = ""; }
            }}/>
          </label>
          <Button variant="desktop" size="icon" aria-label="Close backgrounds" onClick={() => setShowWallpaperPicker(false)}><X/></Button>
        </div>
      </header>
      <div className="overflow-y-auto p-5">
        {error && <p role="alert" className="mb-3 text-sm text-destructive">{error}</p>}
        {images.length > 0 && <>
          <h3 className="mb-2 text-sm font-semibold opacity-80">Yours</h3>
          <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {images.map(image => { const active = customId === image.id; return <div key={image.id} className="relative">
              <button type="button" aria-label={`Choose ${image.name}`} aria-pressed={active} className={`${tile} ${active ? "border-primary" : "border-transparent"}`} onClick={() => setCustomId(image.id)}>
                <img src={image.url} alt="" className="absolute inset-0 h-full w-full object-cover"/>
                {active && <Check className="absolute bottom-2 right-2 h-5 w-5 rounded-full bg-primary p-0.5 text-primary-foreground"/>}
              </button>
              <button type="button" aria-label={`Remove ${image.name}`} className="absolute right-1.5 top-1.5 rounded-full bg-black/60 p-1 text-white" onClick={() => { void removeImage(image.id).catch(() => setError("Could not remove the background.")); }}><Trash2 className="h-3.5 w-3.5"/></button>
            </div>; })}
          </div>
        </>}
        <h3 className="mb-2 text-sm font-semibold opacity-80">Collection</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {WALLPAPERS.map(w => {
            const blocked = !!(w.code || w.exclusive) && !unlocked[w.id];
            const active = !customId && wallpaperId === w.id;
            return <div key={w.id}>
              <button type="button" disabled={blocked} aria-label={`Choose ${w.name}`} aria-pressed={active} className={`${tile} ${active ? "border-primary" : "border-transparent"} disabled:cursor-not-allowed disabled:opacity-50`} onClick={() => { if (setWallpaperById(w.id)) setCustomId(null); }}>
                {w.poster || w.image ? <img src={w.poster ?? w.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover"/>
                  : w.video ? <video src={`${w.video}#t=1`} muted playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover"/>
                  : <span className="absolute inset-0" style={{ background: w.css }}/>}
                {blocked && <Lock className="absolute bottom-2 right-2 h-4 w-4 text-white"/>}
                {active && <Check className="absolute bottom-2 right-2 h-5 w-5 rounded-full bg-primary p-0.5 text-primary-foreground"/>}
              </button>
              <p className="mt-1 truncate text-xs capitalize opacity-80">{w.name.toLowerCase()}</p>
            </div>;
          })}
        </div>
      </div>
    </div>
  </div>;
}
