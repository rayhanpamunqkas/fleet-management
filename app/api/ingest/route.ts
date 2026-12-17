import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

/**
 * Endpoint untuk perangkat (ESP32) mengirim data bahan bakar.
 * POST /api/ingest
 * Header : x-api-key: <INGEST_API_KEY>
 * Body   : { "vehicle_id": "<uuid>", "fuel_liters": 42.5, "engine_on": true, "op_hours": 0.01 }
 */
export async function POST(req: NextRequest) {
  if (!process.env.INGEST_API_KEY || req.headers.get("x-api-key") !== process.env.INGEST_API_KEY) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const b = await req.json().catch(() => null);
  if (!b || typeof b.vehicle_id !== "string" || !Number.isFinite(Number(b.fuel_liters))) {
    return NextResponse.json({ error: "vehicle_id dan fuel_liters wajib diisi" }, { status: 400 });
  }
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
  const { error } = await admin.from("fuel_logs").insert({
    vehicle_id: b.vehicle_id,
    fuel_liters: Number(b.fuel_liters),
    engine_on: Boolean(b.engine_on),
    op_hours: Number(b.op_hours ?? 0),
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
