import type { FuelLog, Vehicle } from "./types";

export const fmt = (n: number, d = 1) =>
  n.toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

export function monthOptions(count = 12) {
  const out: { value: string; label: string }[] = [];
  const now = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push({
      value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: d.toLocaleDateString("id-ID", { month: "long", year: "numeric" }),
    });
  }
  return out;
}

export function summarize(vehicles: Vehicle[], logs: FuelLog[], todayLogs: FuelLog[]) {
  return {
    active: vehicles.filter((v) => v.status === "aktif").length,
    total: vehicles.length,
    avgFuel: logs.length ? sum(logs.map((l) => Number(l.fuel_liters))) / logs.length : 0,
    opHours: sum(logs.map((l) => Number(l.op_hours))),
    todayHours: sum(todayLogs.map((l) => Number(l.op_hours))),
  };
}

export function perVehicle(vehicles: Vehicle[], logs: FuelLog[], todayLogs: FuelLog[]) {
  return vehicles.map((v) => {
    const l = logs.filter((x) => x.vehicle_id === v.id);
    const t = todayLogs.filter((x) => x.vehicle_id === v.id);
    return {
      vehicle: v,
      count: l.length,
      avgFuel: l.length ? sum(l.map((x) => Number(x.fuel_liters))) / l.length : 0,
      opHours: sum(l.map((x) => Number(x.op_hours))),
      todayHours: sum(t.map((x) => Number(x.op_hours))),
    };
  });
}

/** Rata-rata fuel per hari (untuk grafik historis). */
export function dailySeries(logs: FuelLog[]) {
  const map = new Map<string, { t: number; sum: number; n: number }>();
  for (const l of logs) {
    const d = new Date(l.logged_at);
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    const cur = map.get(key) ?? { t: new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), sum: 0, n: 0 };
    cur.sum += Number(l.fuel_liters);
    cur.n += 1;
    map.set(key, cur);
  }
  return [...map.values()]
    .sort((a, b) => a.t - b.t)
    .map((x) => ({
      day: new Date(x.t).toLocaleDateString("id-ID", { day: "2-digit", month: "short" }),
      fuel: Math.round((x.sum / x.n) * 10) / 10,
    }));
}
