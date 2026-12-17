"use client";

import { ReactNode, useMemo } from "react";
import Card from "./Card";
import Gauge from "./Gauge";
import HistoryChart from "./HistoryChart";
import VehicleSelect from "./VehicleSelect";
import BreakdownTable, { BreakdownMode } from "./BreakdownTable";
import { useData } from "@/lib/data";
import { fmt, summarize } from "@/lib/metrics";

type P = { area?: string; flat?: boolean };

function Stat({ title, href, area, flat, value, unit, sub, mode }: P & { title: string; href: string; value: string; unit: string; sub: ReactNode; mode: BreakdownMode }) {
  return (
    <Card title={title} area={area} flat={flat} href={href} detail={<BreakdownTable mode={mode} />}>
      <div className="stat"><b>{value}</b><span>{unit}</span></div>
      <p className="muted">{sub}</p>
    </Card>
  );
}

function useSummary() {
  const { vehicles, logs, todayLogs } = useData();
  return useMemo(() => summarize(vehicles, logs, todayLogs), [vehicles, logs, todayLogs]);
}

export function ActiveCard(p: P) {
  const s = useSummary();
  return <Stat {...p} title="Tot. Kendaraan Aktif" href="/menu/kendaraan" value={String(s.active)} unit="unit" sub={`dari ${s.total} kendaraan terdaftar`} mode="active" />;
}

export function AvgFuelCard(p: P) {
  const s = useSummary();
  return <Stat {...p} title="Rata-rata Fuel" href="/menu/fuel" value={fmt(s.avgFuel)} unit="L" sub="rata-rata level tangki, bulan terpilih" mode="avg" />;
}

export function TotalOpsCard(p: P) {
  const s = useSummary();
  return <Stat {...p} title="Tot. Operasional" href="/menu/operasional" value={fmt(s.opHours)} unit="jam" sub="total jam operasi, bulan terpilih" mode="ops" />;
}

export function TodayOpsCard(p: P) {
  const s = useSummary();
  return <Stat {...p} title="Ops. per Hari Ini" href="/menu/harian" value={fmt(s.todayHours)} unit="jam" sub="total jam operasi hari ini" mode="today" />;
}

export function ParameterCard(p: P) {
  const { vehicle, latest } = useData();
  const on = !!latest?.engine_on;
  const badge = (
    <span className={`engine ${on ? "on" : "off"}`}>
      <i /> ENGINE: {on ? "ON" : "OFF"}
    </span>
  );
  return (
    <Card title="Parameter" area={p.area} flat={p.flat} href="/menu/parameter" right={badge}>
      <VehicleSelect />
      {vehicle ? (
        <>
          <Gauge liters={Number(latest?.fuel_liters ?? 0)} capacity={Number(vehicle.tank_capacity)} />
          <p className="muted center">
            {latest ? `Data terakhir: ${new Date(latest.logged_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}` : "Belum ada data dari kendaraan ini."}
          </p>
        </>
      ) : (
        <p className="empty">Tambahkan kendaraan untuk melihat parameter.</p>
      )}
    </Card>
  );
}

export function HistoryCard(p: P) {
  const { vehicle } = useData();
  return (
    <Card title="Grafik Historis" area={p.area} flat={p.flat} href="/menu/grafik" right={p.flat ? <VehicleSelect /> : <small className="muted">{vehicle?.name}</small>}>
      <HistoryChart />
    </Card>
  );
}
