"use client";
import { useData } from "@/lib/data";

export default function VehicleSelect() {
  const { vehicles, vehicleId, setVehicleId } = useData();
  if (!vehicles.length) return null;
  return (
    <select className="select compact" aria-label="Pilih kendaraan" value={vehicleId ?? ""} onChange={(e) => setVehicleId(e.target.value)}>
      {vehicles.map((v) => (
        <option key={v.id} value={v.id}>{v.name} · {v.plate}</option>
      ))}
    </select>
  );
}
