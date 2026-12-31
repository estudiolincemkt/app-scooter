import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isWhatsAppEnabled, renderText, sendTemplate, type MessageKind } from "@/lib/whatsapp/client";

type OrderCustomer = {
  public_token: string;
  vehicles: { customers: { id: string; name: string; whatsapp: string } | null } | null;
};

/**
 * Registra a mensagem em outbound_messages e, com o WhatsApp ligado, dispara na hora.
 * Não existe varredura da fila: mensagens antigas nunca saem sozinhas quando o disparo é ligado.
 * Uma falha aqui não interrompe o fluxo da OS. Devolve false só quando o disparo falhou.
 */
export async function enqueueMessage(supabase: SupabaseClient, shop: { id: string; name: string }, orderId: string, kind: MessageKind) {
  const { data } = await supabase
    .from("service_orders")
    .select("public_token, vehicles(customers(id, name, whatsapp))")
    .eq("id", orderId)
    .maybeSingle();
  const order = data as unknown as OrderCustomer | null;
  const customer = order?.vehicles?.customers;
  if (!order || !customer) return false;

  const { data: message } = await supabase
    .from("outbound_messages")
    .insert({
      shop_id: shop.id,
      order_id: orderId,
      customer_id: customer.id,
      kind,
      to_whatsapp: customer.whatsapp,
      payload: {
        text: renderText(kind, customer.name.split(" ")[0], shop.name),
        url: `${process.env.APP_URL}/acompanhar/${order.public_token}`,
      },
    })
    .select("id")
    .single();
  if (!message) return false;
  return isWhatsAppEnabled() ? dispatchMessage(supabase, shop, message.id) : true;
}

/** Dispara uma mensagem pendente ou que falhou. Também usada pelo botão de reenvio. */
export async function dispatchMessage(supabase: SupabaseClient, shop: { id: string; name: string }, messageId: string) {
  if (!isWhatsAppEnabled()) return false;

  const { data } = await supabase
    .from("outbound_messages")
    .select("id, kind, to_whatsapp, sending_at, service_orders(public_token, vehicles(customers(name)))")
    .eq("shop_id", shop.id)
    .eq("id", messageId)
    .in("status", ["pendente", "falhou"])
    .maybeSingle();
  const message = data as unknown as {
    id: string;
    kind: MessageKind;
    to_whatsapp: string;
    sending_at: string | null;
    service_orders: { public_token: string; vehicles: { customers: { name: string } | null } | null } | null;
  } | null;
  const order = message?.service_orders;
  if (!message || !order) return false;
  if (message.sending_at && Date.now() - new Date(message.sending_at).getTime() < 60_000) return false;

  // Reserva a linha, para dois cliques seguidos não enviarem (e cobrarem) duas vezes.
  // Sem .or() aqui: em update com select, o PostgREST reaplica o .or() sobre a linha já alterada.
  const claim = supabase
    .from("outbound_messages")
    .update({ sending_at: new Date().toISOString(), provider_message_id: null, error: null })
    .eq("id", message.id)
    .in("status", ["pendente", "falhou"]);
  const { data: claimed, error: claimError } = await (
    message.sending_at ? claim.eq("sending_at", message.sending_at) : claim.is("sending_at", null)
  ).select("id");
  if (claimError) console.error("[whatsapp] falha ao reservar a mensagem", claimError.message);
  if (!claimed?.length) return false;

  const result = await sendTemplate({
    messageId: message.id,
    kind: message.kind,
    to: message.to_whatsapp,
    firstName: (order.vehicles?.customers?.name ?? "").split(" ")[0],
    shopName: shop.name,
    token: order.public_token,
  });

  // O webhook pode ter chegado antes e já preenchido o provider_message_id: nesse caso vale o que ele gravou.
  const { error } = await supabase
    .from("outbound_messages")
    .update(
      result.ok
        ? { status: "enviado", provider_message_id: result.providerId, sent_at: new Date().toISOString(), sending_at: null }
        : { status: "falhou", error: result.error.slice(0, 500), sending_at: null },
    )
    .eq("id", message.id)
    .is("provider_message_id", null);
  if (error) console.error("[whatsapp] falha ao gravar o resultado do envio", error.message);
  if (!result.ok) console.error("[whatsapp] envio recusado", result.error);
  return result.ok;
}
