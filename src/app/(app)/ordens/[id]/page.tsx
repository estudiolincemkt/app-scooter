import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { getCurrentShop } from "@/lib/shop";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { AREA_LABEL, CHECKLIST_AREAS, type ChecklistArea } from "@/lib/checklist";
import { STATUS_LABEL, type OrderStatus } from "@/lib/status";
import { daysSince, formatDateTime } from "@/lib/format";
import { vehicleName } from "@/lib/vehicles";
import { CopyLink } from "./copy-link";
import { PhotoUploader } from "./photo-uploader";
import { StatusControl } from "./status-control";
import { SignaturePad } from "./signature-pad";
import { QuoteCard, type QuoteDecision, type QuoteItem } from "./quote-card";
import { DeliveryCard } from "./delivery-card";
import { MessageList, type OrderMessage } from "./message-list";
import { isWhatsAppEnabled } from "@/lib/whatsapp/client";
import { isoDateInDays } from "@/lib/format";

export const metadata: Metadata = { title: "Ordem de serviço" };

type Order = {
  id: string;
  number: number;
  status: OrderStatus;
  km_in: number | null;
  reported_issue: string | null;
  public_token: string;
  created_at: string;
  ready_at: string | null;
  delivered_at: string | null;
  signature_path: string | null;
  signed_at: string | null;
  vehicles: { id: string; brand: string | null; model: string; serial_number: string | null; plate: string | null; customers: { name: string; whatsapp: string } | null } | null;
};

export default async function OrdemPage({ params, searchParams }: PageProps<"/ordens/[id]">) {
  const { id } = await params;
  const { nova } = await searchParams;
  const { supabase, shop } = await getCurrentShop();

  const { data } = await supabase
    .from("service_orders")
    .select("id, number, status, km_in, reported_issue, public_token, created_at, ready_at, delivered_at, signature_path, signed_at, vehicles(id, brand, model, serial_number, plate, customers(name, whatsapp))")
    .eq("shop_id", shop.id)
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const order = data as unknown as Order;

  const whatsappOn = isWhatsAppEnabled();
  const [{ data: items }, { data: photos }, { data: events }, { data: quote }, { data: decision }, { data: quoteMsg }, { data: reminder }, { data: messages }] = await Promise.all([
    supabase.from("checklist_items").select("id, area, item, condition, note").eq("order_id", id).order("position"),
    supabase.from("order_photos").select("id, storage_path, caption").eq("order_id", id).order("created_at"),
    supabase.from("order_status_events").select("status, created_at").eq("order_id", id).order("created_at"),
    supabase.from("quote_items").select("id, kind, description, quantity, unit_price").eq("order_id", id).order("position"),
    supabase.from("quote_approvals").select("decision, decided_at, total").eq("order_id", id).order("decided_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("outbound_messages").select("created_at").eq("order_id", id).eq("kind", "orcamento").order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("service_reminders").select("due_date, due_km").eq("order_id", id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    whatsappOn
      ? supabase.from("outbound_messages").select("id, kind, status, sent_at, delivered_at, read_at").eq("order_id", id).order("created_at", { ascending: false }).limit(6)
      : { data: [] },
  ]);

  const paths = (photos ?? []).map((p) => p.storage_path);
  if (order.signature_path) paths.push(order.signature_path);
  const { data: signed } = paths.length ? await supabase.storage.from("os-files").createSignedUrls(paths, 3600) : { data: [] };
  const urlByPath = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));

  const publicUrl = `${process.env.APP_URL}/acompanhar/${order.public_token}`;
  const v = order.vehicles;
  const firstName = v?.customers?.name.split(" ")[0] ?? "";
  const shareText = `Olá, ${firstName}! Acompanhe a revisão do seu ${v ? vehicleName(v) : "veículo"} na ${shop.name}:`;
  const damaged = (items ?? []).filter((i) => i.condition === "avaria");

  return (
    <>
      <PageHeader eyebrow={`OS #${order.number} · aberta em ${formatDateTime(order.created_at)}`} title={v ? vehicleName(v) : "Ordem de serviço"} />

      {nova && (
        <p className="-mt-2 mb-4 rounded-xl bg-primary-soft px-4 py-3 text-sm text-primary-strong">
          OS aberta. Agora tire as fotos da pintura, das peças e do painel, e colha a assinatura do cliente.
        </p>
      )}

      <div className="grid gap-3 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl">Status</h2>
            {order.status === "pronto" && order.ready_at && (
              <span className="rounded-full bg-accent-soft px-3 py-1 text-xs">Aguardando retirada há {daysSince(order.ready_at)} dias</span>
            )}
          </div>
          <StatusControl orderId={order.id} status={order.status} />
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
            {(events ?? []).map((e, i) => (
              <li key={i}>{STATUS_LABEL[e.status as OrderStatus]}: {formatDateTime(e.created_at)}</li>
            ))}
          </ul>
        </Card>

        <Card className="flex flex-col gap-3">
          <h2 className="text-xl">Link do cliente</h2>
          <p className="text-sm text-muted">
            {v?.customers?.name} · {v?.customers?.whatsapp}
          </p>
          <Link href={publicUrl} target="_blank" className="truncate text-sm text-primary-strong underline">{publicUrl}</Link>
          <CopyLink url={publicUrl} text={shareText} />
          {whatsappOn ? (
            <MessageList orderId={order.id} messages={(messages ?? []) as OrderMessage[]} />
          ) : (
            <p className="text-xs text-subtle">O envio automático pelo WhatsApp ainda não está ligado. Compartilhe o link.</p>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 text-xl">Entrada</h2>
          <dl className="flex flex-col gap-3 text-sm">
            <div><dt className="text-muted">Defeito relatado</dt><dd>{order.reported_issue}</dd></div>
            <div><dt className="text-muted">Quilometragem</dt><dd>{order.km_in != null ? `${order.km_in} km` : "—"}</dd></div>
            <div><dt className="text-muted">Série / placa</dt><dd>{v?.serial_number ?? v?.plate ?? "—"}</dd></div>
          </dl>
          <h3 className="mt-5 mb-2 font-medium">Checklist</h3>
          {damaged.length === 0 ? (
            <p className="flex items-center gap-2 text-sm text-primary-strong"><CheckCircle2 className="size-4" /> Todos os itens OK</p>
          ) : (
            <ul className="flex flex-col gap-2 text-sm">
              {damaged.map((d) => (
                <li key={d.id} className="flex gap-2">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-danger" />
                  <span>{d.item}{d.note ? `: ${d.note}` : ""}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <QuoteCard
          orderId={order.id}
          items={(quote ?? []) as QuoteItem[]}
          decision={(decision ?? null) as QuoteDecision}
          sentAt={quoteMsg?.created_at ?? null}
          whatsappOn={whatsappOn}
          locked={order.status === "entregue"}
        />

        <Card>
          <h2 className="mb-3 text-xl">Assinatura do cliente</h2>
          {order.signed_at && order.signature_path ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={urlByPath.get(order.signature_path) ?? undefined} alt="Assinatura do cliente" className="w-full rounded-xl border border-line bg-surface" />
              <p className="mt-2 text-xs text-muted">Assinado em {formatDateTime(order.signed_at)}, aceitando o termo da oficina.</p>
            </>
          ) : (
            <SignaturePad orderId={order.id} terms={shop.terms} />
          )}
        </Card>

        <Card className="lg:col-span-2">
          <h2 className="mb-4 text-xl">Fotos do check-in</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            {CHECKLIST_AREAS.map((area) => {
              const list = (photos ?? []).filter((p) => (p.caption ?? "outro") === area);
              return (
                <div key={area}>
                  <p className="mb-2 text-sm font-medium">{AREA_LABEL[area as ChecklistArea]} <span className="text-muted">({list.length})</span></p>
                  <div className="grid grid-cols-3 gap-2">
                    {list.map((p) => {
                      const url = urlByPath.get(p.storage_path);
                      return url ? (
                        <a key={p.id} href={url} target="_blank" rel="noreferrer" className="aspect-square overflow-hidden rounded-lg bg-bg">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={url} alt={AREA_LABEL[area]} className="size-full object-cover" loading="lazy" />
                        </a>
                      ) : null;
                    })}
                  </div>
                  <div className="mt-2">
                    <PhotoUploader orderId={order.id} area={area} label={AREA_LABEL[area]} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
        <div className="lg:col-span-3">
          <DeliveryCard
          orderId={order.id}
          deliveredAt={order.delivered_at}
          defaultDate={isoDateInDays(shop.review_interval_days)}
          defaultKm={shop.review_interval_km && order.km_in != null ? order.km_in + shop.review_interval_km : null}
          reminder={reminder ?? null}
        />
        </div>
      </div>
    </>
  );
}
