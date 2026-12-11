import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUp, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGhost, WALLPAPERS } from "./store";
import { GhostLogo } from "./GhostLogo";
import { usePersonalization } from "./PersonalizationProvider";
import { checkLockPassword, hasLockPassword } from "./mods";
import { clockOptions, deviceLockMethod, useDeviceProfile } from "./deviceProfile";
import { PatternLock } from "./PatternLock";

export function LockScreen() {
  const { locked, setLocked, wallpaperId, wallpaper } = useGhost();
  const { customImage } = usePersonalization();
  const profile = useDeviceProfile();
  const [now, setNow] = useState<Date | null>(null);
  const [unlocking, setUnlocking] = useState(false);
  const [needPw, setNeedPw] = useState(false);
  const method = needPw ? deviceLockMethod() : "none";
  const [pw, setPw] = useState("");
  const [pwError, setPwError] = useState(false);
  useEffect(() => { if (locked) { setNeedPw(hasLockPassword()); setPw(""); setPwError(false); } }, [locked]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wp = useMemo(() => WALLPAPERS.find(w => w.id === wallpaperId), [wallpaperId]);
  useEffect(() => { const tick = () => setNow(new Date()); tick(); const interval = setInterval(tick, 1000); return () => { clearInterval(interval); if (timer.current) clearTimeout(timer.current); }; }, []);
  useEffect(() => {
    if (!locked) return;
    const unlock = (event: KeyboardEvent) => { if (hasLockPassword()) return; if (["Enter", " ", "ArrowUp"].includes(event.key)) { event.preventDefault(); setLocked(false); } };
    window.addEventListener("keydown", unlock);
    return () => window.removeEventListener("keydown", unlock);
  }, [locked, setLocked]);
  const tryPassword = async () => { try { if (await checkLockPassword(pw)) { setNeedPw(false); setPw(""); setUnlocking(true); timer.current = setTimeout(() => { setLocked(false); setUnlocking(false); }, 400); } else { setPwError(true); setPw(""); } } catch { setPwError(true); } };
  const unlock = () => {
    if (unlocking) return;
    if (hasLockPassword()) return;
    setUnlocking(true);
    timer.current = setTimeout(() => { setLocked(false); setUnlocking(false); }, 400);
  };
  return <AnimatePresence>{locked && <motion.div role="dialog" aria-label="GhostOS lock screen" data-no-ctx initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }} className="lock-screen fixed inset-0 z-[9900] overflow-hidden select-none" onClick={unlock}>
    <div className="absolute inset-0" style={{ background: wallpaper }}/>
    {customImage ? <img src={customImage.url} alt="" className="absolute inset-0 h-full w-full object-cover"/> : wp?.video && <video className="absolute inset-0 h-full w-full object-cover" src={wp.video} autoPlay muted loop playsInline/>}
    <div className="lock-screen-shade absolute inset-0"/>
    <motion.div animate={{ opacity: unlocking ? 0 : 1, y: unlocking ? -24 : 0 }} className="relative flex h-full flex-col items-center justify-between px-6 py-8 text-chrome-foreground">
      <div className="flex items-center gap-3"><GhostLogo size={28}/><span className="text-xs font-medium">GhostOS</span><LockKeyhole className="ml-2 h-3 w-3 text-chrome-muted"/></div>
      <div className="lock-clock text-center"><div className="mb-5 text-xs font-semibold text-chrome-muted">{now?.toLocaleDateString(profile?.locale || "en-GB", { weekday: "long", day: "numeric", month: "long", ...(profile ? { timeZone: profile.timeZone } : {}) }).toUpperCase()}</div><div className="lock-clock-time">{now?.toLocaleTimeString(profile?.locale || "en-GB", clockOptions(profile))}</div>{!needPw && <div className="mt-5 flex flex-col items-center gap-2">{profile?.avatar ? <img src={profile.avatar} alt="Your profile" className="size-12 rounded-full object-cover" /> : <GhostLogo size={40} glow={false}/>}<span className="text-sm">{profile?.name}</span></div>}</div>
      {needPw ? <form onClick={e => e.stopPropagation()} onSubmit={e => { e.preventDefault(); void tryPassword(); }} className="desktop-panel flex w-[min(20rem,90vw)] flex-col items-center gap-3 rounded-3xl p-6 shadow-2xl"><div className="flex flex-col items-center gap-2">{profile?.avatar ? <img src={profile.avatar} alt="" className="size-14 rounded-full object-cover" /> : <GhostLogo size={44} glow={false}/>}<span className="font-display text-base">{profile?.name || "Welcome back"}</span></div>{method === "pattern" ? <PatternLock value={pw} onChange={v => { setPw(v); setPwError(false); }} /> : <motion.input key={pwError ? "err" : "ok"} animate={pwError ? { x: [0, -10, 10, -6, 6, 0] } : {}} transition={{ duration: 0.35 }} autoFocus type="password" inputMode={method === "pin" ? "numeric" : "text"} maxLength={128} aria-label={method === "pin" ? "PIN" : "Password"} value={pw} onChange={e => { setPw(e.target.value); setPwError(false); }} placeholder={method === "pin" ? "Enter PIN" : "Enter password"} className="desktop-panel w-64 rounded-full px-5 py-3 text-center text-sm outline-none text-chrome-foreground placeholder:text-chrome-muted"/>}<Button type="submit" variant="desktop" size="sm" className="w-full rounded-full">Unlock</Button><span role="status" className="text-xs text-chrome-muted">{pwError ? "Incorrect lock — try again" : ""}</span><button type="button" className="text-xs text-chrome-muted underline-offset-4 hover:underline" onClick={() => { if (window.confirm("Forgot your lock? This removes the lock from this device. Your files and settings stay.")) { localStorage.removeItem("ghost.deviceLock.v1"); localStorage.removeItem("ghost.lockPassword.v1"); window.location.reload(); } }}>Forgot {method === "pin" ? "PIN" : method === "pattern" ? "pattern" : "password"}?</button></form> : <Button variant="desktop" aria-label="Unlock GhostOS" className="lock-unlock flex h-auto flex-col gap-3 rounded-full px-8 py-4" onClick={event => { event.stopPropagation(); unlock(); }}><ArrowUp className="h-5 w-5"/><span className="text-xs font-normal">Unlock</span></Button>}
    </motion.div>
  </motion.div>}</AnimatePresence>;
}
