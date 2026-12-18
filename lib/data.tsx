"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { MAX_PAGES, MIN_SPAN_MS } from "./config";
import type { Profile, Vehicle } from "./types";

export type Point = { t: number; fuel: number };
export type Stat = { running_hours: number; consumption: number; samples: number };
export type Latest = { fuel: number; engine: boolean; at: string };
export type Range = { from: string; to: string };

type Ctx = {
  user: User;
  profile: Profile | null;
  isAdmin: boolean;
  vehicles: Vehicle[];
  latestMap: Record<string, Latest>;
  stats: Record<string, Stat>; // statistik semua kendaraan pada range terpilih
  series: Point[]; // fuel level kendaraan terpilih pada range terpilih
  range: Range;
  setRange: (r: Range) => void;
  /** t0 = awal range, t1 = batas data yang ditampilkan (≤ sekarang), end = akhir range (eksklusif) */
  rangeMs: { t0: number; t1: number; end: number };
  vehicleId: string | null;
  setVehicleId: (id: string | null) => void;
  vehicle: Vehicle | null;
  loading: boolean;
  error: string | null;
  reloadVehicles: () => Promise<void>;
  reloadAll: () => Promise<void>;
  reloadProfile: () => Promise<void>;
};

const DataCtx = createContext<Ctx | null>(null);

export function useData() {
  const c = useContext(DataCtx);
  if (!c) throw new Error("useData harus dipakai di dalam DataProvider");
  return c;
}

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayStr = () => ymd(new Date());
export const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return ymd(d);
};
const startOf = (s: string) => new Date(`${s}T00:00:00`).getTime();

export function DataProvider({ user, children }: { user: User; children: ReactNode }) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [latestMap, setLatestMap] = useState<Record<string, Latest>>({});
  const [stats, setStats] = useState<Record<string, Stat>>({});
  const [series, setSeries] = useState<Point[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [range, setRange] = useState<Range>({ from: daysAgo(6), to: todayStr() });
  const [vehicleId, setVehicleId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const rangeMs = useMemo(() => {
    const t0 = startOf(range.from);
    const end = startOf(range.to) + 86400000;
    return { t0, end, t1: Math.max(t0 + MIN_SPAN_MS, Math.min(end, now)) };
  }, [range, now]);

  // ---- loaders ----
  const reloadProfile = useCallback(async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      setError(error.message);
      setProfile(null);
      return;
    }
    setProfile((data as Profile | null) ?? null);
  }, [user.id]);

  const reloadVehicles = useCallback(async () => {
    const { data, error } = await supabase.from("vehicles").select("*").order("inventory_no");
    if (error) return setError(error.message);
    const list = (data ?? []) as Vehicle[];
    setVehicles(list);
    setVehicleId((prev) => (prev && list.some((v) => v.id === prev) ? prev : (list.find((v) => v.status === "aktif") ?? list[0])?.id ?? null));
  }, []);

  const reloadLatest = useCallback(async () => {
    const { data, error } = await supabase.from("vehicle_latest").select("*");
    if (error) return setError(error.message);
    const m: Record<string, Latest> = {};
    for (const r of (data ?? []) as { vehicle_id: string; logged_at: string; fuel_liters: number | string; engine_on: boolean }[])
      m[r.vehicle_id] = { fuel: Number(r.fuel_liters), engine: r.engine_on, at: r.logged_at };
    setLatestMap(m);
  }, []);

  const loadStats = useCallback(async () => {
    const { data, error } = await supabase.rpc("vehicle_range_stats", {
      p_from: new Date(rangeMs.t0).toISOString(),
      p_to: new Date(rangeMs.end).toISOString(),
    });
    if (error) return setError(error.message);
    const m: Record<string, Stat> = {};
    for (const r of (data ?? []) as { vehicle_id: string; running_hours: number | string; consumption: number | string; samples: number | string }[])
      m[r.vehicle_id] = { running_hours: Number(r.running_hours), consumption: Number(r.consumption), samples: Number(r.samples) };
    setStats(m);
  }, [rangeMs.t0, rangeMs.end]);

  const seriesReq = useRef(0);
  const loadSeries = useCallback(async () => {
    const req = ++seriesReq.current;
    if (!vehicleId) return setSeries([]);
    try {
      const out: Point[] = [];
      const size = 1000;
      for (let i = 0; i < MAX_PAGES; i++) {
        const { data, error } = await supabase
          .from("fuel_logs")
          .select("logged_at,fuel_liters")
          .eq("vehicle_id", vehicleId)
          .gte("logged_at", new Date(rangeMs.t0).toISOString())
          .lt("logged_at", new Date(rangeMs.end).toISOString())
          .order("logged_at")
          .order("id")
          .range(i * size, (i + 1) * size - 1);
        if (error) throw new Error(error.message);
        for (const r of data ?? []) out.push({ t: new Date(r.logged_at as string).getTime(), fuel: Number(r.fuel_liters) });
        if (!data || data.length < size) break;
      }
      if (req === seriesReq.current) {
        setSeries(out);
        setNow(Date.now());
      }
    } catch (e) {
      setError((e as Error).message);
    }
  }, [vehicleId, rangeMs.t0, rangeMs.end]);

  useEffect(() => {
    Promise.all([reloadProfile(), reloadVehicles(), reloadLatest()]).finally(() => setLoading(false));
  }, [reloadProfile, reloadVehicles, reloadLatest]);
  useEffect(() => { loadStats(); }, [loadStats]);
  useEffect(() => { loadSeries(); }, [loadSeries]);

  // perpanjang batas kanan grafik tiap menit untuk range yang mencakup hari ini
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  // ---- realtime: data sensor baru langsung masuk list, grafik, dan statistik ----
  const live = useRef({ vehicleId, t0: rangeMs.t0, end: rangeMs.end, loadStats });
  live.current = { vehicleId, t0: rangeMs.t0, end: rangeMs.end, loadStats };
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const ch = supabase
      .channel("fuel-live")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "fuel_logs" }, (payload) => {
        const r = payload.new as { vehicle_id: string; logged_at: string; fuel_liters: number | string; engine_on: boolean };
        const t = new Date(r.logged_at).getTime();
        const fuel = Number(r.fuel_liters);
        setLatestMap((m) => (m[r.vehicle_id] && new Date(m[r.vehicle_id].at).getTime() > t ? m : { ...m, [r.vehicle_id]: { fuel, engine: r.engine_on, at: r.logged_at } }));
        const c = live.current;
        if (r.vehicle_id === c.vehicleId && t >= c.t0 && t < c.end) {
          setSeries((s) => (s.length && s[s.length - 1].t > t ? s : [...s, { t, fuel }]));
          setNow(Date.now());
        }
        if (!timer) timer = setTimeout(() => { timer = null; live.current.loadStats(); }, 5000);
      })
      .subscribe();
    return () => {
      if (timer) clearTimeout(timer);
      supabase.removeChannel(ch);
    };
  }, []);

  const vehicle = useMemo(() => vehicles.find((v) => v.id === vehicleId) ?? null, [vehicles, vehicleId]);

  const value: Ctx = {
    user, profile, isAdmin: profile?.role === "admin", vehicles, latestMap, stats, series, range, setRange, rangeMs,
    vehicleId, setVehicleId, vehicle, loading, error, reloadVehicles, reloadProfile,
    reloadAll: async () => { await Promise.all([reloadVehicles(), reloadLatest(), loadStats(), loadSeries()]); },
  };
  return <DataCtx.Provider value={value}>{children}</DataCtx.Provider>;
}