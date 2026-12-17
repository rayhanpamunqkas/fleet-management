"use client";

import { ReactNode, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ArrowUpRight, X } from "lucide-react";

type Props = {
  title: string;
  area?: string;
  right?: ReactNode;
  /** konten tambahan yang hanya tampil di popup */
  detail?: ReactNode;
  /** tautan "buka halaman lengkap" di popup */
  href?: string;
  /** mode halaman penuh: tanpa tombol perbesar */
  flat?: boolean;
  children: ReactNode;
};

export default function Card({ title, area, right, detail, href, flat, children }: Props) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <>
      <section className={`card ${area ? `area-${area}` : ""}`}>
        <header className="card-head">
          <h3>{title}</h3>
          <div className="card-actions">
            {right}
            {!flat && (
              <button className="expand" aria-label={`Perbesar ${title}`} title="Perbesar" onClick={() => setOpen(true)}>
                <ArrowUpRight size={16} />
              </button>
            )}
          </div>
        </header>
        <div className="card-body">{children}</div>
      </section>

      {open &&
        createPortal(
          <div className="overlay" onClick={() => setOpen(false)}>
            <div className="modal expanded" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
              <header className="card-head">
                <h3>{title}</h3>
                <div className="card-actions">
                  {right}
                  <button className="expand" aria-label="Tutup" title="Tutup (Esc)" onClick={() => setOpen(false)}>
                    <X size={16} />
                  </button>
                </div>
              </header>
              <div className="card-body">{children}</div>
              {detail && <div className="modal-detail">{detail}</div>}
              {href && (
                <Link href={href} className="btn modal-link" onClick={() => setOpen(false)}>
                  Buka halaman lengkap
                </Link>
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
