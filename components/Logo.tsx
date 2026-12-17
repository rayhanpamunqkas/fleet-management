"use client";
import { useState } from "react";
import { LOGO_SRC } from "@/lib/config";

/* Logo dibaca dari LOGO_SRC (lihat lib/config.ts → public/logo.png).
   Jika file belum ada, otomatis tampil kotak "LOGO". */
export default function Logo({ className = "" }: { className?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={`logo-box ${className}`}>
      {failed ? (
        <span>LOGO</span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={LOGO_SRC} alt="Logo" onError={() => setFailed(true)} />
      )}
    </div>
  );
}
