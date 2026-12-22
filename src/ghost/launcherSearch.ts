import { APPS, type AppId } from "./apps";

export type LauncherCategory = "All apps" | "Study & work" | "Entertainment";
export const LAUNCHER_CATEGORIES: LauncherCategory[] = ["All apps", "Study & work", "Entertainment"];
const STUDY_APPS: AppId[] = ["browser", "ghostai", "files", "notes", "calendar", "terminal", "chat"];
const ENTERTAINMENT_APPS: AppId[] = ["games", "movies", "music", "ghostanime", "ghostcloud", "minecraft", "roblox", "x", "tiktok", "pinterest"];

export function searchLauncher(query: string, category: LauncherCategory, installed: Record<string, boolean>, recent: string[]) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const normalized = words.join(" ");
  return APPS.filter(app => {
    if (app.installable && !installed[app.id]) return false;
    if (category === "Study & work" && !STUDY_APPS.includes(app.id)) return false;
    if (category === "Entertainment" && !ENTERTAINMENT_APPS.includes(app.id)) return false;
    const searchable = `${app.name} ${app.description} ${app.id}`.toLowerCase();
    return words.every(word => searchable.includes(word));
  }).sort((a, b) => {
    if (normalized) {
      const rank = (name: string) => name.toLowerCase() === normalized ? 0 : name.toLowerCase().startsWith(normalized) ? 1 : 2;
      const matchRank = rank(a.name) - rank(b.name);
      if (matchRank) return matchRank;
    }
    const recentRank = (id: string) => { const index = recent.indexOf(id); return index < 0 ? 999 : index; };
    return recentRank(a.id) - recentRank(b.id) || a.name.localeCompare(b.name);
  });
}
