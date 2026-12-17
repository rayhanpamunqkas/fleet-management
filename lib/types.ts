export type Vehicle = {
  id: string;
  plate: string;
  name: string;
  type: string | null;
  tank_capacity: number;
  status: "aktif" | "nonaktif";
  created_at: string;
};

export type FuelLog = {
  id: number;
  vehicle_id: string;
  logged_at: string;
  fuel_liters: number;
  engine_on: boolean;
  op_hours: number;
};

export type Profile = { id: string; full_name: string | null; phone: string | null };
