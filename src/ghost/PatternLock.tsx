import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { RotateCcw } from "lucide-react";

export function PatternLock({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const dragging = useRef(false);
  const current = useRef(value); current.current = value;
  const add = (n: string) => { if (!current.current.includes(n)) { current.current += n; onChange(current.current); } };
  return <div className="flex flex-col items-center gap-2">
    <div role="group" aria-label="Lock pattern" className="grid touch-none grid-cols-3 gap-3" onPointerMove={e => { if (!dragging.current) return; const target = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-pattern-point]"); const n = target?.getAttribute("data-pattern-point"); if (n && target && e.currentTarget.contains(target)) add(n); }} onPointerUp={() => { dragging.current = false; }} onPointerCancel={() => { dragging.current = false; }} onPointerLeave={() => { dragging.current = false; }}>
      {Array.from({ length: 9 }, (_, i) => String(i + 1)).map(n => <Button key={n} data-pattern-point={n} type="button" variant="desktop" aria-label={`Pattern point ${n}`} aria-pressed={value.includes(n)} className={`size-12 rounded-full ${value.includes(n) ? "bg-primary text-primary-foreground" : "bg-secondary"}`} onPointerDown={e => { e.preventDefault(); dragging.current = true; add(n); }} onPointerEnter={() => { if (dragging.current) add(n); }} onClick={e => { if (e.detail === 0) add(n); }}><span className="size-2 rounded-full bg-current" /></Button>)}
    </div>
    <Button type="button" variant="ghost" size="sm" onClick={() => onChange("")}><RotateCcw className="size-3" />Clear pattern</Button>
  </div>;
}