import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Music2, Pause, Play, SkipBack, SkipForward, X } from "lucide-react";
import { useMusic, fmtTime } from "./music";
import { useGhost } from "./store";

/**
 * Desktop Now Playing widget — Obsidian glass mini-player pinned to the right
 * edge. Visible whenever Ghost Music has an active track, even when the app
 * window is closed or minimized.
 */
export function NowPlayingWidget() {
  const { track, playing, position, duration, buffering, toggle, next, prev, stop } = useMusic();
  const { openApp, hasFullscreen, windows, showLauncher } = useGhost();

  const total = duration || track?.duration || 0;
  const progress = total ? Math.min(100, (position / total) * 100) : 0;


  const shown = !hasFullscreen && !showLauncher && !windows.some(w => !w.minimized);
  return (
    <AnimatePresence>
      {shown && (
        <motion.div initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24 }} transition={{ type: "spring", stiffness: 320, damping: 30 }} className="fixed right-4 top-14 z-40 w-[300px] max-w-[calc(100vw-24px)] select-none">
          <div className="mb-1.5 flex justify-between px-1 text-[10px] font-semibold uppercase tracking-widest text-chrome-muted"><span>Media</span><span>{track ? (playing ? "Now playing" : "Paused") : "Idle"}</span></div>
          <div className="group desktop-panel rounded-2xl p-3">
            <div className="flex items-center gap-3">
              <button onClick={() => openApp("music", "Ghost Music")} aria-label="Open Ghost Music" className="size-11 shrink-0 overflow-hidden rounded-xl bg-chrome-hover">
                {track?.cover ? <img src={track.cover} alt="" className="h-full w-full object-cover" /> : track ? <span className={`block h-full w-full bg-gradient-to-br ${track.art}`} /> : <Music2 className="m-auto h-5 w-5 text-chrome-muted" />}
              </button>
              <button onClick={() => openApp("music", "Ghost Music")} className="min-w-0 flex-1 text-left">
                <div className="truncate text-[13px] font-semibold text-chrome-foreground">{track?.title ?? "Not playing"}</div>
                <div className="truncate text-[11px] text-chrome-muted">{track?.artist ?? "Ghost Music"}</div>
              </button>
              {track && <>
                <button onClick={prev} className="text-chrome-muted hover:text-chrome-foreground" aria-label="Previous track"><SkipBack className="h-4 w-4" /></button>
                <button onClick={toggle} className="flex size-8 items-center justify-center rounded-full bg-chrome-foreground text-chrome-panel" aria-label={playing ? "Pause" : "Play"}>{buffering ? <Loader2 className="h-4 w-4 animate-spin" /> : playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</button>
                <button onClick={next} className="text-chrome-muted hover:text-chrome-foreground" aria-label="Next track"><SkipForward className="h-4 w-4" /></button>
                <button onClick={stop} className="text-chrome-muted opacity-0 group-hover:opacity-100" aria-label="Dismiss"><X className="h-3.5 w-3.5" /></button>
              </>}
            </div>
            {track && <div className="mt-2.5 flex items-center gap-2 text-[10px] tabular-nums text-chrome-muted"><span>{fmtTime(position)}</span><div className="h-[3px] flex-1 overflow-hidden rounded-full bg-chrome-hover"><div className="h-full rounded-full bg-chrome-foreground" style={{ width: `${progress}%` }} /></div><span>{fmtTime(total)}</span></div>}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
