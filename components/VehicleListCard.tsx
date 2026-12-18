"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { MoreVertical, Pencil, Plus, Search, Trash2 } from "lucide-react";
import Card from "./Card";
import { useData } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import type { Vehicle } from "@/lib/types";
import { fmt, zoneColor } from "@/lib/metrics";

type MenuState = { x: number; y: number; vehicle: Vehicle } | null;
type FormState = { mode: "add" } | { mode: "edit"; vehicle: Vehicle } | null;

export default function VehicleListCard({ area, flat }: { area?: string; flat?: boolean }) {
  const { vehicles, latestMap, vehicleId, setVehicleId, reloadVehicles, reloadAll, isAdmin } = useData();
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
    return s ? vehicles.filter((v) => `${v.inventory_no} ${v.kind ?? ""} ${v.model ?? ""}`.toLowerCase().includes(s)) : vehicles;
  }, [vehicles, q]);

  const openMenu = (x: number, y: number, vehicle: Vehicle) => {
    if (!isAdmin) return;
    setMenu({ x: Math.min(x, window.innerWidth - 180), y: Math.min(y, window.innerHeight - 120), vehicle });
  };

  const toggleStatus = async (v: Vehicle) => {
    const { error } = await supabase.from("vehicles").update({ status: v.status === "aktif" ? "nonaktif" : "aktif" }).eq("id", v.id);
    if (error) alert(error.message);
    await reloadVehicles();
  };

  const tools = (
    <>
      <label className="mini-search">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari…" aria-label="Cari kendaraan" />
        <Search size={15} />
      </label>
      {isAdmin && (
        <button className="add-btn" onClick={() => setForm({ mode: "add" })} title="Tambah kendaraan baru">
          <Plus size={16} /> <span>Tambah</span>
        </button>
      )}
    </>
  );

  const body = (
    <>
      {vehicles.length === 0 ? (
        <p className="empty">Belum ada kendaraan.{isAdmin ? " Klik “Tambah” untuk mendaftarkan kendaraan pertama." : " Admin dapat menambahkan kendaraan."}</p>
      ) : list.length === 0 ? (
        <p className="empty">Tidak ada kendaraan yang cocok dengan “{q}”.</p>
      ) : (
        <ul className="vlist">
          {list.map((v) => {
            const on = v.status === "aktif";
            const lv = latestMap[v.id];
            const cap = Number(v.tank_capacity);
            const pct = lv && cap > 0 ? Math.min(1, lv.fuel / cap) : 0;
            const color = lv ? zoneColor(pct) : "#7b8aa8";
            const sw = <span className="knob" />;
            return (
              <li
                key={v.id}
                className={`vrow ${v.id === vehicleId ? "sel" : ""}`}
                tabIndex={0}
                onClick={() => setVehicleId(v.id)}
                onKeyDown={(e) => e.key === "Enter" && setVehicleId(v.id)}
                onContextMenu={(e) => {
                  if (!isAdmin) return;
                  e.preventDefault();
                  openMenu(e.clientX, e.clientY, v);
                }}
                onTouchStart={(e) => {
                  if (!isAdmin) return;
                  const t = e.touches[0];
                  press.current = setTimeout(() => openMenu(t.clientX, t.clientY, v), 550);
                }}
                onTouchEnd={() => press.current && clearTimeout(press.current)}
                onTouchMove={() => press.current && clearTimeout(press.current)}
              >
                {isAdmin ? (
                  <button className={`toggle ${on ? "on" : "off"}`} role="switch" aria-checked={on} aria-label={`Status ${v.inventory_no}: ${on ? "aktif" : "nonaktif"}`} title={`${on ? "Aktif" : "Nonaktif"} — klik untuk ubah`}
                    onClick={(e) => { e.stopPropagation(); toggleStatus(v); }}>{sw}</button>
                ) : (
                  <span className={`toggle ${on ? "on" : "off"}`} role="img" aria-label={on ? "Aktif" : "Nonaktif"} title={on ? "Aktif" : "Nonaktif"}>{sw}</span>
                )}

                <div className="vinfo">
                  <span className="vno">{v.inventory_no}</span>
                  <span className="vsub"><b>{v.kind ?? "-"}</b>{v.model && <i> {v.model}</i>}</span>
                </div>

                <div className="vfuel" title="Fuel level real-time / kapasitas tangki">
                  <div className="vfuel-num">
                    <b style={{ color }}>{lv ? fmt(lv.fuel) : "–"}</b>
                    <span> / {fmt(cap, 0)} L</span>
                  </div>
                  <div className="vbar"><i style={{ width: `${pct * 100}%`, background: color }} /></div>
                </div>

                {isAdmin && (
                  <button className="kebab" aria-label={`Menu ${v.inventory_no}`}
                    onClick={(e) => { e.stopPropagation(); const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); openMenu(r.left - 120, r.bottom + 4, v); }}>
                    <MoreVertical size={16} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {isAdmin && <p className="muted hint">Klik kanan (atau tekan lama di layar sentuh) pada kendaraan untuk edit / hapus.</p>}
    </>
  );

  return (
    <>
      <Card title="List Kendaraan" area={area} flat={flat} right={tools} href="/menu/kendaraan">
        {body}
      </Card>

      {menu && (
        <div className="ctx" style={{ left: menu.x, top: menu.y }} role="menu" onClick={(e) => e.stopPropagation()}>
          <button role="menuitem" onClick={() => { setForm({ mode: "edit", vehicle: menu.vehicle }); setMenu(null); }}><Pencil size={15} /> Edit data</button>
          <button role="menuitem" className="danger" onClick={() => { setDel(menu.vehicle); setMenu(null); }}><Trash2 size={15} /> Hapus</button>
        </div>
      )}

      {form && <VehicleForm state={form} onClose={() => setForm(null)} onSaved={async () => { setForm(null); await reloadVehicles(); }} />}

      {del && (
        <div className="overlay" onClick={() => setDel(null)}>
          <div className="modal small" role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h3>Hapus kendaraan?</h3>
            <p className="muted"><b>{del.inventory_no}</b> beserta seluruh riwayat fuel level-nya akan dihapus permanen.</p>
            <div className="row-end">
              <button className="btn ghost" onClick={() => setDel(null)}>Batal</button>
              <button className="btn danger" onClick={async () => {
                const { error } = await supabase.from("vehicles").delete().eq("id", del.id);
                if (error) alert(error.message);
                setDel(null);
                await reloadAll();
              }}>Hapus</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function VehicleForm({ state, onClose, onSaved }: { state: NonNullable<FormState>; onClose: () => void; onSaved: () => void }) {
  const v = state.mode === "edit" ? state.vehicle : null;
  const [inv, setInv] = useState(v?.inventory_no ?? "");
  const [kind, setKind] = useState(v?.kind ?? "");
  const [model, setModel] = useState(v?.model ?? "");
  const [tank, setTank] = useState(String(v?.tank_capacity ?? 100));
  const [status, setStatus] = useState<Vehicle["status"]>(v?.status ?? "aktif");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const payload = { inventory_no: inv.trim().toUpperCase(), kind: kind.trim() || null, model: model.trim() || null, tank_capacity: Number(tank), status };
    const { error } = v ? await supabase.from("vehicles").update(payload).eq("id", v.id) : await supabase.from("vehicles").insert(payload);
    setBusy(false);
    if (error) setErr(error.code === "23505" ? "Nomor inventaris sudah terdaftar." : error.message);
    else onSaved();
  }

  return (
    <div className="overlay" onClick={onClose}>
      <form className="modal small" onSubmit={submit} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <h3>{v ? "Edit kendaraan" : "Tambah kendaraan"}</h3>
        <div className="field"><label>Nomor inventaris</label><input className="input" required value={inv} onChange={(e) => setInv(e.target.value)} placeholder="DT-001" /></div>
        <div className="field"><label>Jenis kendaraan</label><input className="input" value={kind} onChange={(e) => setKind(e.target.value)} placeholder="Dump Truck, Excavator…" /></div>
        <div className="field"><label>Tipe kendaraan</label><input className="input" value={model} onChange={(e) => setModel(e.target.value)} placeholder="Hino 500 FM 260 JD" /></div>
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