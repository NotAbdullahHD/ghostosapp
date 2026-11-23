import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import { X, Monitor } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGhost } from "./store";
import { AppIcon } from "./AppIcon";

export function TaskView({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { windows, updateWindow, focusWindow, closeWindow } = useGhost();
  useEffect(() => {
    if (!open) return;
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [open, onClose]);
  return <AnimatePresence>{open && <motion.div role="dialog" aria-modal="true" aria-label="Task view" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="desktop-task-view fixed inset-0 z-[850] overflow-auto p-6 text-foreground">
    <header className="mx-auto mb-6 mt-8 flex max-w-4xl items-center justify-between"><h2 className="flex items-center gap-3 text-xl font-semibold"><Monitor />Task view <span className="text-sm font-normal text-muted-foreground">{windows.length} open</span></h2><Button autoFocus variant="desktop" size="icon" aria-label="Close task view" title="Close task view" onClick={onClose}><X /></Button></header>
    <div className="mx-auto grid max-w-4xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{[...windows].sort((a, b) => b.z - a.z).map(w => <div key={w.id} className="relative rounded-lg border border-border bg-surface">
      <Button variant="desktop" className="h-40 w-full flex-col gap-4 whitespace-normal p-5" onClick={() => { updateWindow(w.id, { minimized: false }); focusWindow(w.id); onClose(); }}><AppIcon id={w.appId} size={48} /><span className="max-w-full truncate">{w.title}</span><span className="text-xs text-muted-foreground">{w.minimized ? "Minimized" : w.maximized ? "Maximized" : "Open"}</span></Button>
      <Button variant="desktop" size="icon" aria-label={`Close ${w.title}`} title={`Close ${w.title}`} className="absolute right-1 top-1 size-7" onClick={() => closeWindow(w.id)}><X /></Button>
    </div>)}</div>
    {!windows.length && <p className="py-16 text-center text-muted-foreground">No open windows</p>}
  </motion.div>}</AnimatePresence>;
}