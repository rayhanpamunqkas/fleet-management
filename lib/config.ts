export const APP_NAME = "Fuel Monitoring";

/* ============================================================
   >>> TEMPAT UPLOAD LOGO <<<
   Simpan file logo Anda di:  public/logo.png
   (atau ganti nama/format di bawah, mis. "/logo.svg")
   ============================================================ */
export const LOGO_SRC = "/logo.png";

/* ============================================================
   >>> TEMPAT UPLOAD FOTO BACKGROUND SLIDESHOW (HALAMAN LOGIN) <<<
   Simpan 3 foto di folder:  public/bg/
   lalu sesuaikan nama file di array berikut.
   Disarankan landscape, minimal 1920x1080, ukuran < 500 KB/foto.
   ============================================================ */
export const AUTH_SLIDES = ["/bg/slide-1.jpg", "/bg/slide-2.jpg", "/bg/slide-3.jpg"];
export const SLIDE_INTERVAL_MS = 6000;

/* Zona warna fuel level (persentase isi tangki): merah → kuning → hijau */
export const FUEL_ZONES = [
  { from: 0, to: 0.25, color: "#ef4444", text: "#dc2626" },
  { from: 0.25, to: 0.55, color: "#facc15", text: "#a16207" },
  { from: 0.55, to: 1, color: "#22c55e", text: "#15803d" },
];

/* Rentang waktu terkecil pada grafik (zoom maksimum) */
export const MIN_SPAN_MS = 60_000; // 1 menit

/* Batas pengambilan data grafik: 1000 baris per halaman × MAX_PAGES */
export const MAX_PAGES = 60;