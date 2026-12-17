"use client";
import { ChevronDown } from "lucide-react";
import { useData } from "@/lib/data";
import { monthOptions } from "@/lib/metrics";

export default function MonthSelect() {
  const { month, setMonth } = useData();
  return (
    <div className="toolbar">
      <label htmlFor="bulan">Pilihan bulan</label>
      <div className="select-wrap">
        <select id="bulan" className="select" value={month} onChange={(e) => setMonth(e.target.value)}>
          {monthOptions().map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <ChevronDown size={18} />
      </div>
    </div>
  );
}
