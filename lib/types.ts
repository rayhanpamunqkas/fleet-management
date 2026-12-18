export type Vehicle = {
  id: string;
  inventory_no: string; // nomor inventaris
  kind: string | null; // jenis kendaraan
  model: string | null; // tipe kendaraan
  tank_capacity: number;
  status: "aktif" | "nonaktif";
  created_at: string;
};

export type Role = "admin" | "user";
export type Profile = { id: string; full_name: string | null; role: Role };