import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

type Status = {
  id: string;
  status: string;
  timestamp: string;
  biz_opaque_callback_data?: string;
  errors?: { code: number; title?: string; message?: string; error_data?: { details?: string } }[];
};
type Payload = { entry?: { changes?: { field?: string; value?: { statuses?: Status[] } }[] }[] };

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function sameText(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Verificação feita pela Meta ao cadastrar o webhook. */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const expected = process.env.WHATSAPP_VERIFY_TOKEN;
  if (!expected || q.get("hub.mode") !== "subscribe" || !sameText(q.get("hub.verify_token") ?? "", expected)) {
    return new Response("Forbidden", { status: 403 });
  }
  return new Response(q.get("hub.challenge") ?? "", { headers: { "Content-Type": "text/plain" } });
}

/** Status de cada mensagem: enviado, entregue, lido ou falhou. */
export async function POST(request: NextRequest) {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret || !process.env.SUPABASE_SECRET_KEY) return new Response("Not configured", { status: 503 });

  const raw = await request.text();
  const signature = `sha256=${createHmac("sha256", secret).update(raw).digest("hex")}`;
  if (!sameText(request.headers.get("x-hub-signature-256") ?? "", signature)) return new Response("Forbidden", { status: 403 });

  let payload: Payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    return new Response("Bad request", { status: 400 });
  }

  const statuses = (payload.entry ?? [])
    .flatMap((e) => e.changes ?? [])
    .filter((c) => c.field === "messages")
    .flatMap((c) => c.value?.statuses ?? []);

  const supabase = createAdminClient();
  for (const s of statuses) {
    const rowId = s.biz_opaque_callback_data;
    if (!rowId || !UUID.test(rowId)) continue; // mensagem que não saiu deste app

    const at = new Date(Number(s.timestamp) * 1000).toISOString();
    const base = { provider_message_id: s.id, sending_at: null };
    // Os avisos podem chegar fora de ordem ou repetidos: cada um só preenche o próprio campo.
    const patch =
      s.status === "sent" ? { ...base, status: "enviado", sent_at: at }
      : s.status === "delivered" ? { ...base, status: "enviado", delivered_at: at }
      : s.status === "read" ? { ...base, status: "enviado", read_at: at }
      : s.status === "failed" ? { ...base, status: "falhou", error: describeError(s).slice(0, 500) }
      : null;
    if (!patch) continue;

    const { error } = await supabase
      .from("outbound_messages")
      .update(patch)
      .eq("id", rowId)
      .or(`provider_message_id.is.null,provider_message_id.eq."${s.id.replace(/["\\]/g, "")}"`);
    if (error) {
      console.error("[whatsapp] falha ao gravar status", error.message);
      return new Response("Error", { status: 500 }); // a Meta tenta de novo
    }
  }
  return new Response("OK");
}

function describeError(s: Status) {
  const e = s.errors?.[0];
  return e ? `${e.code}: ${e.error_data?.details ?? e.message ?? e.title ?? "erro"}` : "Falha na entrega";
}
