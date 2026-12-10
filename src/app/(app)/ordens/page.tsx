import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Ordens" };

export default function OrdensPage() {
  return (
    <>
      <PageHeader eyebrow="Oficina" title="Ordens de serviço" />
      <ComingSoon what="Lista de OS com filtros por status e busca." week={2} />
    </>
  );
}
