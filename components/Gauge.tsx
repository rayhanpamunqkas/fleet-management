"use client";
import { GAUGE_ZONES } from "@/lib/config";
import { fmt } from "@/lib/metrics";

const CX = 150, CY = 150, R = 112, W = 30;

const pt = (deg: number, r = R) => {
  const a = (deg * Math.PI) / 180;
  return [CX + r * Math.cos(a), CY + r * Math.sin(a)];
};

function arc(from: number, to: number) {
  const [x1, y1] = pt(180 + from * 180);
  const [x2, y2] = pt(180 + to * 180);
  return `M ${x1} ${y1} A ${R} ${R} 0 0 1 ${x2} ${y2}`;
}

export default function Gauge({ liters, capacity }: { liters: number; capacity: number }) {
  const pct = capacity > 0 ? Math.min(1, Math.max(0, liters / capacity)) : 0;
  const zone = GAUGE_ZONES.find((z) => pct >= z.from && pct <= z.to) ?? GAUGE_ZONES[0];
  return (
    <div className="gauge">
      <svg viewBox="0 0 300 190" role="img" aria-label={`Level bahan bakar ${fmt(liters)} liter dari ${fmt(capacity, 0)} liter`}>
        <defs>
          <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        <path d={arc(0, 1)} stroke="rgba(255,255,255,.08)" strokeWidth={W + 8} fill="none" strokeLinecap="butt" />
        {GAUGE_ZONES.map((z) => (
          <path key={z.color} d={arc(z.from + 0.006, z.to - 0.006)} stroke={z.color} strokeWidth={W} fill="none" opacity={pct >= z.from ? 1 : 0.35} filter="url(#glow)" />
        ))}
        {Array.from({ length: 11 }, (_, i) => {
          const [x1, y1] = pt(180 + (i / 10) * 180, R + W / 2 + 4);
          const [x2, y2] = pt(180 + (i / 10) * 180, R + W / 2 + (i % 5 === 0 ? 12 : 8));
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#c9dfdb" strokeWidth={i % 5 === 0 ? 2 : 1} opacity={0.7} />;
        })}
        <text x={CX - R} y={CY + 24} textAnchor="middle" fill="#c9dfdb" fontSize="13" fontWeight="700">E</text>
        <text x={CX + R} y={CY + 24} textAnchor="middle" fill="#c9dfdb" fontSize="13" fontWeight="700">F</text>
        <g style={{ transform: `rotate(${180 + pct * 180}deg)`, transformOrigin: `${CX}px ${CY}px`, transition: "transform .9s cubic-bezier(.2,.8,.2,1)" }}>
          <polygon points={`${CX},${CY - 5} ${CX + R - 6},${CY} ${CX},${CY + 5}`} fill="#f2efe7" />
        </g>
        <circle cx={CX} cy={CY} r={11} fill="#23245e" stroke="#f2efe7" strokeWidth={3} />
      </svg>
      <div className="gauge-value" style={{ color: zone.color }}>
        {fmt(liters)} <small>L</small>
      </div>
      <div className="muted gauge-sub">{fmt(pct * 100, 0)}% dari tangki {fmt(capacity, 0)} L</div>
    </div>
  );
}
