"use client";
import { ReactNode, useMemo } from "react";
import { notFound, useParams } from "next/navigation";
import { ChartCard, FuelConsumptionCard, FuelIndexCard, RunningHourCard } from "@/components/cards";
import EquipmentListCard from "@/components/EquipmentListCard";
import BreakdownTable from "@/components/BreakdownTable";
import { useData } from "@/lib/data";
import { fmt } from "@/lib/metrics";

export default function SectionPage() {
  const { section } = useParams<{ section: string }>();
  const table = <Panel title="Rincian per peralatan (rentang terpilih)"><BreakdownTable /></Panel>;
  switch (section) {
    case "peralatan":
      return <div className="page-stack"><EquipmentListCard flat /></div>;
    case "running-hour":
      return <div className="page-stack"><RunningHourCard flat />{table}</div>;
    case "fuel-index":
      return <div className="page-stack"><FuelIndexCard flat />{table}</div>;
    case "fuel-consumption":
      return <div className="page-stack"><FuelConsumptionCard flat />{table}</div>;
    case "grafik":
      return <div className="page-stack"><ChartCard flat /><ChartStats /></div>;
    default:
      notFound();
  }
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card">
      <header className="card-head"><h3>{title}</h3></header>
      <div className="card-body">{children}</div>
    </section>
  );
}

function ChartStats() {
  const { series } = useData();
  const s = useMemo(() => {
    if (!series.length) return null;
    let min = Infinity, max = -Infinity, sum = 0;
    for (const p of series) { if (p.fuel < min) min = p.fuel; if (p.fuel > max) max = p.fuel; sum += p.fuel; }
    return { min, max, avg: sum / series.length, n: series.length, last: series[series.length - 1].fuel };
  }, [series]);
  if (!s) return null;
  return (
    <Panel title="Ringkasan fuel level (rentang terpilih)">
      <div className="stats-row">
        <div><small>Terendah</small><b>{fmt(s.min)} L</b></div>
        <div><small>Rata-rata</small><b>{fmt(s.avg)} L</b></div>
        <div><small>Tertinggi</small><b>{fmt(s.max)} L</b></div>
        <div><small>Terakhir</small><b>{fmt(s.last)} L</b></div>
        <div><small>Jumlah data</small><b>{s.n.toLocaleString("id-ID")}</b></div>
      </div>
    </Panel>
  );
}