"use client";

import { ReactNode, useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { DataProvider, useData } from "@/lib/data";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import MonthSelect from "@/components/MonthSelect";

export default function AppLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) router.replace("/login");
      else setUser(data.session.user);
      setChecked(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      if (!session) router.replace("/login");
      else setUser(session.user);
    });
    return () => sub.subscription.unsubscribe();
  }, [router]);

  if (!checked || !user) return <div className="boot"><div className="spinner" aria-label="Memuat" /></div>;

  return (
    <DataProvider user={user}>
      <Shell>{children}</Shell>
    </DataProvider>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { error } = useData();
  return (
    <div className="shell">
      <Sidebar />
      <main className="main">
        <Header />
        {path !== "/profile" && <MonthSelect />}
        {error && <p className="msg error">Gagal memuat data: {error}</p>}
        {children}
      </main>
    </div>
  );
}
