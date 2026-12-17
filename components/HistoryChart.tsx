"use client";
import { useMemo } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useData } from "@/lib/data";
import { dailySeries } from "@/lib/metrics";

export default function HistoryChart() {
  const { logs, vehicleId } = useData();
  const data = useMemo(() => dailySeries(logs.filter((l) => l.vehicle_id === vehicleId)), [logs, vehicleId]);

  if (!data.length) return <p className="empty">Belum ada data bahan bakar pada bulan ini untuk kendaraan terpilih.</p>;

  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="fuelFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6aa5c3" stopOpacity={0.55} />
              <stop offset="100%" stopColor="#6aa5c3" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgba(106,165,195,.18)" vertical={false} />
          <XAxis dataKey="day" stroke="#c9dfdb" tick={{ fontSize: 12 }} tickLine={false} minTickGap={18} />
          <YAxis stroke="#c9dfdb" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} unit=" L" />
          <Tooltip
            contentStyle={{ background: "#141f4a", border: "1px solid #6aa5c3", borderRadius: 12, color: "#f2efe7" }}
            formatter={(v) => {
              const num = typeof v === "number" ? v : Number(v);
              return [
                Number.isFinite(num) ? `${num.toLocaleString("id-ID")} L` : "-",
                "Rata-rata fuel",
              ];
            }}
          />
          <Area type="monotone" dataKey="fuel" stroke="#c9dfdb" strokeWidth={2.5} fill="url(#fuelFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
