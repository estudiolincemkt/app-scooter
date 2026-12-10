import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus } from "lucide-react";
import { getCurrentShop } from "@/lib/shop";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { buttonClass } from "@/components/ui/button";
import { VEHICLE_SELECT, VEHICLE_TYPE_LABEL, vehicleName, type VehicleRow } from "@/lib/vehicles";
import { formatDateTime } from "@/lib/format";
import type { OrderStatus } from "@/lib/status";

export const metadata: Metadata = { title: "Veículo" };

export default async function VeiculoPage({ params }: PageProps<"/veiculos/[id]">) {
  const { id } = await params;
  const { supabase, shop } = await getCurrentShop();

  const [{ data: v }, { data: orders }] = await Promise.all([
    supabase.from("vehicles").select(VEHICLE_SELECT).eq("shop_id", shop.id).eq("id", id).maybeSingle(),
    supabase
      .from("service_orders")
      .select("id, number, status, created_at, km_in, reported_issue")
      .eq("shop_id", shop.id)
      .eq("vehicle_id", id)
      .order("created_at", { ascending: false }),
  ]);
  if (!v) notFound();
  const vehicle = v as unknown as VehicleRow;

  const facts = [
    ["Tipo", VEHICLE_TYPE_LABEL[vehicle.type]],
    ["Número de série", vehicle.serial_number],
    ["Placa", vehicle.plate],
    ["Bateria", vehicle.battery_ah ? `${vehicle.battery_ah} Ah` : null],
    ["Série da bateria", vehicle.battery_serial],
    ["Quilometragem", vehicle.current_km != null ? `${vehicle.current_km} km` : null],
  ];

  return (
    <>
      <PageHeader
        eyebrow="Veículos"
        title={vehicleName(vehicle)}
        action={<Link href={`/ordens/nova?veiculo=${vehicle.id}`} className={buttonClass("primary")}><Plus className="size-4" /> Nova OS</Link>}
      />
      <div className="grid gap-3 lg:grid-cols-3">
        <Card>
          <h2 className="mb-4 text-xl">Dados</h2>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {facts.map(([k, val]) => (
              <div key={k}>
                <dt className="text-muted">{k}</dt>
                <dd>{val || "—"}</dd>
              </div>
            ))}
          </dl>
          <h2 className="mt-6 mb-2 text-xl">Cliente</h2>
          <p className="text-sm">{vehicle.customers?.name}</p>
          <p className="text-sm text-muted">{vehicle.customers?.whatsapp}</p>
        </Card>
        <Card className="p-0 lg:col-span-2">
          <h2 className="p-5 pb-3 text-xl">Histórico de revisões</h2>
          {!orders?.length ? (
            <p className="px-5 pb-6 text-sm text-muted">Nenhuma OS para este veículo ainda.</p>
          ) : (
            <ul className="divide-y divide-line">
              {orders.map((o) => (
                <li key={o.id}>
                  <Link href={`/ordens/${o.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-sm hover:bg-bg">
                    <span className="w-14 font-medium">#{o.number}</span>
                    <span className="min-w-40 flex-1 truncate text-muted">{o.reported_issue || "Sem defeito relatado"}</span>
                    <span className="text-muted">{formatDateTime(o.created_at)}</span>
                    <StatusBadge status={o.status as OrderStatus} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
