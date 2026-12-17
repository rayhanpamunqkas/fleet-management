"use client";
import { useMemo } from "react";
import { useData } from "@/lib/data";
import { fmt, perVehicle } from "@/lib/metrics";

export type BreakdownMode = "active" | "avg" | "ops" | "today";

export default function BreakdownTable({ mode }: { mode: BreakdownMode }) {
  const { vehicles, logs, todayLogs } = useData();
  const rows = useMemo(() => perVehicle(vehicles, logs, todayLogs), [vehicles, logs, todayLogs]);
  if (!rows.length) return <p className="empty">Belum ada kendaraan.</p>;

  return (
    <div className="tbl-wrap">
      <table className="tbl">
        <thead>
          <tr>
            <th>Kendaraan</th>
            <th>Plat</th>
            {mode === "active" && (<><th>Jenis</th><th className="num">Tangki (L)</th><th>Status</th></>)}
            {mode === "avg" && (<><th className="num">Rata-rata (L)</th><th className="num">Rekaman</th></>)}
            {mode === "ops" && (<><th className="num">Jam operasional</th><th className="num">Rekaman</th></>)}
            {mode === "today" && <th className="num">Jam hari ini</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.vehicle.id}>
              <td>{r.vehicle.name}</td>
              <td>{r.vehicle.plate}</td>
              {mode === "active" && (<><td>{r.vehicle.type ?? "-"}</td><td className="num">{fmt(Number(r.vehicle.tank_capacity), 0)}</td><td><span className={`tag ${r.vehicle.status}`}>{r.vehicle.status}</span></td></>)}
              {mode === "avg" && (<><td className="num">{fmt(r.avgFuel)}</td><td className="num">{r.count}</td></>)}
              {mode === "ops" && (<><td className="num">{fmt(r.opHours)}</td><td className="num">{r.count}</td></>)}
              {mode === "today" && <td className="num">{fmt(r.todayHours)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
