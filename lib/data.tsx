"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import type { FuelLog, Profile, Vehicle } from "./types";

type Ctx = {
  user: User;
  profile: Profile | null;
  vehicles: Vehicle[];
  logs: FuelLog[]; // log pada bulan terpilih
  todayLogs: FuelLog[];
  latest: FuelLog | null; // log terbaru kendaraan terpilih
  month: string;
  setMonth: (m: string) => void;
  vehicleId: string | null;
  setVehicleId: (id: string | null) => void;
  vehicle: Vehicle | null;
  loading: boolean;
  error: string | null;
  reloadVehicles: () => Promise<void>;
  reloadLogs: () => Promise<void>;
  reloadProfile: () => Promise<void>;
};

const DataCtx = createContext<Ctx | null>(null);

export function useData() {
  const c = useContext(DataCtx);
  if (!c) throw new Error("useData harus dipakai di dalam DataProvider");
  return c;
}

const currentMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

function monthBounds(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  return { from: new Date(y, m - 1, 1).toISOString(), to: new Date(y, m, 1).toISOString() };
}

// Supabase membatasi 1000 baris per request → ambil bertahap.
async function fetchAll<T>(build: (from: number, to: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>) {
  const out: T[] = [];
  const size = 1000;
  for (let i = 0; ; i += size) {
    const { data, error } = await build(i, i + size - 1);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as T[];
    out.push(...rows);
    if (rows.length < size) break;
  }
  return out;
}

export function DataProvider({ user, children }: { user: User; children: ReactNode }) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [logs, setLogs] = useState<FuelLog[]>([]);
  const [todayLogs, setTodayLogs] = useState<FuelLog[]>([]);
  const [latest, setLatest] = useState<FuelLog | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [month, setMonth] = useState(currentMonth());
  const [vehicleId, setVehicleId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reloadProfile = useCallback(async () => {
    const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
    setProfile((data as Profile | null) ?? null);
  }, [user.id]);

  const reloadVehicles = useCallback(async () => {
    const { data, error } = await supabase.from("vehicles").select("*").order("created_at");
    if (error) {
      setError(error.message);
      return;
    }
    const list = (data ?? []) as Vehicle[];
    setVehicles(list);
    setVehicleId((prev) =>
      prev && list.some((v) => v.id === prev) ? prev : (list.find((v) => v.status === "aktif") ?? list[0])?.id ?? null
    );
  }, []);

  const reloadLogs = useCallback(async () => {
    try {
      const { from, to } = monthBounds(month);
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const [m, t] = await Promise.all([
        fetchAll<FuelLog>((a, b) =>
          supabase.from("fuel_logs").select("*").gte("logged_at", from).lt("logged_at", to).order("logged_at").range(a, b)
        ),
        fetchAll<FuelLog>((a, b) =>
          supabase.from("fuel_logs").select("*").gte("logged_at", start.toISOString()).order("logged_at").range(a, b)
        ),
      ]);
      setLogs(m);
      setTodayLogs(t);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [month]);

  const reloadLatest = useCallback(async () => {
    if (!vehicleId) {
      setLatest(null);
      return;
    }
    const { data } = await supabase
      .from("fuel_logs")
      .select("*")
      .eq("vehicle_id", vehicleId)
      .order("logged_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    setLatest((data as FuelLog | null) ?? null);
  }, [vehicleId]);

  useEffect(() => {
    Promise.all([reloadProfile(), reloadVehicles()]).finally(() => setLoading(false));
  }, [reloadProfile, reloadVehicles]);

  useEffect(() => {
    reloadLogs();
  }, [reloadLogs]);

  useEffect(() => {
    reloadLatest();
  }, [reloadLatest]);

  // Realtime: data baru dari ESP32 langsung memperbarui gauge & grafik
  useEffect(() => {
    const ch = supabase
      .channel("fuel-live")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "fuel_logs" }, () => {
        reloadLogs();
        reloadLatest();
      })
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [reloadLogs, reloadLatest]);

  const vehicle = useMemo(() => vehicles.find((v) => v.id === vehicleId) ?? null, [vehicles, vehicleId]);

  const value: Ctx = {
    user, profile, vehicles, logs, todayLogs, latest, month, setMonth, vehicleId, setVehicleId, vehicle,
    loading, error, reloadVehicles, reloadLogs: async () => { await Promise.all([reloadLogs(), reloadLatest()]); }, reloadProfile,
  };
  return <DataCtx.Provider value={value}>{children}</DataCtx.Provider>;
}
