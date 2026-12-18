"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useData } from "@/lib/data";
import { monthOptions } from "@/lib/metrics";

export default function MonthSelect() {
  const { month, setMonth } = useData();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const options = monthOptions();
  const current = options.find((o) => o.value === month) ?? options[0];

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div className="toolbar">
      <label htmlFor="bulan">Pilihan bulan</label>
      <div className="select-wrap" ref={ref}>
        <button
          id="bulan"
          type="button"
          className="select month-trigger"
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          <span>{current?.label}</span>
        </button>
        <ChevronDown size={18} />

        {open && (
          <ul className="month-menu" role="listbox" aria-labelledby="bulan">
            {options.map((o) => (
              <li key={o.value} role="option" aria-selected={o.value === month}>
                <button
                  type="button"
                  className={o.value === month ? "on" : ""}
                  onClick={() => {
                    setMonth(o.value);
                    setOpen(false);
                  }}
                >
                  {o.label}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}