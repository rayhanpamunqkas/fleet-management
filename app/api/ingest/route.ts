import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

/**
 * Endpoint untuk perangkat/sensor (ESP32) mengirim fuel level.
 * POST /api/ingest
 * Header : x-api-key: <INGEST_API_KEY>
 * Body   : { "inventory_no": "DT-001"   (atau "vehicle_id": "<uuid>"),
 *            "fuel_liters": 42.5, "engine_on": true, "op_hours": 0.0028 }
 *   op_hours = jam mesin menyala sejak pengiriman sebelumnya (mis. 10 detik ON = 0.0028)
 */
export async function POST(req: NextRequest) {
  if (!process.env.INGEST_API_KEY || req.headers.get("x-api-key") !== process.env.INGEST_API_KEY) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const b = await req.json().catch(() => null);
  if (!b || !Number.isFinite(Number(b.fuel_liters)) || (typeof b.vehicle_id !== "string" && typeof b.inventory_no !== "string")) {
    return NextResponse.json({ error: "inventory_no (atau vehicle_id) dan fuel_liters wajib diisi" }, { status: 400 });
  }
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

  let vehicleId: string | undefined = b.vehicle_id;
  if (!vehicleId) {
    const { data } = await admin.from("vehicles").select("id").eq("inventory_no", String(b.inventory_no).toUpperCase()).maybeSingle();
    vehicleId = data?.id;
  }
  if (!vehicleId) return NextResponse.json({ error: "kendaraan tidak ditemukan" }, { status: 404 });

  const { error } = await admin.from("fuel_logs").insert({
    vehicle_id: vehicleId,
    fuel_liters: Number(b.fuel_liters),
    engine_on: Boolean(b.engine_on),
    op_hours: Number(b.op_hours ?? 0),
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}