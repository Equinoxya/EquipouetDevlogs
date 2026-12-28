import { mods, type Mod } from "@/content/mods";

export const modPath = (mod: Pick<Mod, "slug">) => `/mods/${mod.slug}`;
export const getMod = (slug: string) => mods.find((m) => m.slug === slug);
export const countPieces = (mod: Mod) => mod.groups.reduce((n, g) => n + g.pieces.length, 0);

// Rounded down, so 100% only shows when everything is done.
export const percent = (m: { done: number; total: number }) => (m.total ? Math.floor((m.done / m.total) * 100) : 0);

export type Meter = { name: string; note: string; done: number; total: number };

// Progress is counted from the list of pieces, so the bars always match it.
export function getMeters(mod: Mod): Meter[] {
  const pieces = mod.groups.flatMap((g) => g.pieces);
  const total = pieces.length;
  const meters: Meter[] = [
    { name: "Writing", note: "Dialogue finished and in the mod", done: pieces.filter((p) => p.status !== "writing").length, total },
    { name: "Staging", note: "Cameras, poses and timing in place", done: pieces.filter((p) => p.staged).length, total },
    { name: "Testing", note: "Played, and it works", done: pieces.filter((p) => p.status === "done").length, total },
  ];
  if (mod.animations) {
    meters.push({ name: "Animations", note: "Custom gestures, counted separately", ...mod.animations });
  }
  return meters;
}
