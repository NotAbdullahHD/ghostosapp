import { describe, test, expect } from "bun:test";
import { validateLock, profileSchema, clockOptions, setDeviceLock, verifyDeviceLock } from "./deviceProfile";
describe("first-time device setup", () => {
  test("name and profile photo are validated", () => {
    expect(profileSchema.safeParse({ version: 1, name: "Abdullah", avatar: "", locale: "en-GB", timeZone: "Europe/Paris", hour12: false }).success).toBe(true);
    expect(profileSchema.safeParse({ version: 1, name: " ", avatar: "javascript:alert(1)", locale: "en-GB", timeZone: "Europe/Paris", hour12: false }).success).toBe(false);
  });
  test("region and clock format change actual time formatting", () => {
    const p = { version: 1, name: "Abdullah", avatar: "", locale: "en-US", timeZone: "Europe/Paris", hour12: true };
    expect(new Intl.DateTimeFormat(p.locale, clockOptions(p)).format(new Date("2026-12-06T17:08:00Z"))).toBe("06:08 PM");
    expect(new Intl.DateTimeFormat("en-GB", clockOptions({ ...p, hour12: false })).format(new Date("2026-12-06T17:08:00Z"))).toBe("18:08");
  });
  test("passwords, numeric PINs and unique-point patterns have concrete minimums", () => {
    expect(validateLock("password", "abcd")).toBe(true); expect(validateLock("password", "abc")).toBe(false);
    expect(validateLock("pin", "1234")).toBe(true); expect(validateLock("pin", "12ab")).toBe(false);
    expect(validateLock("pattern", "1236")).toBe(true); expect(validateLock("pattern", "1123")).toBe(false);
  });
  test("each device lock verifies the correct secret and rejects another", async () => {
    const storage = new Map(); globalThis.localStorage = { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k) };
    globalThis.window = new EventTarget();
    for (const [method, secret] of [["password", "my-secret"], ["pin", "2468"], ["pattern", "1259"]]) {
      await setDeviceLock(method, secret); expect(await verifyDeviceLock(secret)).toBe(true); expect(await verifyDeviceLock("wrong")).toBe(false);
      expect(storage.get("ghost.deviceLock.v1")).not.toContain(secret);
    }
    await setDeviceLock("none", ""); expect(await verifyDeviceLock("")).toBe(true);
  });
});