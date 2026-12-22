import { test, expect } from "bun:test";
import { searchLauncher } from "./launcherSearch.ts";

test("search tolerates whitespace and matches every word", () => {
  expect(searchLauncher("  ghost   music  ", "All apps", {}, []).map(a => a.id)).toEqual(["music"]);
});
test("uninstalled apps are not launchable even through search", () => {
  expect(searchLauncher("minecraft", "All apps", {}, [])).toEqual([]);
  expect(searchLauncher("minecraft", "All apps", { minecraft: true }, []).map(a => a.id)).toEqual(["minecraft"]);
});
test("study filter includes student tools but excludes entertainment", () => {
  const ids = searchLauncher("", "Study & work", {}, []).map(a => a.id);
  expect(ids).toContain("notes");
  expect(ids).toContain("calendar");
  expect(ids).not.toContain("movies");
});
test("recent apps sort first without excluding other apps", () => {
  const apps = searchLauncher("", "All apps", {}, ["notes", "files"]);
  expect(apps.slice(0, 2).map(a => a.id)).toEqual(["notes", "files"]);
  expect(apps.some(a => a.id === "settings")).toBe(true);
});
