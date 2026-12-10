import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Shop } from "@/lib/shop";
import { buildOrderPdf } from "@/lib/pdf";

/** Monta o PDF da OS com os dados do banco, salva no Storage e grava o caminho na OS. */
export async function generateOrderPdf(supabase: SupabaseClient, shop: Shop, orderId: string) {
  const { data: o } = await supabase
    .from("service_orders")
    .select(
      "id, number, created_at, delivered_at, km_in, reported_issue, signed_at, signature_path, vehicles(type, brand, model, serial_number, plate, battery_ah, battery_serial, customers(name, whatsapp, cpf))",
    )
    .eq("shop_id", shop.id)
    .eq("id", orderId)
    .maybeSingle();
  if (!o) return null;

  const [{ data: checklist }, { data: quote }, { data: decision }, { data: events }, { data: reminder }] = await Promise.all([
    supabase.from("checklist_items").select("area, item, condition, note").eq("order_id", o.id).order("position"),
    supabase.from("quote_items").select("kind, description, quantity, unit_price").eq("order_id", o.id).order("position"),
    supabase.from("quote_approvals").select("decision, decided_at").eq("order_id", o.id).order("decided_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("order_status_events").select("status, created_at").eq("order_id", o.id).order("created_at"),
    supabase.from("service_reminders").select("due_date, due_km").eq("order_id", o.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);

  let signaturePng: Uint8Array | null = null;
  if (o.signature_path) {
    const { data: blob } = await supabase.storage.from("os-files").download(o.signature_path);
    if (blob) signaturePng = new Uint8Array(await blob.arrayBuffer());
  }

  type V = { type: string; brand: string | null; model: string; serial_number: string | null; plate: string | null; battery_ah: number | null; battery_serial: string | null; customers: { name: string; whatsapp: string; cpf: string | null } };
  const v = o.vehicles as unknown as V;

  const bytes = await buildOrderPdf({
    shop,
    order: o,
    vehicle: v,
    customer: v.customers,
    checklist: checklist ?? [],
    quote: quote ?? [],
    quoteDecision: decision ?? null,
    events: events ?? [],
    nextReview: reminder ? { date: reminder.due_date, km: reminder.due_km } : null,
    signaturePng,
  });

  const path = `${shop.id}/${o.id}/os-${o.number}.pdf`;
  const { error } = await supabase.storage.from("os-files").upload(path, bytes, { contentType: "application/pdf", upsert: true });
  if (error) return null;
  await supabase.from("service_orders").update({ pdf_path: path }).eq("id", o.id);
  return path;
}
