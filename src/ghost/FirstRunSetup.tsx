import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Camera, Check, LockKeyhole, Search, UserRound } from "lucide-react";
import { GhostLogo } from "./GhostLogo";
import { PatternLock } from "./PatternLock";
import { deviceLockMethod, saveDeviceProfile, setDeviceLock, validateLock, verifyDeviceLock, type LockMethod } from "./deviceProfile";

type Area = "Americas" | "Europe" | "Asia" | "Africa" | "Oceania";
const CITIES: [string, string, Area, string, string][] = [
  ["New York", "🇺🇸", "Americas", "en-US", "America/New_York"], ["Los Angeles", "🇺🇸", "Americas", "en-US", "America/Los_Angeles"],
  ["Chicago", "🇺🇸", "Americas", "en-US", "America/Chicago"], ["Toronto", "🇨🇦", "Americas", "en-CA", "America/Toronto"],
  ["Mexico City", "🇲🇽", "Americas", "es-MX", "America/Mexico_City"], ["São Paulo", "🇧🇷", "Americas", "pt-BR", "America/Sao_Paulo"],
  ["London", "🇬🇧", "Europe", "en-GB", "Europe/London"], ["Paris", "🇫🇷", "Europe", "fr-FR", "Europe/Paris"],
  ["Berlin", "🇩🇪", "Europe", "de-DE", "Europe/Berlin"], ["Madrid", "🇪🇸", "Europe", "es-ES", "Europe/Madrid"],
  ["Stockholm", "🇸🇪", "Europe", "sv-SE", "Europe/Stockholm"], ["Istanbul", "🇹🇷", "Europe", "tr-TR", "Europe/Istanbul"],
  ["Dubai", "🇦🇪", "Asia", "ar-AE", "Asia/Dubai"], ["Riyadh", "🇸🇦", "Asia", "ar-SA", "Asia/Riyadh"],
  ["Karachi", "🇵🇰", "Asia", "en-PK", "Asia/Karachi"], ["Delhi", "🇮🇳", "Asia", "en-IN", "Asia/Kolkata"],
  ["Tokyo", "🇯🇵", "Asia", "ja-JP", "Asia/Tokyo"], ["Seoul", "🇰🇷", "Asia", "ko-KR", "Asia/Seoul"],
  ["Casablanca", "🇲🇦", "Africa", "fr-MA", "Africa/Casablanca"], ["Algiers", "🇩🇿", "Africa", "ar-DZ", "Africa/Algiers"],
  ["Cairo", "🇪🇬", "Africa", "ar-EG", "Africa/Cairo"], ["Lagos", "🇳🇬", "Africa", "en-NG", "Africa/Lagos"],
  ["Sydney", "🇦🇺", "Oceania", "en-AU", "Australia/Sydney"], ["Auckland", "🇳🇿", "Oceania", "en-NZ", "Pacific/Auckland"],
];
const AREAS = ["All", "Americas", "Europe", "Asia", "Africa", "Oceania"] as const;
const field = "w-full rounded-2xl setup-tile px-4 py-3.5 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring";
const greeting = (d: Date) => d.getHours() < 12 ? "Good morning" : d.getHours() < 18 ? "Good afternoon" : "Good evening";
const timeIn = (d: Date, tz: string, h12 = true) => d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: h12, timeZone: tz });

export function FirstRunSetup({ onDone }: { onDone: () => void }) {
  const reduced = useReducedMotion();
  const [existingLock] = useState(() => deviceLockMethod());
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("");
  const [region, setRegion] = useState("device");
  const [locale, setLocale] = useState(navigator.language || "en-GB");
  const [zone, setZone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [area, setArea] = useState<(typeof AREAS)[number]>("All");
  const [hour12, setHour12] = useState(true);
  const [method, setMethod] = useState<LockMethod>("password");
  const [secret, setSecret] = useState("");
  const [confirm, setConfirm] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const photo = useRef<HTMLInputElement>(null);
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 15000); return () => clearInterval(t); }, []);

  const choosePhoto = async (file: File) => {
    setError(""); setPhotoBusy(true);
    try {
      if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 10 * 1024 * 1024) throw new Error("Choose a JPG, PNG or WebP photo under 10 MB.");
      const image = await createImageBitmap(file); const canvas = document.createElement("canvas"); canvas.width = canvas.height = 256;
      const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Photo could not be opened.");
      const side = Math.min(image.width, image.height); ctx.drawImage(image, (image.width-side)/2, (image.height-side)/2, side, side, 0, 0, 256, 256); image.close(); setAvatar(canvas.toDataURL("image/webp", 0.85));
    } catch (e) { setError(e instanceof Error ? e.message : "Photo could not be opened."); } finally { setPhotoBusy(false); }
  };
  const finish = async (noLock = false) => {
    setError("");
    if (!noLock && existingLock === "none" && (!validateLock(method, secret) || secret !== confirm)) { setError("Check your lock and confirmation."); return; }
    setBusy(true);
    try {
      if (existingLock !== "none") { if (!await verifyDeviceLock(secret)) { setError("Your current lock is incorrect."); return; } }
      else if (!noLock) await setDeviceLock(method, secret);
      saveDeviceProfile({ version: 1, name: name.trim() || "User", avatar, locale, timeZone: zone, hour12 }); onDone();
    } catch { setError("Your settings could not be saved. Allow browser storage and try again."); }
    finally { setBusy(false); }
  };
  const go = (n: number) => { setStep(n); setError(""); };
  const canSkip = step < 3 || existingLock === "none";
  const skip = () => step < 3 ? go(step + 1) : void finish(true);
  const display = name.trim() || "User";
  const cities = CITIES.filter(c => (area === "All" || c[2] === area) && `${c[0]} ${c[4]}`.toLowerCase().includes(search.toLowerCase()));
  const strength = Math.min(3, Math.floor(secret.length / (method === "pattern" ? 2 : 3)));
  const ready = step !== 3 || (existingLock === "none" ? validateLock(method, secret) && secret === confirm : secret.length > 0);

  return <section role="dialog" aria-modal="true" aria-label="Welcome to GhostOS" data-no-ctx className="setup-screen setup-stars fixed inset-0 z-[10000] overflow-y-auto text-foreground">
    <div className="relative mx-auto flex min-h-full w-full max-w-[760px] items-center px-4 py-8">
      <motion.div initial={{ opacity: 0, scale: reduced ? 1 : 0.97, y: reduced ? 0 : 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className="setup-card w-full rounded-[32px] px-6 pb-8 pt-7 sm:px-11">
        <header className="relative mb-6 flex flex-col items-center gap-4">
          <div className="flex items-center gap-3"><GhostLogo size={30} glow={false} /><span className="font-display text-2xl font-bold tracking-wide">GHOSTOS</span></div>
          {canSkip && <button onClick={skip} disabled={busy} className="absolute right-0 top-1.5 text-sm text-muted-foreground transition hover:text-foreground">Skip</button>}
          <div aria-label={`Step ${step + 1} of 4`} className="flex gap-2">{[0,1,2,3].map(i => <span key={i} className={`h-1.5 rounded-full transition-all ${i === step ? "w-14 bg-foreground" : i < step ? "w-6 bg-muted-foreground" : "w-6 bg-muted"}`} />)}</div>
        </header>
        <AnimatePresence mode="wait"><motion.div key={step} initial={{ opacity: 0, x: reduced ? 0 : 18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: reduced ? 0 : -18 }} transition={{ duration: reduced ? 0 : 0.22 }}>
          {step === 0 && <div className="space-y-5">
            <h1 className="font-display text-3xl font-bold">Your profile</h1>
            <div className="flex items-center gap-6">
              <button aria-label="Upload profile photo" onClick={() => photo.current?.click()} disabled={photoBusy} className="setup-tile relative grid size-24 shrink-0 place-items-center overflow-hidden rounded-full text-3xl font-bold">{avatar ? <img src={avatar} alt="Your profile" className="absolute inset-0 size-full object-cover" /> : display[0]?.toUpperCase()}</button>
              <div className="space-y-2"><p className="text-sm text-muted-foreground">Profile picture</p><div className="flex gap-2"><button onClick={() => photo.current?.click()} disabled={photoBusy} className="setup-tile flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold"><Camera className="size-4" />{photoBusy ? "Opening…" : "Upload photo"}</button>{avatar && <button onClick={() => setAvatar("")} className="rounded-full px-3 text-sm text-muted-foreground hover:text-foreground">Remove</button>}</div></div>
            </div>
            <input ref={photo} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={e => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void choosePhoto(f); }} />
            <label className="relative block"><UserRound className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input autoFocus aria-label="Your name" maxLength={40} placeholder="Enter your name" value={name} onChange={e => setName(e.target.value)} className={`${field} pl-11`} /></label>
            <div className="setup-tile flex items-center justify-between rounded-2xl px-5 py-4"><span className="font-bold">{greeting(now)}, {display}</span><span className="font-mono text-sm text-muted-foreground">{now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</span></div>
          </div>}
          {step === 1 && <div className="space-y-4">
            <h1 className="font-display text-3xl font-bold">Region</h1>
            <label className="relative block"><Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input aria-label="Search city or country" placeholder="Search city or country" value={search} onChange={e => setSearch(e.target.value)} className={`${field} pl-11`} /></label>
            <div className="flex flex-wrap gap-2">{AREAS.map(a => <button key={a} aria-pressed={area === a} onClick={() => setArea(a)} className="setup-tile rounded-full px-4 py-2 text-sm font-semibold">{a}</button>)}</div>
            <div className="grid max-h-[262px] grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
              <button aria-pressed={region === "device"} onClick={() => { setRegion("device"); setLocale(navigator.language); setZone(Intl.DateTimeFormat().resolvedOptions().timeZone); }} className="setup-tile flex items-center gap-3 rounded-2xl px-4 py-3.5 text-left sm:col-span-2"><span className="text-lg">📍</span><span className="min-w-0 flex-1 truncate font-bold">This device · {Intl.DateTimeFormat().resolvedOptions().timeZone.replaceAll("_", " ")}</span><span className="font-mono text-sm opacity-70">{timeIn(now, Intl.DateTimeFormat().resolvedOptions().timeZone)}</span></button>
              {cities.map(([city, flag, , loc, tz]) => <button key={city} aria-pressed={region === city} onClick={() => { setRegion(city); setLocale(loc); setZone(tz); }} className="setup-tile flex items-center gap-3 rounded-2xl px-4 py-3.5 text-left"><span className="text-lg">{flag}</span><span className="min-w-0 flex-1 truncate font-bold">{city}</span><span className="font-mono text-sm opacity-70">{timeIn(now, tz)}</span></button>)}
              {!cities.length && <p className="py-6 text-center text-sm text-muted-foreground sm:col-span-2">No city matches “{search}”.</p>}
            </div>
          </div>}
          {step === 2 && <div className="space-y-5">
            <h1 className="font-display text-3xl font-bold">Clock format</h1>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{[true, false].map(t => <button key={String(t)} aria-pressed={hour12 === t} onClick={() => setHour12(t)} className="setup-tile flex flex-col items-start gap-1 rounded-3xl px-7 py-6 text-left transition"><span className="font-display text-4xl font-bold">{timeIn(now, zone, t)}</span><span className="mt-2 font-semibold">{t ? "Normal (12H)" : "Military (24H)"}</span><span className="text-xs opacity-60">{t ? "AM / PM · e.g. 9:00 PM" : "24-Hour · e.g. 21:00"}</span></button>)}</div>
          </div>}
          {step === 3 && <div className="space-y-5">
            <h1 className="flex items-center gap-3 font-display text-3xl font-bold"><LockKeyhole className="size-6" />Security</h1>
            {existingLock !== "none" ? <div className="space-y-3"><p className="text-sm text-muted-foreground">Keep your existing lock. Enter it to finish setup.</p>{existingLock === "pattern" ? <div className="flex justify-center"><PatternLock value={secret} onChange={setSecret} /></div> : <input aria-label="Current device lock" type="password" maxLength={128} value={secret} onChange={e => setSecret(e.target.value)} className={field} />}</div> : <>
              <div className="setup-tile grid grid-cols-3 gap-1 rounded-2xl p-1.5">{(["password", "pin", "pattern"] as const).map(m => <button key={m} aria-pressed={method === m} onClick={() => { setMethod(m); setSecret(""); setConfirm(""); setConfirming(false); setError(""); }} className="rounded-xl py-2.5 text-sm font-semibold capitalize aria-pressed:bg-foreground aria-pressed:text-background">{m === "pin" ? "PIN" : m}</button>)}</div>
              {method === "pattern" ? <div className="flex flex-col items-center gap-3"><p className="text-xs text-muted-foreground">{confirming ? "Repeat your pattern" : "Connect at least 4 dots"}</p><PatternLock value={confirming ? confirm : secret} onChange={v => confirming ? setConfirm(v) : setSecret(v)} />{!confirming ? <button disabled={!validateLock("pattern", secret)} onClick={() => setConfirming(true)} className="setup-tile rounded-full px-4 py-2 text-sm font-semibold disabled:opacity-40">Confirm pattern</button> : <button onClick={() => { setConfirming(false); setSecret(""); setConfirm(""); }} className="setup-tile rounded-full px-4 py-2 text-sm">Reset</button>}</div>
              : <div className="space-y-3"><input aria-label={method === "pin" ? "PIN" : "Password"} type="password" inputMode={method === "pin" ? "numeric" : "text"} maxLength={method === "pin" ? 8 : 128} autoComplete="new-password" placeholder={method === "pin" ? "PIN (4–8 digits)" : "Password (4+ characters)"} value={secret} onChange={e => setSecret(e.target.value)} className={field} /><input aria-label="Confirm lock" type="password" inputMode={method === "pin" ? "numeric" : "text"} maxLength={128} autoComplete="new-password" placeholder="Confirm" value={confirm} onChange={e => setConfirm(e.target.value)} className={field} /></div>}
              <div className="flex items-center gap-2">{[1,2,3].map(i => <span key={i} className={`h-1 flex-1 rounded-full ${strength >= i ? "bg-primary" : "bg-muted"}`} />)}<span className="ml-2 w-28 text-right text-xs font-semibold text-muted-foreground">{["Too short", "Weak", "Good", "Strong"][strength]}</span></div>
              <p className="text-xs text-muted-foreground">Saved only in this browser — a screen lock, not file encryption. Use Skip for no lock.</p>
            </>}
          </div>}
        </motion.div></AnimatePresence>
        {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
        <footer className="mt-7 flex items-center justify-between">
          {step > 0 ? <button disabled={busy} onClick={() => go(step - 1)} className="setup-tile flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold text-muted-foreground"><ArrowLeft className="size-4" />Back</button> : <span />}
          <button disabled={busy || photoBusy || !ready} onClick={() => step === 3 ? void finish() : go(step + 1)} className="setup-cta flex items-center gap-2 rounded-full px-8 py-4 text-base font-bold transition hover:scale-[1.02] disabled:opacity-40">{busy ? "Saving…" : step === 3 ? <>Finish<Check className="size-4" /></> : <>Continue<ArrowRight className="size-4" /></>}</button>
        </footer>
      </motion.div>
    </div>
  </section>;
}
