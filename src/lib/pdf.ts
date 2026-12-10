import "server-only";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";

export type OrderPdfData = {
  shop: { name: string; whatsapp: string | null; address: string | null; terms: string };
  order: {
    number: number;
    created_at: string;
    delivered_at: string | null;
    km_in: number | null;
    reported_issue: string | null;
    signed_at: string | null;
  };
  vehicle: { type: string; brand: string | null; model: string; serial_number: string | null; plate: string | null; battery_ah: number | null; battery_serial: string | null };
  customer: { name: string; whatsapp: string; cpf: string | null };
  checklist: { area: string; item: string; condition: string; note: string | null }[];
  quote: { kind: string; description: string; quantity: number; unit_price: number }[];
  quoteDecision: { decision: string; decided_at: string } | null;
  events: { status: string; created_at: string }[];
  nextReview: { date: string | null; km: number | null } | null;
  signaturePng: Uint8Array | null;
};

const INK = rgb(0.043, 0.059, 0.078);
const MUTED = rgb(0.443, 0.443, 0.478);
const PRIMARY = rgb(0, 0.722, 0.663);
const LINE = rgb(0.894, 0.894, 0.906);

const STATUS: Record<string, string> = {
  recebido: "Recebido",
  em_diagnostico: "Em diagnóstico",
  aguardando_peca: "Aguardando peça",
  pronto: "Pronto",
  entregue: "Entregue",
};

/** Remove caracteres que a fonte padrão (WinAnsi) não desenha. */
const safe = (s: string | null | undefined) => (s ?? "").replace(/[^\x20-\x7E\xA0-\xFF–—‘’“”•€]/g, "");
const dt = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(new Date(iso)) : "—";
const d = (iso: string) => new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(new Date(iso));
const money = (n: number) => safe(new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n));

export async function buildOrderPdf(data: OrderPdfData): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`OS ${data.order.number} - ${data.shop.name}`);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const W = 595.28;
  const H = 841.89;
  const M = 48;
  let page: PDFPage = pdf.addPage([W, H]);
  let y = H - M;

  const ensure = (h: number) => {
    if (y - h < M) {
      page = pdf.addPage([W, H]);
      y = H - M;
    }
  };

  const wrap = (text: string, font: PDFFont, size: number, width: number) => {
    const lines: string[] = [];
    for (const para of safe(text).split("\n")) {
      let line = "";
      for (const word of para.split(" ")) {
        const test = line ? `${line} ${word}` : word;
        if (font.widthOfTextAtSize(test, size) > width && line) {
          lines.push(line);
          line = word;
        } else line = test;
      }
      lines.push(line);
    }
    return lines;
  };

  const text = (t: string, opts: { x?: number; size?: number; font?: PDFFont; color?: ReturnType<typeof rgb>; width?: number; gap?: number } = {}) => {
    const size = opts.size ?? 10;
    const font = opts.font ?? regular;
    const lines = wrap(t, font, size, opts.width ?? W - 2 * M - ((opts.x ?? M) - M));
    for (const l of lines) {
      ensure(size + 4);
      page.drawText(l, { x: opts.x ?? M, y: y - size, size, font, color: opts.color ?? INK });
      y -= size + (opts.gap ?? 4);
    }
  };

  const section = (title: string) => {
    ensure(40);
    y -= 14;
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.5, color: LINE });
    y -= 8;
    text(title.toUpperCase(), { size: 9, font: bold, color: PRIMARY, gap: 8 });
  };

  const pairs = (rows: [string, string][]) => {
    const colW = (W - 2 * M) / 2;
    for (let i = 0; i < rows.length; i += 2) {
      ensure(28);
      rows.slice(i, i + 2).forEach(([k, v], j) => {
        page.drawText(safe(k), { x: M + j * colW, y: y - 8, size: 8, font: regular, color: MUTED });
        page.drawText(safe(v || "—").slice(0, 60), { x: M + j * colW, y: y - 21, size: 10, font: regular, color: INK });
      });
      y -= 28;
    }
  };

  // Cabeçalho
  page.drawRectangle({ x: 0, y: H - 6, width: W, height: 6, color: PRIMARY });
  text(data.shop.name, { size: 18, font: bold, gap: 4 });
  text([data.shop.address, data.shop.whatsapp].filter(Boolean).join(" · "), { size: 9, color: MUTED });
  const label = `ORDEM DE SERVIÇO Nº ${data.order.number}`;
  page.drawText(safe(label), { x: W - M - bold.widthOfTextAtSize(safe(label), 11), y: H - M - 14, size: 11, font: bold, color: INK });
  const sub = `Entrada ${dt(data.order.created_at)} · Entrega ${dt(data.order.delivered_at)}`;
  page.drawText(safe(sub), { x: W - M - regular.widthOfTextAtSize(safe(sub), 8), y: H - M - 28, size: 8, font: regular, color: MUTED });

  section("Cliente e veículo");
  pairs([
    ["Cliente", data.customer.name],
    ["WhatsApp", data.customer.whatsapp],
    ["Veículo", [data.vehicle.brand, data.vehicle.model].filter(Boolean).join(" ")],
    ["Nº de série / placa", [data.vehicle.serial_number, data.vehicle.plate].filter(Boolean).join(" / ")],
    ["Bateria", data.vehicle.battery_ah ? `${Number(data.vehicle.battery_ah).toLocaleString("pt-BR")} Ah` : ""],
    ["Série da bateria", data.vehicle.battery_serial ?? ""],
    ["Quilometragem na entrada", data.order.km_in != null ? `${data.order.km_in} km` : ""],
    ["CPF", data.customer.cpf ?? ""],
  ]);

  section("Defeito relatado");
  text(data.order.reported_issue || "—");

  section("Checklist de entrada");
  const damaged = data.checklist.filter((c) => c.condition === "avaria");
  text(`${data.checklist.length - damaged.length} de ${data.checklist.length} itens sem avaria.`, { color: MUTED });
  for (const c of damaged) text(`• ${c.item}: ${c.note || "avaria"}`);

  if (data.quote.length) {
    section("Orçamento");
    let total = 0;
    for (const q of data.quote) {
      const sub = Number(q.quantity) * Number(q.unit_price);
      total += sub;
      ensure(16);
      const kind = q.kind === "peca" ? "Peça" : "Mão de obra";
      page.drawText(safe(kind), { x: M, y: y - 10, size: 8, font: regular, color: MUTED });
      page.drawText(safe(`${Number(q.quantity)}x ${q.description}`).slice(0, 70), { x: M + 70, y: y - 10, size: 10, font: regular, color: INK });
      const m = money(sub);
      page.drawText(m, { x: W - M - regular.widthOfTextAtSize(m, 10), y: y - 10, size: 10, font: regular, color: INK });
      y -= 16;
    }
    ensure(20);
    const t = money(total);
    page.drawText("Total", { x: M, y: y - 12, size: 11, font: bold, color: INK });
    page.drawText(t, { x: W - M - bold.widthOfTextAtSize(t, 11), y: y - 12, size: 11, font: bold, color: INK });
    y -= 20;
    if (data.quoteDecision) {
      text(`Orçamento ${data.quoteDecision.decision} pelo cliente em ${dt(data.quoteDecision.decided_at)}.`, { size: 9, color: MUTED });
    }
  }

  section("Histórico");
  for (const e of data.events) text(`${STATUS[e.status] ?? e.status}: ${dt(e.created_at)}`, { size: 9 });

  if (data.nextReview && (data.nextReview.date || data.nextReview.km)) {
    section("Próxima revisão");
    text(
      [data.nextReview.date ? `Data: ${d(data.nextReview.date)}` : null, data.nextReview.km ? `ou aos ${data.nextReview.km} km` : null]
        .filter(Boolean)
        .join("  "),
      { font: bold },
    );
  }

  section("Termo e assinatura do cliente");
  text(data.shop.terms, { size: 8, color: MUTED });
  if (data.signaturePng) {
    const img = await pdf.embedPng(data.signaturePng);
    const w = 200;
    const h = (img.height / img.width) * w;
    ensure(h + 30);
    page.drawImage(img, { x: M, y: y - h, width: w, height: h });
    y -= h + 2;
    page.drawLine({ start: { x: M, y }, end: { x: M + w, y }, thickness: 0.5, color: MUTED });
    y -= 4;
    text(`${data.customer.name} · assinado em ${dt(data.order.signed_at)}`, { size: 8, color: MUTED });
  } else {
    text("Sem assinatura registrada.", { size: 9, color: MUTED });
  }

  const pages = pdf.getPages();
  pages.forEach((p, i) => {
    const f = `${safe(data.shop.name)} · OS ${data.order.number} · página ${i + 1} de ${pages.length}`;
    p.drawText(f, { x: M, y: 24, size: 7, font: regular, color: MUTED });
  });

  return pdf.save();
}
