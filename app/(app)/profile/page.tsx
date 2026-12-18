"use client";
import { FormEvent, useEffect, useState } from "react";
import { useData } from "@/lib/data";
import { supabase } from "@/lib/supabase";

type Msg = { type: "ok" | "error"; text: string } | null;

export default function ProfilePage() {
  const { user, profile, reloadProfile, reloadAll, vehicles, isAdmin } = useData();
  const [name, setName] = useState("");
  const [email, setEmail] = useState(user.email ?? "");
  const [m1, setM1] = useState<Msg>(null);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [m2, setM2] = useState<Msg>(null);
  const [m3, setM3] = useState<Msg>(null);

  useEffect(() => {
    setName(profile?.full_name ?? "");
  }, [profile]);

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from("profiles").update({ full_name: name.trim() || null, updated_at: new Date().toISOString() }).eq("id", user.id);
    if (error) return setM1({ type: "error", text: error.message });
    await reloadProfile();
    const newEmail = email.trim();
    if (newEmail && newEmail !== user.email) {
      const { error: e2 } = await supabase.auth.updateUser({ email: newEmail });
      if (e2) return setM1({ type: "error", text: e2.message });
      return setM1({ type: "ok", text: "Profil tersimpan. Cek kotak masuk email lama dan baru untuk konfirmasi perubahan email." });
    }
    setM1({ type: "ok", text: "Profil tersimpan." });
  }

  async function savePassword(e: FormEvent) {
    e.preventDefault();
    if (pw.length < 6) return setM2({ type: "error", text: "Password minimal 6 karakter." });
    if (pw !== pw2) return setM2({ type: "error", text: "Konfirmasi password tidak sama." });
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) return setM2({ type: "error", text: error.message });
    setPw(""); setPw2("");
    setM2({ type: "ok", text: "Password berhasil diganti." });
  }

  async function seed() {
    const { error } = await supabase.rpc("seed_demo_logs");
    if (error) return setM3({ type: "error", text: error.message });
    await reloadAll();
    setM3({ type: "ok", text: "Data contoh 7 hari ditambahkan." });
  }

  return (
    <div className="page-stack narrow">
      <section className="card">
        <header className="card-head"><h3>Profil</h3><span className={`role ${isAdmin ? "admin" : ""}`}>{isAdmin ? "Admin" : "User"}</span></header>
        <form onSubmit={saveProfile} className="card-body form-col">
          <div className="field"><label htmlFor="fn">Nama lengkap</label><input id="fn" className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="field"><label htmlFor="em">Email</label><input id="em" className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          {m1 && <p className={`msg ${m1.type}`}>{m1.text}</p>}
          <div className="row-end"><button className="btn">Simpan profil</button></div>
        </form>
      </section>

      <section className="card">
        <header className="card-head"><h3>Ganti password</h3></header>
        <form onSubmit={savePassword} className="card-body form-col">
          <div className="field"><label htmlFor="p1">Password baru</label><input id="p1" className="input" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></div>
          <div className="field"><label htmlFor="p2">Ulangi password baru</label><input id="p2" className="input" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></div>
          {m2 && <p className={`msg ${m2.type}`}>{m2.text}</p>}
          <div className="row-end"><button className="btn">Ganti password</button></div>
        </form>
      </section>

      {isAdmin && (
      <section className="card">
        <header className="card-head"><h3>Data contoh</h3></header>
        <div className="card-body form-col">
          <p className="muted">Untuk uji tampilan: isi riwayat fuel level 7 hari (interval 10 menit) ke semua kendaraan ({vehicles.length} kendaraan).</p>
          {m3 && <p className={`msg ${m3.type}`}>{m3.text}</p>}
          <div className="row-end"><button className="btn ghost" onClick={seed} disabled={!vehicles.length}>Muat data contoh</button></div>
        </div>
      </section>
      )}
    </div>
  );
}