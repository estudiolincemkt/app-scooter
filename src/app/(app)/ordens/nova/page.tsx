import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentShop } from "@/lib/shop";
import { PageHeader } from "@/components/ui/page-header";
import { VEHICLE_SELECT, vehicleName, type VehicleRow } from "@/lib/vehicles";
import { OrderForm } from "./order-form";

export const metadata: Metadata = { title: "Nova OS" };

export default async function NovaOSPage({ searchParams }: PageProps<"/ordens/nova">) {
  const { veiculo } = await searchParams;
  if (typeof veiculo !== "string") redirect("/veiculos?para=os");

  const { supabase, shop } = await getCurrentShop();
  const { data } = await supabase.from("vehicles").select(VEHICLE_SELECT).eq("shop_id", shop.id).eq("id", veiculo).maybeSingle();
  if (!data) notFound();
  const v = data as unknown as VehicleRow;

  return (
    <>
      <PageHeader eyebrow="Nova OS · passo 2" title="Entrada e checklist" />
      <p className="-mt-4 mb-5 text-sm text-muted">
        {vehicleName(v)} · {v.serial_number ?? v.plate} · {v.customers?.name}{" "}
        <Link href="/veiculos?para=os" className="text-ink underline">trocar</Link>
      </p>
      <OrderForm vehicleId={v.id} lastKm={v.current_km} />
    </>
  );
}
