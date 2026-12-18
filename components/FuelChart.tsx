"use client";

import { PointerEvent as RPointerEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Minus, Plus, RotateCcw } from "lucide-react";
import { Point, useData } from "@/lib/data";
import { FUEL_ZONES, MIN_SPAN_MS } from "@/lib/config";
import { fmt, spanLabel } from "@/lib/metrics";

type View = [number, number];
type Full = { t0: number; t1: number };

/* ---------- helper ---------- */
const fit = (a: number, span: number, f: Full): View => {
  const s = Math.min(Math.max(span, MIN_SPAN_MS), Math.max(f.t1 - f.t0, MIN_SPAN_MS));
  const start = Math.min(Math.max(a, f.t0), Math.max(f.t1 - s, f.t0));
  return [start, start + s];
};
const clampView = (a: number, b: number, f: Full): View => {
  a = Math.max(f.t0, a);
  b = Math.min(f.t1, b);
  if (b - a < MIN_SPAN_MS) {
    b = Math.min(f.t1, a + MIN_SPAN_MS);
    a = Math.max(f.t0, b - MIN_SPAN_MS);
  }
  return [a, b];
};
const lowerBound = (s: Point[], t: number) => {
  let lo = 0, hi = s.length;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (s[m].t < t) lo = m + 1; else hi = m;
  }
  return lo;
};
/** kurangi jumlah titik tanpa menghilangkan puncak/lembah (min & max per bucket) */
function decimate(p: Point[], max: number) {
  if (p.length <= max) return p;
  const step = Math.ceil(p.length / (max / 2));
  const out: Point[] = [];
  for (let i = 0; i < p.length; i += step) {
    let lo = p[i], hi = p[i];
    const end = Math.min(i + step, p.length);
    for (let j = i; j < end; j++) {
      if (p[j].fuel < lo.fuel) lo = p[j];
      if (p[j].fuel > hi.fuel) hi = p[j];
    }
    if (lo === hi) out.push(lo);
    else if (lo.t <= hi.t) out.push(lo, hi);
    else out.push(hi, lo);
  }
  return out;
}

const STEPS = [10e3, 30e3, 60e3, 5 * 60e3, 10 * 60e3, 15 * 60e3, 30 * 60e3, 3600e3, 2 * 3600e3, 3 * 3600e3, 6 * 3600e3, 12 * 3600e3, 86400e3, 2 * 86400e3, 7 * 86400e3];
function ticksFor(v0: number, v1: number, target = 6) {
  const step = STEPS.find((s) => (v1 - v0) / s <= target) ?? STEPS[STEPS.length - 1];
  const off = new Date(v0).getTimezoneOffset() * 60000; // selaras jam lokal
  const out: number[] = [];
  for (let t = Math.ceil((v0 - off) / step) * step + off; t <= v1; t += step) out.push(t);
  return out;
}
const hm = (d: Date, sec = false) => d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", ...(sec ? { second: "2-digit" } : {}), hour12: false });
const tickFmt = (span: number) => (t: number) => {
  const d = new Date(t);
  if (span <= 15 * 60e3) return hm(d, true);
  if (span <= 36 * 3600e3) return hm(d);
  const day = d.toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
  return span <= 4 * 86400e3 ? `${day} ${hm(d)}` : day;
};
const stamp = (t: number) => new Date(t).toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });

const PLOT_L = 48, PLOT_R = 14;

/* ---------- komponen utama ---------- */
export default function FuelChart() {
  const { series, rangeMs, range, vehicle, vehicleId } = useData();
  const full: Full = useMemo(() => ({ t0: rangeMs.t0, t1: rangeMs.t1 }), [rangeMs.t0, rangeMs.t1]);
  const [view, setView] = useState<View | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => setView(null), [vehicleId, range.from, range.to]);

  const [v0, v1] = view ? clampView(view[0], view[1], full) : [full.t0, full.t1];
  const span = v1 - v0;
  const fullSpan = full.t1 - full.t0;
  const cap = Number(vehicle?.tank_capacity ?? 100);

  const apply = useCallback((a: number, b: number) => {
    setView(b - a >= full.t1 - full.t0 - 1 ? null : clampView(a, b, full));
  }, [full]);

  const zoomAt = useCallback((factor: number, frac: number) => {
    const s0 = view ? view[0] : full.t0;
    const s1 = view ? view[1] : full.t1;
    const sp = s1 - s0;
    const nsp = Math.min(Math.max(sp * factor, MIN_SPAN_MS), fullSpan);
    const [a, b] = fit(s0 + (sp - nsp) * frac, nsp, full);
    apply(a, b);
  }, [view, full, fullSpan, apply]);

  // zoom dengan scroll mouse (listener non-passive agar bisa preventDefault)
  const st = useRef({ zoomAt });
  st.current = { zoomAt };
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const frac = Math.min(1, Math.max(0, (e.clientX - r.left - PLOT_L) / Math.max(1, r.width - PLOT_L - PLOT_R)));
      st.current.zoomAt(e.deltaY > 0 ? 1.25 : 0.8, frac);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // geser (pan) dengan drag
  const drag = useRef<{ x: number; v: View } | null>(null);
  const onDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || span >= fullSpan - 1) return;
    wrapRef.current?.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, v: [v0, v1] };
  };
  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current, el = wrapRef.current;
    if (!d || !el) return;
    const dt = -((e.clientX - d.x) / Math.max(1, el.clientWidth - PLOT_L - PLOT_R)) * (d.v[1] - d.v[0]);
    const [a, b] = fit(d.v[0] + dt, d.v[1] - d.v[0], full);
    setView([a, b]);
  };
  const onUp = () => { drag.current = null; };

  const vis = useMemo(() => {
    if (!series.length) return [];
    const m = span * 0.02;
    const a = Math.max(0, lowerBound(series, v0 - m) - 1);
    const b = Math.min(series.length, lowerBound(series, v1 + m) + 1);
    return decimate(series.slice(a, b), 1400);
  }, [series, v0, v1, span]);

  const ticks = useMemo(() => ticksFor(v0, v1), [v0, v1]);
  const lastT = series.length ? series[series.length - 1].t : full.t1;
  const presets = [
    { l: "5 mnt", ms: 5 * 60e3 }, { l: "1 jam", ms: 3600e3 }, { l: "6 jam", ms: 6 * 3600e3 }, { l: "1 hari", ms: 86400e3 },
  ];

  if (!vehicle) return <p className="empty">Pilih kendaraan di List Kendaraan untuk melihat grafik.</p>;

  return (
    <>
      <div className="chart-controls">
        <span className="muted">{stamp(v0)} – {stamp(v1)} · <b>{spanLabel(span)}</b></span>
        <div className="chips">
          {presets.map((p) => (
            <button key={p.l} disabled={p.ms >= fullSpan} onClick={() => { const [a, b] = fit(lastT - p.ms, p.ms, full); apply(a, b); }}>{p.l}</button>
          ))}
          <button className={!view ? "on" : ""} onClick={() => setView(null)} title="Tampilkan seluruh rentang">Semua</button>
          <button aria-label="Zoom out" title="Zoom out" onClick={() => zoomAt(1.6, 0.5)} disabled={!view}><Minus size={14} /></button>
          <button aria-label="Zoom in" title="Zoom in" onClick={() => zoomAt(1 / 1.6, 0.5)} disabled={span <= MIN_SPAN_MS}><Plus size={14} /></button>
          <button aria-label="Reset zoom" title="Reset" onClick={() => setView(null)} disabled={!view}><RotateCcw size={14} /></button>
        </div>
      </div>

      {!series.length ? (
        <p className="empty">Belum ada data fuel level untuk {vehicle.inventory_no} pada rentang ini.</p>
      ) : (
        <>
          <div ref={wrapRef} className={`chart-wrap ${span < fullSpan - 1 ? "pannable" : ""}`} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={vis} margin={{ top: 10, right: PLOT_R, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="rgba(106,165,195,.18)" />
                <XAxis dataKey="t" type="number" domain={[v0, v1]} allowDataOverflow ticks={ticks} tickFormatter={tickFmt(span)} stroke="#c9dfdb" tick={{ fontSize: 12 }} tickLine={false} />
                <YAxis width={PLOT_L} domain={[0, (max: number) => Math.max(cap, Math.ceil(max))]} stroke="#c9dfdb" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} unit=" L" />
                <ReferenceLine y={cap * FUEL_ZONES[0].to} stroke="#ef4444" strokeDasharray="5 5" strokeOpacity={0.7} />
                <Tooltip
                  contentStyle={{ background: "#141f4a", border: "1px solid #6aa5c3", borderRadius: 12, color: "#f2efe7" }}
                  labelFormatter={(t) => new Date(Number(t)).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "medium" })}
                  formatter={(v) => [`${fmt(Number(v))} L`, "Fuel level"]}
                />
                <Line type="linear" dataKey="fuel" stroke="#c9dfdb" strokeWidth={2.2} dot={false} isAnimationActive={false} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <TimeNavigator series={series} full={full} view={[v0, v1]} onChange={(a, b) => apply(a, b)} />
          <p className="muted hint">Scroll mouse pada grafik untuk zoom, drag untuk menggeser. Garis putus-putus merah = 25% tangki. Zoom terkecil: {spanLabel(MIN_SPAN_MS)}.</p>
        </>
      )}
    </>
  );
}

/* ---------- garis waktu (navigator) ---------- */
function TimeNavigator({ series, full, view, onChange }: { series: Point[]; full: Full; view: View; onChange: (a: number, b: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(600);
  const H = 46;
  const span = full.t1 - full.t0;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const X = (t: number) => ((t - full.t0) / span) * w;
  const path = useMemo(() => {
    if (!series.length) return "";
    const pts = decimate(series, Math.max(40, Math.floor(w)));
    let max = 1;
    for (const p of pts) if (p.fuel > max) max = p.fuel;
    return pts.map((p, i) => `${i ? "L" : "M"}${(((p.t - full.t0) / span) * w).toFixed(1)} ${(H - 3 - (p.fuel / max) * (H - 8)).toFixed(1)}`).join(" ");
  }, [series, w, full.t0, span]);

  const drag = useRef<{ mode: "move" | "l" | "r"; x: number; v: View } | null>(null);
  const begin = (e: RPointerEvent, mode: "move" | "l" | "r", v: View = view) => {
    e.stopPropagation();
    ref.current?.setPointerCapture(e.pointerId);
    drag.current = { mode, x: e.clientX, v };
  };
  const trackDown = (e: RPointerEvent<HTMLDivElement>) => {
    const r = ref.current!.getBoundingClientRect();
    const t = full.t0 + ((e.clientX - r.left) / w) * span;
    if (t >= view[0] && t <= view[1]) return;
    const [a, b] = fit(t - (view[1] - view[0]) / 2, view[1] - view[0], full);
    onChange(a, b);
    begin(e, "move", [a, b]);
  };
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dt = ((e.clientX - d.x) / w) * span;
    let [a, b] = d.v;
    if (d.mode === "move") [a, b] = fit(a + dt, b - a, full);
    else if (d.mode === "l") a = Math.min(a + dt, b - MIN_SPAN_MS);
    else b = Math.max(b + dt, a + MIN_SPAN_MS);
    onChange(a, b);
  };

  const left = X(view[0]);
  const width = Math.max(10, X(view[1]) - left);
  return (
    <div className="nav-track" ref={ref} onPointerDown={trackDown} onPointerMove={move} onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)}>
      <svg width={w} height={H} aria-hidden="true"><path d={path} fill="none" stroke="#6aa5c3" strokeWidth="1.5" /></svg>
      <div className="nav-win" style={{ left, width }} onPointerDown={(e) => begin(e, "move")} role="slider" aria-label="Rentang waktu yang ditampilkan" aria-valuetext={`${stamp(view[0])} sampai ${stamp(view[1])}`}>
        <i className="h l" onPointerDown={(e) => begin(e, "l")} />
        <i className="h r" onPointerDown={(e) => begin(e, "r")} />
      </div>
      <div className="nav-lbl"><span>{stamp(full.t0)}</span><span>{stamp(full.t1)}</span></div>
    </div>
  );
}