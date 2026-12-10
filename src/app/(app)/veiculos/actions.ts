"use server";

import { redirect } from "next/navigation";
import { getCurrentShop } from "@/lib/shop";
import { VEHICLE_TYPES, type VehicleType } from "@/lib/vehicles";

export type VehicleFormState = { error?: string } | null;

const text = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim() || null;
const num = (fd: FormData, k: string) => {
  const v = String(fd.get(k) ?? "").replace(",", ".").trim();
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
};

export async function createVehicle(_: VehicleFormState, fd: FormData): Promise<VehicleFormState> {
  const { supabase, shop } = await getCurrentShop();

  const customerName = text(fd, "customer_name");
  const whatsapp = String(fd.get("customer_whatsapp") ?? "").replace(/\D/g, "");
  const model = text(fd, "model");
  const type = String(fd.get("type")) as VehicleType;
  const serial = text(fd, "serial_number")?.toUpperCase() ?? null;
  const plate = text(fd, "plate")?.toUpperCase().replace(/[^A-Z0-9]/g, "") || null;
  const batteryAh = num(fd, "battery_ah");
  const km = num(fd, "current_km");

  if (!customerName) return { error: "Informe o nome do cliente." };
  if (whatsapp.length < 10) return { error: "Informe o WhatsApp do cliente com DDD." };
  if (!model) return { error: "Informe o modelo do veículo." };
  if (!VEHICLE_TYPES.includes(type)) return { error: "Escolha o tipo do veículo." };
  if (!serial && !plate) return { error: "Informe o número de série ou a placa, para achar o veículo depois." };
  if (Number.isNaN(batteryAh) || Number.isNaN(km)) return { error: "Bateria e quilometragem precisam ser números." };

  const { data: customer, error: cErr } = await supabase
    .from("customers")
    .insert({ shop_id: shop.id, name: customerName, whatsapp, cpf: text(fd, "customer_cpf"), email: text(fd, "customer_email") })
    .select("id")
    .single();
  if (cErr || !customer) return { error: "Não foi possível salvar o cliente." };

  const { data: vehicle, error: vErr } = await supabase
    .from("vehicles")
    .insert({
      shop_id: shop.id,
      customer_id: customer.id,
      type,
      brand: text(fd, "brand"),
      model,
      serial_number: serial,
      plate,
      battery_ah: batteryAh,
      battery_serial: text(fd, "battery_serial")?.toUpperCase() ?? null,
      current_km: km === null ? null : Math.round(km),
    })
    .select("id")
    .single();

  if (vErr || !vehicle) {
    await supabase.from("customers").delete().eq("id", customer.id);
    if (vErr?.code === "23505") return { error: "Já existe um veículo com esse número de série nesta oficina." };
    return { error: "Não foi possível salvar o veículo." };
  }

  redirect(fd.get("para") === "os" ? `/ordens/nova?veiculo=${vehicle.id}` : `/veiculos/${vehicle.id}`);
}
