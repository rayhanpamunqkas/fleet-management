"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Forklift, FileText, Fuel, Gauge, Home, LineChart, LogOut, Settings, Timer } from "lucide-react";
import { useData } from "@/lib/data";
import { supabase } from "@/lib/supabase";

const MENU = [
  { href: "/menu/peralatan", label: "List Peralatan", Icon: Forklift },
  { href: "/menu/running-hour", label: "Running Hour", Icon: Timer },
  { href: "/menu/fuel-index", label: "Fuel Consumption Index", Icon: Gauge },
  { href: "/menu/fuel-consumption", label: "Fuel Consumption", Icon: Fuel },
  { href: "/menu/grafik", label: "Fuel Consumption Chart", Icon: LineChart },
];

export default function Sidebar() {
  const path = usePathname();
  const router = useRouter();
  const { isAdmin } = useData();
  const item = (href: string, label: string, Icon: typeof Home) => (
    <Link key={href} href={href} className={`nav-btn ${path === href ? "active" : ""}`} title={label} aria-label={label} aria-current={path === href ? "page" : undefined}>
      <Icon size={22} />
    </Link>
  );
  return (
    <nav className="sidebar" aria-label="Navigasi utama">
      <div className="pill">{item("/dashboard", "Dashboard", Home)}</div>
      <div className="pill grow">{MENU.map((m) => item(m.href, m.label, m.Icon))}
        {isAdmin && item("/report", "Export Executive Summary", FileText)}</div>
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