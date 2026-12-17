"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { MoreVertical, Pencil, Plus, Search, Trash2 } from "lucide-react";
import Card from "./Card";
import { useData } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import type { Vehicle } from "@/lib/types";
import { fmt } from "@/lib/metrics";

type MenuState = { x: number; y: number; vehicle: Vehicle } | null;
type FormState = { mode: "add" } | { mode: "edit"; vehicle: Vehicle } | null;

export default function VehicleListCard({ area, flat }: { area?: string; flat?: boolean }) {
  const { vehicles, vehicleId, setVehicleId, reloadVehicles, reloadLogs } = useData();
  const [q, setQ] = useState("");
  const [menu, setMenu] = useState<MenuState>(null);
  const [form, setForm] = useState<FormState>(null);
  const [del, setDel] = useState<Vehicle | null>(null);
  const press = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("q");
    if (p) setQ(p);
  }, []);

  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("click", close);
    window.addEventListener("scroll", close, true);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? vehicles.filter((v) => `${v.name} ${v.plate} ${v.type ?? ""}`.toLowerCase().includes(s)) : vehicles;
  }, [vehicles, q]);

  const openMenu = (x: number, y: number, vehicle: Vehicle) =>
    setMenu({ x: Math.min(x, window.innerWidth - 180), y: Math.min(y, window.innerHeight - 120), vehicle });

  const tools = (
    <>
      <label className="mini-search">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari…" aria-label="Cari kendaraan" />
        <Search size={15} />
      </label>
      <button className="add-btn" onClick={() => setForm({ mode: "add" })} title="Tambah kendaraan baru">
        <Plus size={16} /> <span>Tambah</span>
      </button>
    </>
  );

  const body = (
    <>
      {vehicles.length === 0 ? (
        <p className="empty">Belum ada kendaraan. Klik “Tambah” untuk mendaftarkan kendaraan pertama.</p>
      ) : list.length === 0 ? (
        <p className="empty">Tidak ada kendaraan yang cocok dengan “{q}”.</p>
      ) : (
        <ul className={`vlist ${flat ? "tall" : ""}`}>
          {list.map((v) => (
            <li
              key={v.id}
              className={`vrow ${v.id === vehicleId ? "sel" : ""}`}
              tabIndex={0}
              onClick={() => setVehicleId(v.id)}
              onKeyDown={(e) => e.key === "Enter" && setVehicleId(v.id)}
              onContextMenu={(e) => {
                e.preventDefault();
                openMenu(e.clientX, e.clientY, v);
              }}
              onTouchStart={(e) => {
                const t = e.touches[0];
                press.current = setTimeout(() => openMenu(t.clientX, t.clientY, v), 550);
              }}
              onTouchEnd={() => press.current && clearTimeout(press.current)}
              onTouchMove={() => press.current && clearTimeout(press.current)}
            >
              <span className={`dot ${v.status}`} title={v.status} />
              <div className="vinfo">
                <strong>{v.name}</strong>
                <small>
                  {v.plate}
                  {v.type ? ` · ${v.type}` : ""} · {fmt(Number(v.tank_capacity), 0)} L
                </small>
              </div>
              <button
                className="kebab"
                aria-label={`Menu ${v.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                  openMenu(r.left - 120, r.bottom + 4, v);
                }}
              >
                <MoreVertical size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="muted hint">Klik kanan (atau tekan lama di layar sentuh) pada kendaraan untuk edit / hapus.</p>
    </>
  );

  return (
    <>
      <Card title="List Kendaraan" area={area} right={tools} flat={flat} href="/menu/kendaraan">
        {body}
      </Card>

      {menu && (
        <div className="ctx" style={{ left: menu.x, top: menu.y }} role="menu" onClick={(e) => e.stopPropagation()}>
          <button role="menuitem" onClick={() => { setForm({ mode: "edit", vehicle: menu.vehicle }); setMenu(null); }}>
            <Pencil size={15} /> Edit data
          </button>
          <button role="menuitem" className="danger" onClick={() => { setDel(menu.vehicle); setMenu(null); }}>
            <Trash2 size={15} /> Hapus
          </button>
        </div>
      )}

      {form && (
        <VehicleForm
          state={form}
          onClose={() => setForm(null)}
          onSaved={async () => {
            setForm(null);
            await reloadVehicles();
          }}
        />
      )}

      {del && (
        <div className="overlay" onClick={() => setDel(null)}>
          <div className="modal small" role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h3>Hapus kendaraan?</h3>
            <p className="muted">
              <b>{del.name}</b> ({del.plate}) beserta seluruh riwayat bahan bakarnya akan dihapus permanen.
            </p>
            <div className="row-end">
              <button className="btn ghost" onClick={() => setDel(null)}>Batal</button>
              <button
                className="btn danger"
                onClick={async () => {
                  const { error } = await supabase.from("vehicles").delete().eq("id", del.id);
                  if (error) alert(error.message);
                  setDel(null);
                  await reloadVehicles();
                  await reloadLogs();
                }}
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function VehicleForm({ state, onClose, onSaved }: { state: NonNullable<FormState>; onClose: () => void; onSaved: () => void }) {
  const v = state.mode === "edit" ? state.vehicle : null;
  const [plate, setPlate] = useState(v?.plate ?? "");
  const [name, setName] = useState(v?.name ?? "");
  const [type, setType] = useState(v?.type ?? "");
  const [tank, setTank] = useState(String(v?.tank_capacity ?? 100));
  const [status, setStatus] = useState<Vehicle["status"]>(v?.status ?? "aktif");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const payload = { plate: plate.trim().toUpperCase(), name: name.trim(), type: type.trim() || null, tank_capacity: Number(tank), status };
    const { error } = v
      ? await supabase.from("vehicles").update(payload).eq("id", v.id)
      : await supabase.from("vehicles").insert(payload);
    setBusy(false);
    if (error) setErr(error.code === "23505" ? "Nomor polisi sudah terdaftar." : error.message);
    else onSaved();
  }

  return (
    <div className="overlay" onClick={onClose}>
      <form className="modal small" onSubmit={submit} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <h3>{v ? "Edit kendaraan" : "Tambah kendaraan"}</h3>
        <div className="field"><label>Nomor polisi</label><input className="input" required value={plate} onChange={(e) => setPlate(e.target.value)} placeholder="B 1234 XYZ" /></div>
        <div className="field"><label>Nama kendaraan</label><input className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Dump Truck 01" /></div>
        <div className="field"><label>Jenis (opsional)</label><input className="input" value={type} onChange={(e) => setType(e.target.value)} placeholder="Truk, Excavator, Mobil…" /></div>
        <div className="two">
          <div className="field"><label>Kapasitas tangki (L)</label><input className="input" type="number" min="1" step="any" required value={tank} onChange={(e) => setTank(e.target.value)} /></div>
          <div className="field"><label>Status</label>
            <select className="input" value={status} onChange={(e) => setStatus(e.target.value as Vehicle["status"])}>
              <option value="aktif">Aktif</option>
              <option value="nonaktif">Nonaktif</option>
            </select>
          </div>
        </div>
        {err && <p className="msg error">{err}</p>}
        <div className="row-end">
          <button type="button" className="btn ghost" onClick={onClose}>Batal</button>
          <button className="btn" disabled={busy}>{busy ? "Menyimpan…" : "Simpan"}</button>
        </div>
      </form>
    </div>
  );
}
