"use client";

import { ReactNode } from "react";
import Card from "./Card";
import FuelChart from "./FuelChart";
import BreakdownTable from "./BreakdownTable";
import { useData } from "@/lib/data";
import { consumptionIndex, fmt, formatRange } from "@/lib/metrics";

type P = { area?: string; flat?: boolean };

function Stat({ title, href, area, flat, value, unit, sub }: P & { title: string; href: string; value: string; unit: string; sub: ReactNode }) {
  return (
    <Card title={title} area={area} flat={flat} href={href} detail={<BreakdownTable />}>
      <div className="stat"><b>{value}</b><span>{unit}</span></div>
      <p className="muted">{sub}</p>
    </Card>
  );
}

function useStat() {
  const { vehicle, stats, range } = useData();
  const s = vehicle ? stats[vehicle.id] : undefined;
  const sub = `${vehicle?.inventory_no ?? "Pilih kendaraan"} · ${formatRange(range)}`;
  return { s, sub };
}

export function RunningHourCard(p: P) {
  const { s, sub } = useStat();
  return <Stat {...p} title="Running Hour" href="/menu/running-hour" value={s ? fmt(s.running_hours) : "–"} unit="jam" sub={sub} />;
}

export function FuelIndexCard(p: P) {
  const { s, sub } = useStat();
  const idx = s ? consumptionIndex(s.consumption, s.running_hours) : null;
  return <Stat {...p} title="Fuel Consumption Index" href="/menu/fuel-index" value={idx === null ? "–" : fmt(idx, 2)} unit="L/jam" sub={sub} />;
}

export function FuelConsumptionCard(p: P) {
  const { s, sub } = useStat();
  return <Stat {...p} title="Fuel Consumption" href="/menu/fuel-consumption" value={s ? fmt(s.consumption) : "–"} unit="L" sub={sub} />;
}

export function ChartCard(p: P) {
  const { vehicle } = useData();
  return (
    <Card title="Fuel Consumption Chart" area={p.area} flat={p.flat} href="/menu/grafik" right={<small className="muted">{vehicle?.inventory_no}</small>}>
      <FuelChart />
    </Card>
  );
}