"use client";
import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, ChevronDown, Mail, Search, User as UserIcon } from "lucide-react";
import Logo from "./Logo";
import { useData } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import { APP_NAME } from "@/lib/config";

type Pop = null | "bell" | "mail" | "user";

export default function Header() {
  const { user, profile, isAdmin } = useData();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [pop, setPop] = useState<Pop>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setPop(null);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const name = profile?.full_name || user.email?.split("@")[0] || "Pengguna";
  const toggle = (p: Exclude<Pop, null>) => setPop((cur) => (cur === p ? null : p));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    router.push(`/menu/peralatan${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`);
  };

  return (
    <header className="topbar" ref={ref}>
      <div className="brand">
        <Logo />
        <div>
          <h1>WELCOME TO DASHBOARD!</h1>
          <p>{APP_NAME}</p>
        </div>
      </div>

      <div className="tools">
        <form className="search" onSubmit={submit} role="search">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari peralatan…" aria-label="Cari peralatan" />
          <button aria-label="Cari"><Search size={18} /></button>
        </form>

        <div className="pop-wrap">
          <button className="round-btn" aria-label="Notifikasi" onClick={() => toggle("bell")}><Bell size={20} /></button>
          {pop === "bell" && <div className="dropdown"><p className="muted">Belum ada notifikasi.</p></div>}
        </div>
        <div className="pop-wrap">
          <button className="round-btn" aria-label="Pesan" onClick={() => toggle("mail")}><Mail size={20} /></button>
          {pop === "mail" && <div className="dropdown"><p className="muted">Belum ada pesan.</p></div>}
        </div>

        <div className="pop-wrap">
          <button className="user-chip" onClick={() => toggle("user")} aria-haspopup="menu" aria-expanded={pop === "user"}>
            <span className="avatar"><UserIcon size={20} /></span>
            <span className="who"><b><span className="nm">{name}</span><em className={`role ${isAdmin ? "admin" : ""}`}>{isAdmin ? "Admin" : "User"}</em></b><small>{user.email}</small></span>
            <ChevronDown size={18} />
          </button>
          {pop === "user" && (
            <div className="dropdown right" role="menu">
              <Link href="/profile" role="menuitem" onClick={() => setPop(null)}>Pengaturan profil</Link>
              <button role="menuitem" onClick={async () => { await supabase.auth.signOut(); router.replace("/login"); }}>Keluar</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}