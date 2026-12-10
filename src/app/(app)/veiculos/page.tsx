import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { getCurrentShop } from "@/lib/shop";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClass } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { cleanSearch, VEHICLE_SELECT, VEHICLE_TYPE_LABEL, vehicleName, type VehicleRow } from "@/lib/vehicles";

export const metadata: Metadata = { title: "Veículos" };

export default async function VeiculosPage({ searchParams }: PageProps<"/veiculos">) {
  const { q, para } = await searchParams;
  const term = cleanSearch(typeof q === "string" ? q : "");
  const forNewOrder = para === "os";
  const { supabase, shop } = await getCurrentShop();

  let query = supabase.from("vehicles").select(VEHICLE_SELECT).eq("shop_id", shop.id).order("created_at", { ascending: false }).limit(50);
  if (term) query = query.or(`serial_number.ilike.%${term}%,plate.ilike.%${term}%,battery_serial.ilike.%${term}%`);
  const { data } = await query;
  const vehicles = (data ?? []) as unknown as VehicleRow[];

  const newHref = `/veiculos/novo?${new URLSearchParams({ ...(term ? { serie: term } : {}), ...(forNewOrder ? { para: "os" } : {}) })}`;

  return (
    <>
      <PageHeader
        eyebrow={forNewOrder ? "Nova OS · passo 1" : "Oficina"}
        title={forNewOrder ? "Qual é o veículo?" : "Veículos"}
        action={<Link href={newHref} className={buttonClass("secondary")}><Plus className="size-4" /> Cadastrar veículo</Link>}
      />

      <form className="relative mb-4">
        {forNewOrder && <input type="hidden" name="para" value="os" />}
        <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-subtle" />
        <Input name="q" defaultValue={term} placeholder="Buscar por número de série ou placa" className="h-14 pl-12 text-base" autoFocus={forNewOrder} />
      </form>

      {vehicles.length === 0 ? (
        <Card className="flex flex-col items-start gap-3 py-10">
          <p className="text-lg">{term ? `Nenhum veículo com “${term}”.` : "Nenhum veículo cadastrado ainda."}</p>
          <Link href={newHref} className={buttonClass("primary")}><Plus className="size-4" /> Cadastrar novo</Link>
        </Card>
      ) : (
        <Card className="p-0">
          <ul className="divide-y divide-line">
            {vehicles.map((v) => (
              <li key={v.id}>
                <Link
                  href={forNewOrder ? `/ordens/nova?veiculo=${v.id}` : `/veiculos/${v.id}`}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-4 text-sm hover:bg-bg"
                >
                  <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs text-primary-strong">{VEHICLE_TYPE_LABEL[v.type]}</span>
                  <span className="min-w-40 flex-1 font-medium">{vehicleName(v)}</span>
                  <span className="text-muted">{v.serial_number ? `Série ${v.serial_number}` : v.plate ? `Placa ${v.plate}` : ""}</span>
                  <span className="text-muted">{v.customers?.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
