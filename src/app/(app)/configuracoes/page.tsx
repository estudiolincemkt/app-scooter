import type { Metadata } from "next";
import { getCurrentShop } from "@/lib/shop";
import { PageHeader } from "@/components/ui/page-header";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "Configurações" };

export default async function ConfiguracoesPage() {
  const { shop, role } = await getCurrentShop();
  return (
    <>
      <PageHeader eyebrow="Oficina" title="Configurações" />
      <SettingsForm shop={shop} canEdit={role === "owner"} />
    </>
  );
}
