"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentShop } from "@/lib/shop";
import { CHECKLIST_AREAS, DEFAULT_CHECKLIST, type ChecklistArea } from "@/lib/checklist";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/status";
import { dispatchMessage, enqueueMessage } from "@/lib/messages";
import { generateOrderPdf } from "@/lib/order-pdf";

export type ActionState = { error?: string; ok?: string } | null;

export async function createOrder(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase, shop, userId } = await getCurrentShop();
  const vehicleId = String(fd.get("vehicle_id") ?? "");
  const kmRaw = String(fd.get("km_in") ?? "").trim();
  const km = kmRaw ? Math.round(Number(kmRaw)) : null;
  const issue = String(fd.get("reported_issue") ?? "").trim();

  if (km !== null && (!Number.isFinite(km) || km < 0)) return { error: "Quilometragem inválida." };
  if (!issue) return { error: "Descreva o defeito relatado pelo cliente." };

  const { data: vehicle } = await supabase.from("vehicles").select("id, current_km").eq("shop_id", shop.id).eq("id", vehicleId).maybeSingle();
  if (!vehicle) return { error: "Veículo não encontrado." };

  const { data: order, error } = await supabase
    .from("service_orders")
    .insert({ shop_id: shop.id, vehicle_id: vehicle.id, km_in: km, reported_issue: issue, created_by: userId })
    .select("id")
    .single();
  if (error || !order) return { error: "Não foi possível abrir a OS." };

  const items = DEFAULT_CHECKLIST.map((c, i) => ({
    order_id: order.id,
    area: c.area,
    item: c.item,
    position: i,
    condition: fd.get(`cond_${i}`) === "avaria" ? "avaria" : "ok",
    note: String(fd.get(`note_${i}`) ?? "").trim() || null,
  }));
  await supabase.from("checklist_items").insert(items);

  if (km !== null && (vehicle.current_km === null || km > vehicle.current_km)) {
    await supabase.from("vehicles").update({ current_km: km }).eq("id", vehicle.id);
  }

  await enqueueMessage(supabase, shop, order.id, "link_os");
  redirect(`/ordens/${order.id}?nova=1`);
}

export async function setOrderStatus(orderId: string, status: OrderStatus) {
  const { supabase, shop } = await getCurrentShop();
  if (!ORDER_STATUSES.includes(status)) return;
  const { data } = await supabase.from("service_orders").update({ status }).eq("shop_id", shop.id).eq("id", orderId).neq("status", status).select("id");
  if (data?.length && status === "pronto") await enqueueMessage(supabase, shop, orderId, "pronto");
  revalidatePath(`/ordens/${orderId}`);
}

export async function uploadPhoto(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase, shop } = await getCurrentShop();
  const orderId = String(fd.get("order_id") ?? "");
  const area = String(fd.get("area") ?? "outro") as ChecklistArea;
  const file = fd.get("photo");

  if (!(file instanceof File) || file.size === 0) return { error: "Nenhuma foto recebida." };
  if (!file.type.startsWith("image/")) return { error: "O arquivo precisa ser uma imagem." };
  if (file.size > 3_500_000) return { error: "Foto grande demais." };
  if (!CHECKLIST_AREAS.includes(area)) return { error: "Área inválida." };

  const { data: order } = await supabase.from("service_orders").select("id").eq("shop_id", shop.id).eq("id", orderId).maybeSingle();
  if (!order) return { error: "OS não encontrada." };

  const path = `${shop.id}/${order.id}/${randomUUID()}.jpg`;
  const { error: upErr } = await supabase.storage.from("os-files").upload(path, file, { contentType: file.type, upsert: false });
  if (upErr) return { error: "Falha ao enviar a foto." };

  await supabase.from("order_photos").insert({ order_id: order.id, storage_path: path, caption: area });
  revalidatePath(`/ordens/${order.id}`);
  return { ok: "Foto enviada." };
}

async function orderOfShop(orderId: string) {
  const ctx = await getCurrentShop();
  const { data } = await ctx.supabase
    .from("service_orders")
    .select("id, status, signed_at")
    .eq("shop_id", ctx.shop.id)
    .eq("id", orderId)
    .maybeSingle();
  return { ...ctx, order: data };
}

export async function saveSignature(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase, shop, order } = await orderOfShop(String(fd.get("order_id") ?? ""));
  if (!order) return { error: "OS não encontrada." };
  if (order.signed_at) return { error: "Esta OS já foi assinada." };
  const file = fd.get("signature");
  if (!(file instanceof File) || file.size === 0 || file.size > 1_000_000 || file.type !== "image/png") {
    return { error: "Assinatura inválida. Tente de novo." };
  }
  const path = `${shop.id}/${order.id}/assinatura.png`;
  const { error } = await supabase.storage.from("os-files").upload(path, file, { contentType: "image/png", upsert: true });
  if (error) return { error: "Falha ao salvar a assinatura." };
  await supabase.from("service_orders").update({ signature_path: path, signed_at: new Date().toISOString() }).eq("id", order.id);
  revalidatePath(`/ordens/${order.id}`);
  return { ok: "Assinatura registrada." };
}

async function quoteDecided(supabase: Awaited<ReturnType<typeof getCurrentShop>>["supabase"], orderId: string) {
  const { count } = await supabase.from("quote_approvals").select("*", { count: "exact", head: true }).eq("order_id", orderId);
  return Boolean(count);
}

export async function addQuoteItem(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase, order } = await orderOfShop(String(fd.get("order_id") ?? ""));
  if (!order) return { error: "OS não encontrada." };
  if (order.status === "entregue" || (await quoteDecided(supabase, order.id))) return { error: "O orçamento já foi decidido pelo cliente." };

  const kind = fd.get("kind") === "mao_de_obra" ? "mao_de_obra" : "peca";
  const description = String(fd.get("description") ?? "").trim();
  const quantity = Number(String(fd.get("quantity") ?? "1").replace(",", "."));
  const unitPrice = Number(String(fd.get("unit_price") ?? "").replace(",", "."));
  if (!description) return { error: "Descreva o item." };
  if (!(quantity > 0)) return { error: "Quantidade inválida." };
  if (!(unitPrice >= 0)) return { error: "Valor inválido." };

  const { count } = await supabase.from("quote_items").select("*", { count: "exact", head: true }).eq("order_id", order.id);
  const { error } = await supabase.from("quote_items").insert({
    order_id: order.id,
    kind,
    description,
    quantity,
    unit_price: Math.round(unitPrice * 100) / 100,
    position: count ?? 0,
  });
  if (error) return { error: "Não foi possível adicionar o item." };
  revalidatePath(`/ordens/${order.id}`);
  return { ok: "Item adicionado." };
}

export async function removeQuoteItem(orderId: string, itemId: string) {
  const { supabase, order } = await orderOfShop(orderId);
  if (!order || (await quoteDecided(supabase, order.id))) return;
  await supabase.from("quote_items").delete().eq("order_id", order.id).eq("id", itemId);
  revalidatePath(`/ordens/${order.id}`);
}

export async function sendQuote(orderId: string) {
  const { supabase, shop, order } = await orderOfShop(orderId);
  if (!order) return;
  const { count } = await supabase.from("quote_items").select("*", { count: "exact", head: true }).eq("order_id", order.id);
  if (!count) return;
  await enqueueMessage(supabase, shop, order.id, "orcamento");
  revalidatePath(`/ordens/${order.id}`);
}

export async function deliverOrder(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase, shop, order } = await orderOfShop(String(fd.get("order_id") ?? ""));
  if (!order) return { error: "OS não encontrada." };
  if (order.status === "entregue") return { error: "Esta OS já foi entregue." };

  const date = String(fd.get("next_date") ?? "").trim();
  const kmRaw = String(fd.get("next_km") ?? "").trim();
  const km = kmRaw ? Math.round(Number(kmRaw)) : null;
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Data da próxima revisão inválida." };
  if (km !== null && !(km > 0)) return { error: "Quilometragem da próxima revisão inválida." };

  const { data: o } = await supabase.from("service_orders").select("vehicle_id").eq("id", order.id).single();
  const { error } = await supabase.from("service_orders").update({ status: "entregue" }).eq("id", order.id);
  if (error || !o) return { error: "Não foi possível registrar a entrega." };

  if (date || km) {
    await supabase.from("service_reminders").insert({ shop_id: shop.id, vehicle_id: o.vehicle_id, order_id: order.id, due_date: date || null, due_km: km });
  }
  await generateOrderPdf(supabase, shop, order.id);
  revalidatePath(`/ordens/${order.id}`);
  return { ok: "Entrega registrada." };
}

export async function regeneratePdf(orderId: string) {
  const { supabase, shop, order } = await orderOfShop(orderId);
  if (!order) return;
  await generateOrderPdf(supabase, shop, order.id);
  revalidatePath(`/ordens/${order.id}`);
}

export async function resendMessage(orderId: string, messageId: string) {
  const { supabase, shop } = await getCurrentShop();
  await dispatchMessage(supabase, shop, messageId);
  revalidatePath(`/ordens/${orderId}`);
}

export async function markReminderNotified(reminderId: string): Promise<ActionState> {
  const { supabase, shop } = await getCurrentShop();
  const { data: r } = await supabase
    .from("service_reminders")
    .update({ status: "avisado" })
    .eq("shop_id", shop.id)
    .eq("id", reminderId)
    .eq("status", "agendado")
    .select("order_id")
    .maybeSingle();
  const sent = r?.order_id ? await enqueueMessage(supabase, shop, r.order_id, "lembrete_revisao") : true;
  if (!sent) {
    await supabase.from("service_reminders").update({ status: "agendado" }).eq("shop_id", shop.id).eq("id", reminderId);
    return { error: "Não foi enviado. Tente de novo." };
  }
  revalidatePath("/painel");
  return null;
}
