import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Camera, Check, Globe2, LockKeyhole, UserRound, Clock3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GhostLogo } from "./GhostLogo";
import { PatternLock } from "./PatternLock";
import { deviceLockMethod, saveDeviceProfile, setDeviceLock, validateLock, verifyDeviceLock, type LockMethod } from "./deviceProfile";

import { useGhost, WALLPAPERS } from "./store";
import { AnimatedWallpaperLayer } from "./AnimatedWallpaperLayer";

const REGIONS = [
  ["United States", "en-US", "America/New_York"], ["United Kingdom", "en-GB", "Europe/London"],
  ["France", "fr-FR", "Europe/Paris"], ["Germany", "de-DE", "Europe/Berlin"],
  ["Morocco", "fr-MA", "Africa/Casablanca"], ["Algeria", "ar-DZ", "Africa/Algiers"],
  ["Saudi Arabia", "ar-SA", "Asia/Riyadh"], ["India", "en-IN", "Asia/Kolkata"],
  ["Pakistan", "en-PK", "Asia/Karachi"], ["Japan", "ja-JP", "Asia/Tokyo"],
  ["Australia", "en-AU", "Australia/Sydney"], ["Brazil", "pt-BR", "America/Sao_Paulo"],
] as const;
const TITLES = ["Make yourself at home.", "A little closer to home.", "Time, your way.", "Your space. Your lock."];
const LABELS = ["Profile", "Region", "Clock", "Security"];
const field = "w-full rounded-lg border border-input bg-surface px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring";
export function FirstRunSetup({ onDone }: { onDone: () => void }) {
  const reduced = useReducedMotion();
  const { wallpaperId, wallpaper } = useGhost();
  const [existingLock] = useState(() => deviceLockMethod());
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("");
  const [region, setRegion] = useState("device");
  const [locale, setLocale] = useState(navigator.language || "en-GB");
  const [zone, setZone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [hour12, setHour12] = useState(false);
  const [method, setMethod] = useState<LockMethod>(() => deviceLockMethod() === "none" ? "none" : "password");
  const [secret, setSecret] = useState("");
  const [confirm, setConfirm] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const photo = useRef<HTMLInputElement>(null);
  const choosePhoto = async (file: File) => {
    setError(""); setPhotoBusy(true);
    try {
      if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 10 * 1024 * 1024) throw new Error("Choose a JPG, PNG or WebP photo under 10 MB.");
      const image = await createImageBitmap(file); const canvas = document.createElement("canvas"); canvas.width = canvas.height = 256;
      const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Photo could not be opened.");
      const side = Math.min(image.width, image.height); ctx.drawImage(image, (image.width-side)/2, (image.height-side)/2, side, side, 0, 0, 256, 256); image.close(); setAvatar(canvas.toDataURL("image/webp", 0.85));
    } catch (e) { setError(e instanceof Error ? e.message : "Photo could not be opened."); } finally { setPhotoBusy(false); }
  };
  const finish = async () => {
    setError("");
    if (existingLock === "none" && (!validateLock(method, secret) || secret !== confirm)) { setError("Check your lock and confirmation."); return; }
    setBusy(true);
    try { if (existingLock !== "none") { if (!await verifyDeviceLock(secret)) { setError("Your current lock is incorrect."); return; } } else { await setDeviceLock(method, secret); } saveDeviceProfile({ version: 1, name: name.trim(), avatar, locale, timeZone: zone, hour12 }); onDone(); }
    catch { setError("Your settings could not be saved. Allow browser storage and try again."); }
    finally { setBusy(false); }
  };
  return <section role="dialog" aria-modal="true" aria-label="Welcome to GhostOS" data-no-ctx className="setup-screen fixed inset-0 z-[10000] overflow-y-auto text-foreground">
    <div className="fixed inset-0 pointer-events-none" style={{ background: wallpaper }}><AnimatedWallpaperLayer wallpaper={WALLPAPERS.find(w => w.id === wallpaperId)} /></div>
    <div className="setup-shade absolute inset-0 pointer-events-none" />
    <div className="relative mx-auto flex min-h-full w-full max-w-lg flex-col justify-center px-6 py-8 sm:px-10">
      <header className="mb-7 flex items-center justify-between"><div className="flex items-center gap-3"><GhostLogo size={30} glow={false} /><span className="text-base font-semibold">GhostOS</span></div><span className="text-xs text-muted-foreground">Welcome home</span></header>
      <nav aria-label="Setup progress" className="mb-7 flex gap-2">{LABELS.map((label, i) => <div key={label} className="flex-1"><div className={`mb-2 h-0.5 ${i <= step ? "bg-primary" : "bg-border"}`} /><span className={`text-xs ${i === step ? "text-foreground" : "text-muted-foreground"}`}>{label}</span></div>)}</nav>
      <AnimatePresence mode="wait"><motion.div key={step} initial={{ opacity: 0, x: reduced ? 0 : 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: reduced ? 0 : -16 }} transition={{ duration: reduced ? 0 : 0.2 }}>
        <div className="mb-5 flex items-center gap-3 text-primary">{step === 0 ? <UserRound className="size-5" /> : step === 1 ? <Globe2 className="size-5" /> : step === 2 ? <Clock3 className="size-5" /> : <LockKeyhole className="size-5" />}<h1 className="text-2xl font-semibold text-foreground">{TITLES[step]}</h1></div>
        {step === 0 && <div className="space-y-5"><div className="flex items-center gap-5"><Button variant="desktop" aria-label="Upload profile photo" className="relative size-20 shrink-0 overflow-hidden rounded-full border border-chrome-border" onClick={() => photo.current?.click()} disabled={photoBusy}>{avatar ? <img src={avatar} alt="Your profile" className="absolute inset-0 size-full object-cover" /> : <UserRound className="size-8" />}</Button><div className="space-y-1"><Button variant="ghost" size="sm" onClick={() => photo.current?.click()} disabled={photoBusy}><Camera className="size-4" />{photoBusy ? "Opening photo…" : "Choose a photo"}</Button>{avatar && <Button variant="ghost" size="sm" onClick={() => setAvatar("")}>Remove</Button>}</div></div><input ref={photo} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={e => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void choosePhoto(f); }} /><label className="block space-y-2"><span className="text-sm text-muted-foreground">Your name</span><input autoFocus aria-label="Your name" maxLength={40} placeholder="What should we call you?" value={name} onChange={e => setName(e.target.value)} className={field} /></label><p className="text-sm text-muted-foreground">{name.trim() ? `Welcome, ${name.trim()}.` : "A desktop that feels like yours."}</p></div>}
        {step === 1 && <div className="space-y-3"><input aria-label="Search regions" placeholder="Search regions" value={search} onChange={e => setSearch(e.target.value)} className={field} /><div className="grid max-h-44 grid-cols-2 gap-2 overflow-y-auto pr-1"><Button variant={region === "device" ? "secondary" : "ghost"} aria-pressed={region === "device"} className="col-span-2 justify-start" onClick={() => { setRegion("device"); setLocale(navigator.language); setZone(Intl.DateTimeFormat().resolvedOptions().timeZone); }}>Device region {region === "device" && <Check className="ml-auto size-4 text-primary" />}</Button>{REGIONS.filter(r => r[0].toLowerCase().includes(search.toLowerCase())).map(([label, loc, tz]) => <Button key={label} variant={region === label ? "secondary" : "ghost"} aria-pressed={region === label} className="h-auto justify-start whitespace-normal py-2 text-left text-xs" onClick={() => { setRegion(label); setLocale(loc); setZone(tz); }}>{label}{region === label && <Check className="ml-auto size-3 shrink-0 text-primary" />}</Button>)}</div><label className="block space-y-2"><span className="text-xs text-muted-foreground">Time zone</span><select aria-label="Time zone" className={field} value={zone} onChange={e => setZone(e.target.value)}>{Array.from(new Set([zone, ...Intl.supportedValuesOf("timeZone")])).map(tz => <option key={tz} value={tz}>{tz.replaceAll("_", " ")}</option>)}</select></label></div>}
        {step === 2 && <div className="grid grid-cols-2 gap-3">{[true, false].map(twelve => <Button key={String(twelve)} variant="desktop" aria-pressed={hour12 === twelve} className={`h-28 flex-col items-start gap-2 rounded-lg border px-5 ${hour12 === twelve ? "border-primary bg-accent" : "border-border bg-secondary"}`} onClick={() => setHour12(twelve)}><span className="text-2xl font-medium">{twelve ? "6:08 PM" : "18:08"}</span><span className="text-xs text-muted-foreground">{twelve ? "12-hour clock" : "24-hour clock"}</span>{hour12 === twelve && <Check className="size-4 text-primary" />}</Button>)}</div>}
        {step === 3 && existingLock !== "none" && <div className="space-y-3"><p className="text-sm text-muted-foreground">Keep your existing lock. Enter it to finish setup.</p>{existingLock === "pattern" ? <PatternLock value={secret} onChange={setSecret} /> : <input aria-label="Current device lock" type="password" maxLength={128} value={secret} onChange={e => setSecret(e.target.value)} className={field} />}</div>}
        {step === 3 && existingLock === "none" && <div className="space-y-4"><div className="grid grid-cols-4 gap-1 rounded-lg bg-secondary p-1">{(["none", "password", "pin", "pattern"] as const).map(m => <Button key={m} variant={method === m ? "secondary" : "ghost"} size="sm" aria-pressed={method === m} className="px-1 text-xs capitalize" onClick={() => { setMethod(m); setSecret(""); setConfirm(""); setConfirming(false); setError(""); }}>{m === "none" ? "No lock" : m === "pin" ? "PIN" : m}</Button>)}</div>{method === "pattern" ? <div className="text-center"><p className="mb-3 text-xs text-muted-foreground">{confirming ? "Repeat your pattern" : "Connect at least 4 different points"}</p><PatternLock value={confirming ? confirm : secret} onChange={v => confirming ? setConfirm(v) : setSecret(v)} />{!confirming && <Button variant="secondary" size="sm" disabled={!validateLock("pattern", secret)} onClick={() => setConfirming(true)}>Confirm pattern</Button>}</div> : method !== "none" ? <div className="space-y-3"><input aria-label={method === "pin" ? "PIN" : "Password"} type="password" inputMode={method === "pin" ? "numeric" : "text"} maxLength={method === "pin" ? 8 : 128} autoComplete="new-password" placeholder={method === "pin" ? "PIN (4–8 digits)" : "Password (4+ characters)"} value={secret} onChange={e => setSecret(e.target.value)} className={field} /><input aria-label="Confirm lock" type="password" inputMode={method === "pin" ? "numeric" : "text"} maxLength={128} autoComplete="new-password" placeholder="Confirm" value={confirm} onChange={e => setConfirm(e.target.value)} className={field} /></div> : <p className="py-5 text-sm text-muted-foreground">Open your desktop without a password.</p>}<p className="text-xs leading-relaxed text-muted-foreground">Saved only in this browser. A screen lock, not file encryption. Keep your lock safe — there is no recovery code.</p></div>}
      </motion.div></AnimatePresence>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      <footer className="mt-6 flex items-center justify-between"><Button variant="ghost" disabled={step === 0 || busy} onClick={() => { setStep(s => s-1); setError(""); }}><ArrowLeft className="size-4" />Back</Button><Button disabled={busy || photoBusy || (step === 0 && !name.trim()) || (step === 3 && existingLock === "none" && (!validateLock(method, secret) || secret !== confirm))} onClick={() => { if (step === 3) void finish(); else { setStep(s => s+1); setError(""); } }}>{busy ? "Saving…" : step === 3 ? "Enter GhostOS" : "Continue"}<ArrowRight className="size-4" /></Button></footer>
    </div>
  </section>;
}