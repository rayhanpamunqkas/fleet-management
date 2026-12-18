import { FUEL_ZONES } from "./config";

export const fmt = (n: number, d = 1) =>
  n.toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });

export const consumptionIndex = (consumption: number, hours: number) => (hours > 0 ? consumption / hours : null);

export const zoneColor = (pct: number) =>
  (FUEL_ZONES.find((z) => pct >= z.from && pct <= z.to) ?? FUEL_ZONES[0]).color;

export const zoneText = (pct: number) =>
  (FUEL_ZONES.find((z) => pct >= z.from && pct <= z.to) ?? FUEL_ZONES[0]).text;

const dstr = (s: string) => new Date(`${s}T00:00:00`).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });

export const formatRange = (r: { from: string; to: string }) => (r.from === r.to ? dstr(r.from) : `${dstr(r.from)} – ${dstr(r.to)}`);

export function spanLabel(ms: number) {
  if (ms < 3600e3) return `${fmt(ms / 60e3, ms < 600e3 ? 1 : 0)} menit`;
  if (ms < 48 * 3600e3) return `${fmt(ms / 3600e3, 1)} jam`;
  return `${fmt(ms / 86400e3, 1)} hari`;
}