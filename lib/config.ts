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

/* Zona warna gauge (persentase isi tangki): merah → kuning → hijau */
export const GAUGE_ZONES = [
  { from: 0, to: 0.25, color: "#ef4444" },
  { from: 0.25, to: 0.55, color: "#facc15" },
  { from: 0.55, to: 1, color: "#22c55e" },
];
