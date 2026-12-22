import { Button } from "@/components/ui/button";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ESCAPE_HOLD_MS } from "./personalization";
import { AppIcon } from "./AppIcon";
import { OPEN_ANIMATIONS, useMods } from "./mods";
import { useGhost, type WindowState } from "./store";
import { X, Minus, Square, Maximize, Minimize2, Copy, PanelsTopLeft } from "lucide-react";

export function Window({ win, children }: { win: WindowState; children: ReactNode }) {
  const { windows, settings, focusWindow, closeWindow, toggleMinimize, toggleMaximize, toggleFullscreen, updateWindow } = useGhost();
  const mods = useMods();
  const reducedMotion = useReducedMotion();
  const animateWindows = !reducedMotion && settings.animationQuality !== "off" && mods.openAnimation !== "none";
  const openFrom = animateWindows ? OPEN_ANIMATIONS[mods.openAnimation]?.initial ?? OPEN_ANIMATIONS.zoom.initial : false;
  const dragStart = useRef<{ mx: number; my: number; x: number; y: number } | null>(null);
  const resizeStart = useRef<{ mx: number; my: number; w: number; h: number } | null>(null);
  const [snapHint, setSnapHint] = useState<null | "left" | "right" | "top">(null);
  const [dragging, setDragging] = useState(false);
  const [showLayouts, setShowLayouts] = useState(false);
  const snapTo = (column: number, columns: number) => {
    const width = (window.innerWidth - 16) / columns;
    updateWindow(win.id, { maximized: false, x: 8 + column * width, y: 42, width, height: window.innerHeight - 106 });
    setShowLayouts(false);
  };

  const [holdingEscape, setHoldingEscape] = useState(false);
  const nativeOwned = useRef(false);
  const leaveFullscreen = () => {
    toggleFullscreen(win.id);
    if (document.fullscreenElement && nativeOwned.current) void document.exitFullscreen().catch(() => {});
    nativeOwned.current = false;
    const keyboard = (navigator as Navigator & { keyboard?: { unlock?: () => void } }).keyboard;
    keyboard?.unlock?.();
  };
  const enterFullscreen = async () => {
    toggleFullscreen(win.id);
    try {
      if (!document.fullscreenElement) { await document.documentElement.requestFullscreen(); nativeOwned.current = true; }
      const keyboard = (navigator as Navigator & { keyboard?: { lock?: (keys: string[]) => Promise<void> } }).keyboard;
      await keyboard?.lock?.(["Escape"]);
    } catch { /* The in-app fullscreen remains usable when browser fullscreen is unavailable. */ }
  };
  useEffect(() => {
    if (!win.fullscreen) return;
    let hold: ReturnType<typeof setTimeout> | null = null;
    const cancel = () => { if (hold) clearTimeout(hold); hold = null; setHoldingEscape(false); };
    const down = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.repeat || hold) return;
      event.preventDefault(); setHoldingEscape(true);
      hold = setTimeout(() => { cancel(); toggleFullscreen(win.id); if (nativeOwned.current && document.fullscreenElement) void document.exitFullscreen().catch(() => {}); nativeOwned.current = false; }, ESCAPE_HOLD_MS);
    };
    const up = (event: KeyboardEvent) => { if (event.key === "Escape") cancel(); };
    const fullscreenChange = () => { if (!document.fullscreenElement && nativeOwned.current) { nativeOwned.current = false; cancel(); toggleFullscreen(win.id); } };
    window.addEventListener("keydown", down, true); window.addEventListener("keyup", up, true); window.addEventListener("blur", cancel); document.addEventListener("fullscreenchange", fullscreenChange);
    return () => { cancel(); window.removeEventListener("keydown", down, true); window.removeEventListener("keyup", up, true); window.removeEventListener("blur", cancel); document.removeEventListener("fullscreenchange", fullscreenChange); const keyboard = (navigator as Navigator & { keyboard?: { unlock?: () => void } }).keyboard; keyboard?.unlock?.(); };
  }, [win.fullscreen, win.id, toggleFullscreen]);

  useEffect(() => {
    let raf = 0;
    let pending: Partial<WindowState> | null = null;
    const flush = () => {
      raf = 0;
      if (pending) { updateWindow(win.id, pending); pending = null; }
    };
    const schedule = (patch: Partial<WindowState>) => {
      pending = pending ? { ...pending, ...patch } : patch;
      if (!raf) raf = requestAnimationFrame(flush);
    };

    const onMove = (e: MouseEvent) => {
      if (dragStart.current && !win.maximized && !win.fullscreen) {
        const dx = e.clientX - dragStart.current.mx;
        const dy = e.clientY - dragStart.current.my;
        schedule({
          x: Math.max(0, dragStart.current.x + dx),
          y: Math.max(0, dragStart.current.y + dy),
        });
        const nextHint = !mods.snapLayouts ? null :
          e.clientY <= 4 ? "top"
          : e.clientX <= 6 ? "left"
          : e.clientX >= window.innerWidth - 6 ? "right"
          : null;
        setSnapHint((h) => (h === nextHint ? h : nextHint));
      }
      if (resizeStart.current) {
        const dx = e.clientX - resizeStart.current.mx;
        const dy = e.clientY - resizeStart.current.my;
        schedule({
          width: Math.max(420, resizeStart.current.w + dx),
          height: Math.max(320, resizeStart.current.h + dy),
        });
      }
    };
    const onUp = () => {
      if (raf) { cancelAnimationFrame(raf); raf = 0; flush(); }
      if (dragStart.current && snapHint && mods.snapLayouts) {
        if (snapHint === "top") toggleMaximize(win.id);
        else {
          const W = window.innerWidth;
          const H = window.innerHeight - 106;
          updateWindow(win.id, {
            x: snapHint === "left" ? 0 : W / 2,
            y: 42, width: W / 2, height: H,
          });
        }
      }
      dragStart.current = null; resizeStart.current = null;
      setSnapHint(null); setDragging(false);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [win.id, win.maximized, win.fullscreen, updateWindow, snapHint, toggleMaximize, mods.snapLayouts]);

  const fullscreen = win.fullscreen;
  const maximized = win.maximized;
  // Active-window focus: the top-most visible window pops, others dim slightly.
  const topZ = windows.reduce((m, w) => (!w.minimized && w.z > m ? w.z : m), 0);
  const isActive = !win.minimized && win.z === topZ;
  const style = fullscreen
    ? { top: 0, left: 0, width: "100vw", height: "100vh" }
    : maximized
    ? { top: 42, left: 8, width: "calc(100vw - 16px)", height: "calc(100dvh - 106px)" }
    : { top: `clamp(42px, ${win.y}px, max(42px, calc(100dvh - 140px)))`, left: `clamp(8px, ${win.x}px, max(8px, calc(100vw - ${win.width}px - 8px)))`, width: `min(${win.width}px, calc(100vw - 16px))`, height: `min(${win.height}px, calc(100dvh - 140px))` };

  return (
    <>
      {snapHint && !fullscreen && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed pointer-events-none z-[550] rounded-2xl border-2 border-primary/50 bg-primary/10 backdrop-blur-md"
          style={
            snapHint === "top"
              ? { top: 42, left: 8, width: "calc(100vw - 16px)", height: "calc(100dvh - 106px)" }
              : snapHint === "left"
              ? { top: 42, left: 0, width: "50vw", height: "calc(100dvh - 106px)" }
              : { top: 42, left: "50vw", width: "50vw", height: "calc(100dvh - 106px)" }
          } />
      )}

      <motion.div
        key={win.id}
        initial={openFrom}
        animate={{
          opacity: win.minimized ? 0 : fullscreen ? 1 : mods.windowOpacity,
          scale: win.minimized && animateWindows ? 0.4 : (dragging && animateWindows ? 1.004 : 1),
          y: win.minimized && animateWindows ? 480 : 0,
          filter: mods.dimInactive && !isActive && !fullscreen ? "brightness(0.82) saturate(0.9)" : "brightness(1) saturate(1)",
          transition: dragging || !animateWindows
            ? { duration: 0 }
            : mods.openAnimation === "genie" ? { type: "spring", stiffness: 260, damping: 26 } : { duration: 0.32, ease: [0.22, 1, 0.36, 1] },
        }}
        exit={{ opacity: 0, scale: 0.94, y: 16, transition: { duration: 0.18, ease: [0.4, 0, 1, 1] } }}
        data-no-ctx
        inert={win.minimized}
        aria-hidden={win.minimized}
        role="region" aria-label={win.title}
        className={`absolute ${fullscreen ? "bg-background" : "desktop-window"} overflow-hidden flex flex-col will-change-transform`}
        style={{ ...style, zIndex: fullscreen ? 9999 : win.z, pointerEvents: win.minimized ? "none" : "auto" }}
        onMouseDown={() => focusWindow(win.id)}
      >
        {!fullscreen && (
          <div className="pointer-events-none absolute inset-0 rounded-lg" />
        )}

        {/* Title bar — hidden in fullscreen */}
        {!fullscreen && (
          <div
            className="desktop-window-title flex shrink-0 items-center justify-between px-3 h-10 select-none cursor-grab active:cursor-grabbing border-b border-chrome-border relative"
            onMouseDown={(e) => {
              if ((e.target as HTMLElement).closest("button")) return;
              dragStart.current = { mx: e.clientX, my: e.clientY, x: win.x, y: win.y };
              setDragging(true);
            }}
            onDoubleClick={() => toggleMaximize(win.id)}
          >
            <div className="flex min-w-0 items-center gap-2.5"><AppIcon id={win.appId} size={20}/><span className="truncate text-xs font-medium text-chrome-foreground">{win.title}</span></div>
            <div className="flex shrink-0 items-center gap-1">
              {mods.snapLayouts && <Button variant="desktop" size="icon" aria-label="Snap layouts" title="Snap layouts" aria-expanded={showLayouts} onClick={() => setShowLayouts(!showLayouts)} className="window-control"><PanelsTopLeft /></Button>}
              <Button variant="desktop" size="icon" aria-label="Minimize window" title="Minimize" onClick={() => toggleMinimize(win.id)} className="window-control"><Minus/></Button>
              <Button variant="desktop" size="icon" aria-label={maximized ? "Restore window" : "Maximize window"} title={maximized ? "Restore" : "Maximize"} onClick={() => toggleMaximize(win.id)} className="window-control">{maximized ? <Copy/> : <Square/>}</Button>
              <Button variant="desktop" size="icon" aria-label="Fullscreen" title="Fullscreen" onClick={() => { void enterFullscreen(); }} className="window-control"><Maximize/></Button>
              <span className="mx-1 h-4 w-px bg-chrome-border"/>
              <Button variant="desktop" size="icon" aria-label="Close window" title="Close" onClick={() => closeWindow(win.id)} className="window-control window-control-close"><X/></Button>
            </div>
          </div>
        )}

        {showLayouts && !fullscreen && mods.snapLayouts && <div role="dialog" aria-label="Snap layouts" className="absolute right-3 top-11 z-50 rounded-lg border border-chrome-border bg-popover p-3 shadow-lg">
          <div className="mb-2 flex items-center justify-between gap-6 text-xs text-chrome-muted"><span>Snap layouts</span><Button variant="desktop" size="icon" className="size-6" title="Close layouts" aria-label="Close layouts" onClick={() => setShowLayouts(false)}><X /></Button></div>
          <div className="flex gap-3">{[2, 3].map(columns => <div key={columns} className="flex h-16 w-28 gap-1">{Array.from({ length: columns }, (_, column) => <Button key={column} variant="desktop" aria-label={`Snap ${columns === 2 ? (column === 0 ? "left half" : "right half") : `column ${column + 1} of 3`}`} title={`Column ${column + 1} of ${columns}`} onClick={() => snapTo(column, columns)} className="h-full min-w-0 flex-1 rounded-sm border border-chrome-border bg-secondary p-0 hover:bg-primary/30" />)}</div>)}</div>
        </div>}

        {fullscreen && (
          <div className="fullscreen-exit fixed top-3 right-3 z-[10001]">
            <Button variant="desktop" onClick={leaveFullscreen} aria-label="Exit fullscreen" title="Exit fullscreen" className="desktop-panel relative overflow-hidden rounded-lg text-xs"><Minimize2/>{holdingEscape ? "Leaving fullscreen…" : "Exit fullscreen"}{holdingEscape && <span className="escape-progress absolute bottom-0 left-0 h-0.5 bg-primary"/>}</Button>
          </div>
        )}
        <div className="ghost-app-content flex-1 overflow-hidden relative">{children}</div>

        {!maximized && !fullscreen && (
          <div
            onMouseDown={(e) => { e.stopPropagation(); resizeStart.current = { mx: e.clientX, my: e.clientY, w: win.width, h: win.height }; }}
            className="absolute bottom-0 right-0 h-4 w-4 cursor-se-resize"
            aria-hidden
          />
        )}
      </motion.div>
    </>
  );
}
