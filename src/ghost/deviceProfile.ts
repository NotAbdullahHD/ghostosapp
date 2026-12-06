import { useEffect, useState } from "react";
import { z } from "zod";

export const PROFILE_KEY = "ghost.deviceProfile.v1";
const LOCK_KEY = "ghost.deviceLock.v1";
const LEGACY_KEY = "ghost.lockPassword.v1";
const EVENT = "ghost-device-profile";
export type LockMethod = "none" | "password" | "pin" | "pattern";
export const profileSchema = z.object({
  version: z.literal(1), name: z.string().trim().min(1).max(40),
  avatar: z.string().max(200000).refine(v => !v || /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v)),
  locale: z.string().max(40).refine(v => { try { new Intl.DateTimeFormat(v); return true; } catch { return false; } }),
  timeZone: z.string().max(100).refine(v => { try { new Intl.DateTimeFormat("en", { timeZone: v }); return true; } catch { return false; } }),
  hour12: z.boolean(),
});
export type DeviceProfile = z.infer<typeof profileSchema>;
export function readDeviceProfile(): DeviceProfile | null {
  try { return profileSchema.parse(JSON.parse(localStorage.getItem(PROFILE_KEY) || "null")); } catch { return null; }
}
export function saveDeviceProfile(profile: DeviceProfile) {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profileSchema.parse(profile)));
  window.dispatchEvent(new Event(EVENT));
}
export function useDeviceProfile() {
  const [profile, setProfile] = useState<DeviceProfile | null>(null);
  useEffect(() => { const sync = () => setProfile(readDeviceProfile()); sync(); window.addEventListener(EVENT, sync); window.addEventListener("storage", sync); return () => { window.removeEventListener(EVENT, sync); window.removeEventListener("storage", sync); }; }, []);
  return profile;
}
export function clockOptions(profile: DeviceProfile | null, seconds = false): Intl.DateTimeFormatOptions {
  return { hour: "2-digit", minute: "2-digit", ...(seconds ? { second: "2-digit" } : {}), hour12: profile?.hour12 ?? false, ...(profile ? { timeZone: profile.timeZone } : {}) };
}
export function validateLock(method: LockMethod, secret: string): boolean {
  if (method === "none") return secret === "";
  if (method === "password") return secret.length >= 4 && secret.length <= 128;
  if (method === "pin") return /^\d{4,8}$/.test(secret);
  return /^[1-9]{4,9}$/.test(secret) && new Set(secret).size === secret.length;
}
const lockSchema = z.object({ method: z.enum(["password", "pin", "pattern"]), salt: z.array(z.number().int().min(0).max(255)).length(16), hash: z.string().regex(/^[a-f0-9]{64}$/) });
function readLock() { try { return lockSchema.parse(JSON.parse(localStorage.getItem(LOCK_KEY) || "null")); } catch { return null; } }
export function deviceLockMethod(): LockMethod { return readLock()?.method ?? (localStorage.getItem(LEGACY_KEY) ? "password" : "none"); }
async function derive(secret: string, salt: Uint8Array<ArrayBuffer>) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" }, key, 256);
  return Array.from(new Uint8Array(bits), b => b.toString(16).padStart(2, "0")).join("");
}
export async function setDeviceLock(method: LockMethod, secret: string) {
  if (!validateLock(method, secret)) throw new Error("Choose a valid lock.");
  if (method === "none") localStorage.removeItem(LOCK_KEY);
  else { const salt = crypto.getRandomValues(new Uint8Array(16)); const hash = await derive(secret, salt); localStorage.setItem(LOCK_KEY, JSON.stringify({ method, salt: Array.from(salt), hash })); }
  localStorage.removeItem(LEGACY_KEY);
  window.dispatchEvent(new Event(EVENT));
}
export async function verifyDeviceLock(secret: string) {
  const lock = readLock();
  if (lock) return lock.hash === await derive(secret, new Uint8Array(lock.salt));
  const legacy = localStorage.getItem(LEGACY_KEY);
  if (!legacy) return true;
  const bits = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`ghostos:${secret}`));
  return legacy === Array.from(new Uint8Array(bits), b => b.toString(16).padStart(2, "0")).join("");
}