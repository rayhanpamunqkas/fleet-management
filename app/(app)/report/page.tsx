"use client";
import { useMemo } from "react";
import { Download, Printer } from "lucide-react";
import { useData } from "@/lib/data";
import { consumptionIndex, fmt, formatRange } from "@/lib/metrics";

export default function ReportPage() {
  const { isAdmin, loading, vehicles, stats, latestMap, range, profile, user } = useData();

  const rows = useMemo(
    () =>
      vehicles.map((v) => {
        const s = stats[v.id];
        return { v, hours: s?.running_hours ?? 0, cons: s?.consumption ?? 0, has: !!s, idx: s ? consumptionIndex(s.consumption, s.running_hours) : null, last: latestMap[v.id]?.fuel ?? null };
      }),
    [vehicles, stats, latestMap]
  );
  const totalHours = rows.reduce((a, r) => a + r.hours, 0);
  const totalCons = rows.reduce((a, r) => a + r.cons, 0);
  const fleetIdx = consumptionIndex(totalCons, totalHours);
  const active = vehicles.filter((v) => v.status === "aktif").length;
  const topCons = [...rows].sort((a, b) => b.cons - a.cons)[0];
  const topIdx = [...rows].filter((r) => r.idx !== null).sort((a, b) => (b.idx ?? 0) - (a.idx ?? 0))[0];
  const noData = rows.filter((r) => !r.has).length;

  if (loading) return null;
  if (!isAdmin) return <p className="msg error">Halaman ini hanya dapat diakses oleh admin.</p>;

  function exportCsv() {
    const num = (n: number | null, d = 2) => (n === null ? "" : n.toLocaleString("id-ID", { useGrouping: false, minimumFractionDigits: d, maximumFractionDigits: d }));
    const q = (t: string | null) => `"${(t ?? "").replace(/"/g, '""')}"`;
    const head = ["No. Inventaris", "Jenis", "Tipe", "Kapasitas Tangki (L)", "Status", "Fuel Level Terakhir (L)", "Running Hour (jam)", "Fuel Consumption (L)", "Fuel Consumption Index (L/jam)"];
    const lines = rows.map((r) => [q(r.v.inventory_no), q(r.v.kind), q(r.v.model), num(Number(r.v.tank_capacity), 0), r.v.status, num(r.last), num(r.hours), num(r.cons), num(r.idx)].join(";"));
    const csv = "\uFEFFsep=;\n" + [head.map(q).join(";"), ...lines].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `executive-summary_${range.from}_${range.to}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="page-stack">
      <div className="row-end no-print">
        <button className="btn ghost" onClick={exportCsv}><Download size={16} /> Unduh CSV</button>
        <button className="btn" onClick={() => window.print()}><Printer size={16} /> Cetak / Simpan PDF</button>
      </div>

      <article className="paper">
        <header className="paper-head">
          <h2>Executive Summary</h2>
          <p>Fleet Fuel Monitoring</p>
          <dl>
            <div><dt>Periode</dt><dd>{formatRange(range)}</dd></div>
            <div><dt>Dibuat</dt><dd>{new Date().toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" })}</dd></div>
            <div><dt>Oleh</dt><dd>{profile?.full_name || user.email}</dd></div>
          </dl>
        </header>

        <div className="kpis">
          <div><small>Kendaraan aktif</small><b>{active}<span> / {vehicles.length}</span></b></div>
          <div><small>Total running hour</small><b>{fmt(totalHours)}<span> jam</span></b></div>
          <div><small>Total fuel consumption</small><b>{fmt(totalCons)}<span> L</span></b></div>
          <div><small>Fuel consumption index armada</small><b>{fleetIdx === null ? "–" : fmt(fleetIdx, 2)}<span> L/jam</span></b></div>
        </div>

        <h3>Sorotan</h3>
        <ul className="highlights">
          {topCons && topCons.cons > 0 && <li>Konsumsi BBM tertinggi: <b>{topCons.v.inventory_no}</b> ({fmt(topCons.cons)} L).</li>}
          {topIdx && <li>Fuel consumption index tertinggi: <b>{topIdx.v.inventory_no}</b> ({fmt(topIdx.idx ?? 0, 2)} L/jam).</li>}
          {noData > 0 && <li>{noData} kendaraan tidak memiliki data sensor pada periode ini.</li>}
          {totalCons === 0 && <li>Belum ada data konsumsi pada periode ini.</li>}
        </ul>

        <h3>Rincian per kendaraan</h3>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr><th>No. Inventaris</th><th>Jenis / Tipe</th><th>Status</th><th className="num">Tangki (L)</th><th className="num">Level terakhir (L)</th><th className="num">Running hour (jam)</th><th className="num">Konsumsi (L)</th><th className="num">Index (L/jam)</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.v.id}>
                  <td><b>{r.v.inventory_no}</b></td>
                  <td>{r.v.kind ?? "-"} <i>{r.v.model ?? ""}</i></td>
                  <td>{r.v.status}</td>
                  <td className="num">{fmt(Number(r.v.tank_capacity), 0)}</td>
                  <td className="num">{r.last === null ? "–" : fmt(r.last)}</td>
                  <td className="num">{r.has ? fmt(r.hours) : "–"}</td>
                  <td className="num">{r.has ? fmt(r.cons) : "–"}</td>
                  <td className="num">{r.idx === null ? "–" : fmt(r.idx, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="footnote">Fuel consumption = jumlah penurunan fuel level antar pembacaan sensor (pengisian ulang tidak dihitung). Index = konsumsi ÷ running hour.</p>
      </article>
    </div>
  );
}