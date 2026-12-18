import { createClient } from "@supabase/supabase-js";

/* Sesi login disimpan di sessionStorage (bukan localStorage):
   otomatis terhapus saat tab ditutup → setiap buka tab baru harus login lagi.
   Reload halaman di tab yang sama tetap login. */
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      storage: typeof window !== "undefined" ? window.sessionStorage : undefined,
    },
  }
);