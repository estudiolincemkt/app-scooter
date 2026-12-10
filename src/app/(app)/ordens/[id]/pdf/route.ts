import { NextResponse, type NextRequest } from "next/server";
import { getCurrentShop } from "@/lib/shop";
import { generateOrderPdf } from "@/lib/order-pdf";

export async function GET(_: NextRequest, { params }: RouteContext<"/ordens/[id]/pdf">) {
  const { id } = await params;
  const { supabase, shop } = await getCurrentShop();
  const { data: o } = await supabase.from("service_orders").select("id, status, pdf_path").eq("shop_id", shop.id).eq("id", id).maybeSingle();
  if (!o) return new NextResponse("OS não encontrada", { status: 404 });

  // Depois da entrega o PDF fica congelado; antes disso, sempre sai com os dados atuais.
  const path = o.status === "entregue" && o.pdf_path ? o.pdf_path : await generateOrderPdf(supabase, shop, o.id);
  if (!path) return new NextResponse("Não foi possível gerar o PDF", { status: 500 });
  const { data } = await supabase.storage.from("os-files").createSignedUrl(path, 300);
  if (!data) return new NextResponse("Não foi possível abrir o PDF", { status: 500 });
  return NextResponse.redirect(data.signedUrl);
}
