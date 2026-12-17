"use client";
import { notFound, useParams } from "next/navigation";
import { ActiveCard, AvgFuelCard, HistoryCard, ParameterCard, TodayOpsCard, TotalOpsCard } from "@/components/cards";
import VehicleListCard from "@/components/VehicleListCard";
import BreakdownTable from "@/components/BreakdownTable";
import { useData } from "@/lib/data";
import { dailySeries, fmt } from "@/lib/metrics";
import { useMemo } from "react";

export default function SectionPage() {
  const { section } = useParams<{ section: string }>();
  switch (section) {
    case "kendaraan":
      return <div className="page-stack"><ActiveCard flat /><VehicleListCard flat /></div>;
    case "fuel":
      return <div className="page-stack"><AvgFuelCard flat /><Panel title="Rata-rata fuel per kendaraan"><BreakdownTable mode="avg" /></Panel></div>;
    case "operasional":
      return <div className="page-stack"><TotalOpsCard flat /><Panel title="Jam operasional per kendaraan"><BreakdownTable mode="ops" /></Panel></div>;
    case "harian":
      return <div className="page-stack"><TodayOpsCard flat /><Panel title="Operasional hari ini per kendaraan"><BreakdownTable mode="today" /></Panel></div>;
    case "parameter":
      return <div className="page-stack narrow"><ParameterCard flat /></div>;
    case "grafik":
      return <div className="page-stack"><HistoryCard flat /><ChartStats /></div>;
    default:
      notFound();
  }
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card">
      <header className="card-head"><h3>{title}</h3></header>
      <div className="card-body">{children}</div>
    </section>
  );
}

function ChartStats() {
  const { logs, vehicleId } = useData();
  const s = useMemo(() => {
    const d = dailySeries(logs.filter((l) => l.vehicle_id === vehicleId));
    if (!d.length) return null;
    const v = d.map((x) => x.fuel);
    return { min: Math.min(...v), max: Math.max(...v), avg: v.reduce((a, b) => a + b, 0) / v.length, days: d.length };
  }, [logs, vehicleId]);
  if (!s) return null;
  return (
    <Panel title="Ringkasan bulan ini">
      <div className="stats-row">
        <div><small>Terendah</small><b>{fmt(s.min)} L</b></div>
        <div><small>Rata-rata</small><b>{fmt(s.avg)} L</b></div>
        <div><small>Tertinggi</small><b>{fmt(s.max)} L</b></div>
        <div><small>Hari tercatat</small><b>{s.days}</b></div>
      </div>
    </Panel>
  );
}
