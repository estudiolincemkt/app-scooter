export const VEHICLE_TYPES = ["scooter", "ebike", "patinete", "outro"] as const;
export type VehicleType = (typeof VEHICLE_TYPES)[number];

export const VEHICLE_TYPE_LABEL: Record<VehicleType, string> = {
  scooter: "Scooter",
  ebike: "E-bike",
  patinete: "Patinete",
  outro: "Outro",
};

export type VehicleRow = {
  id: string;
  type: VehicleType;
  brand: string | null;
  model: string;
  serial_number: string | null;
  plate: string | null;
  battery_ah: number | null;
  battery_serial: string | null;
  current_km: number | null;
  customers: { id: string; name: string; whatsapp: string } | null;
};

export const VEHICLE_SELECT =
  "id, type, brand, model, serial_number, plate, battery_ah, battery_serial, current_km, customers(id, name, whatsapp)";

export function vehicleName(v: Pick<VehicleRow, "brand" | "model">) {
  return [v.brand, v.model].filter(Boolean).join(" ");
}

/** Limpa o termo de busca para uso seguro num filtro ilike do PostgREST. */
export function cleanSearch(q: string) {
  return q.replace(/[^\p{L}\p{N}\- ]/gu, "").trim().slice(0, 40);
}
