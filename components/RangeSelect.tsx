"use client";
import Link from "next/link";
import { FileText } from "lucide-react";
import { daysAgo, todayStr, useData } from "@/lib/data";

export default function RangeSelect() {
  const { range, setRange, isAdmin } = useData();
  const today = todayStr();
  const setFrom = (v: string) => v && setRange({ from: v, to: v > range.to ? v : range.to });
  const setTo = (v: string) => v && setRange({ from: v < range.from ? v : range.from, to: v });
  const presets = [
    { label: "Hari ini", days: 1 },
    { label: "7 hari", days: 7 },
    { label: "30 hari", days: 30 },
  ];
  return (
    <div className="toolbar range">
      {isAdmin && (
        <Link href="/report" className="btn export">
          <FileText size={16} /> Export Executive Summary
        </Link>
      )}
      <span className="grow" />
      <div className="chips" role="group" aria-label="Rentang cepat">
        {presets.map((p) => (
          <button key={p.days} className={range.from === daysAgo(p.days - 1) && range.to === today ? "on" : ""} onClick={() => setRange({ from: daysAgo(p.days - 1), to: today })}>
            {p.label}
          </button>
        ))}
      </div>
      <div className="range-inputs">
        <label htmlFor="r-from">Rentang tanggal</label>
        <input id="r-from" type="date" className="select date" max={today} value={range.from} onChange={(e) => setFrom(e.target.value)} />
        <span>s/d</span>
        <input aria-label="Sampai tanggal" type="date" className="select date" max={today} value={range.to} onChange={(e) => setTo(e.target.value)} />
      </div>
    </div>
  );
}