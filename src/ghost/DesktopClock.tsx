import { useEffect, useState } from "react";
import { useGhost } from "./store";
import { usePersonalization } from "./PersonalizationProvider";
import { CLOCK_COLORS } from "./personalization";
import { clockOptions, useDeviceProfile } from "./deviceProfile";

export function DesktopClock() {
  const { hasFullscreen, locked, showLauncher } = useGhost();
  const { clock, setShowClockEditor } = usePersonalization();
  const profile = useDeviceProfile();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick(); const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);
  if (hasFullscreen || locked || showLauncher || !now) return null;
  return (
    <div className="desktop-clock" data-desktop-clock data-no-ctx onContextMenu={event => { event.preventDefault(); event.stopPropagation(); setShowClockEditor(true); }} style={{ left: `${clock.x}%`, top: `${clock.y}%`, opacity: clock.opacity / 100, color: CLOCK_COLORS[clock.color], mixBlendMode: clock.blend, "--clock-size": `${clock.size}px`, "--clock-detail-size": `${clock.detailSize}px` } as React.CSSProperties}>
      <div className="desktop-clock-day">{clock.text || now.toLocaleDateString(profile?.locale || "en-US", { weekday: "long", ...(profile ? { timeZone: profile.timeZone } : {}) }).toUpperCase()}</div>
      {clock.date && <div className="desktop-clock-date">{now.toLocaleDateString(profile?.locale || "en-GB", { day: "2-digit", month: "short", year: "numeric", ...(profile ? { timeZone: profile.timeZone } : {}) }).toUpperCase()}</div>}
      {clock.time && <div className="desktop-clock-time">- {now.toLocaleTimeString(profile?.locale || "en-GB", clockOptions(profile))} -</div>}
    </div>
  );
}
