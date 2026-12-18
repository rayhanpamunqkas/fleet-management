"use client";
import { useData } from "@/lib/data";
import { consumptionIndex, fmt } from "@/lib/metrics";

export default function BreakdownTable() {
  const { vehicles, stats } = useData();
  if (!vehicles.length) return <p className="empty">Belum ada kendaraan.</p>;
  return (
    <div className="tbl-wrap">
      <table className="tbl">
        <thead>
          <tr>
            <th>No. Inventaris</th><th>Jenis</th><th>Tipe</th>
            <th className="num">Running hour (jam)</th><th className="num">Konsumsi (L)</th><th className="num">Index (L/jam)</th>
          </tr>
        </thead>
        <tbody>
          {vehicles.map((v) => {
            const s = stats[v.id];
            const idx = s ? consumptionIndex(s.consumption, s.running_hours) : null;
            return (
              <tr key={v.id}>
                <td><b>{v.inventory_no}</b></td>
                <td>{v.kind ?? "-"}</td>
                <td><i>{v.model ?? "-"}</i></td>
                <td className="num">{s ? fmt(s.running_hours) : "–"}</td>
                <td className="num">{s ? fmt(s.consumption) : "–"}</td>
                <td className="num">{idx === null ? "–" : fmt(idx, 2)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}