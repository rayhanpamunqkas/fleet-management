# Fuel Monitoring Dashboard

Next.js 14 (App Router) + Supabase (Auth + PostgreSQL + Realtime) → deploy di Vercel.

## 1. Siapkan Supabase
1. Buat project di https://supabase.com
2. **SQL Editor** → tempel & jalankan seluruh isi `supabase/schema.sql`
3. **Authentication → Providers → Email**: aktif. (Untuk uji cepat, matikan "Confirm email".)
4. **Authentication → URL Configuration**: isi *Site URL* dengan URL Vercel Anda (dan `http://localhost:3000` untuk lokal).
5. **Project Settings → API**: salin `Project URL`, `anon key`, dan `service_role key`.

## 2. Jalankan lokal
```bash
npm install
cp .env.example .env.local   # isi nilainya
npm run dev                  # http://localhost:3000
```

## 3. Logo & foto background
- Logo → `public/logo.png` (nama file diatur di `lib/config.ts` → `LOGO_SRC`)
- 3 foto slideshow login → `public/bg/slide-1.jpg`, `slide-2.jpg`, `slide-3.jpg`
  (daftar & interval diatur di `lib/config.ts` → `AUTH_SLIDES`, `SLIDE_INTERVAL_MS`)

## 4. Deploy ke Vercel
1. Push folder ini ke GitHub → https://vercel.com/new → import repo
2. Di **Environment Variables**, isi 4 variabel dari `.env.example`
3. Deploy. Setiap `git push` akan otomatis deploy ulang.

## 5. Kirim data dari ESP32 (opsional)
```
POST https://<domain-anda>/api/ingest
x-api-key: <INGEST_API_KEY>
Content-Type: application/json

{"vehicle_id":"<uuid kendaraan>","fuel_liters":42.5,"engine_on":true,"op_hours":0.01}
```
`vehicle_id` bisa dilihat di tabel `vehicles` (Supabase → Table Editor). Data masuk langsung tampil di gauge & grafik (Realtime).
