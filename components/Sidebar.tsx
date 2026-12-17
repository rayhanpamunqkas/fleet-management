"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BarChart3, Car, Fuel, Gauge, Home, LogOut, Settings, Timer, Wrench } from "lucide-react";
import { supabase } from "@/lib/supabase";

const MENU = [
  { href: "/menu/kendaraan", label: "Kendaraan", Icon: Car },
  { href: "/menu/fuel", label: "Rata-rata Fuel", Icon: Fuel },
  { href: "/menu/operasional", label: "Operasional", Icon: Wrench },
  { href: "/menu/harian", label: "Ops. Hari Ini", Icon: Timer },
  { href: "/menu/parameter", label: "Parameter", Icon: Gauge },
  { href: "/menu/grafik", label: "Grafik Historis", Icon: BarChart3 },
];

export default function Sidebar() {
  const path = usePathname();
  const router = useRouter();
  const item = (href: string, label: string, Icon: typeof Home) => (
    <Link key={href} href={href} className={`nav-btn ${path === href ? "active" : ""}`} title={label} aria-label={label} aria-current={path === href ? "page" : undefined}>
      <Icon size={22} />
    </Link>
  );
  return (
    <nav className="sidebar" aria-label="Navigasi utama">
      <div className="pill">{item("/dashboard", "Dashboard", Home)}</div>
      <div className="pill grow">{MENU.map((m) => item(m.href, m.label, m.Icon))}</div>
      <div className="pill">
        {item("/profile", "Pengaturan profil", Settings)}
        <button
          className="nav-btn"
          title="Keluar"
          aria-label="Keluar"
          onClick={async () => {
            await supabase.auth.signOut();
            router.replace("/login");
          }}
        >
          <LogOut size={22} />
        </button>
      </div>
    </nav>
  );
}
