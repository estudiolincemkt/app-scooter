"use client";

import { useActionState, useRef, useState } from "react";
import { Eraser } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { saveSignature } from "../actions";

export function SignaturePad({ orderId, terms }: { orderId: string; terms: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [hasInk, setHasInk] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [state, action, pending] = useActionState(saveSignature, null);

  function point(e: React.PointerEvent<HTMLCanvasElement>) {
    const c = canvas.current!;
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * c.width) / r.width, y: ((e.clientY - r.top) * c.height) / r.height };
  }

  function start(e: React.PointerEvent<HTMLCanvasElement>) {
    const ctx = canvas.current!.getContext("2d")!;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#0b0f14";
    const p = point(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    drawing.current = true;
    canvas.current!.setPointerCapture(e.pointerId);
  }

  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    const ctx = canvas.current!.getContext("2d")!;
    const p = point(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    if (!hasInk) setHasInk(true);
  }

  function clear() {
    const c = canvas.current!;
    c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
    setHasInk(false);
  }

  async function submit() {
    const blob = await new Promise<Blob | null>((res) => canvas.current!.toBlob(res, "image/png"));
    if (!blob) return;
    const fd = new FormData();
    fd.set("order_id", orderId);
    fd.set("signature", new File([blob], "assinatura.png", { type: "image/png" }));
    action(fd);
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="rounded-xl bg-bg p-3 text-sm text-muted">{terms}</p>
      <div className="relative">
        <canvas
          ref={canvas}
          width={900}
          height={300}
          className="h-40 w-full touch-none rounded-xl border border-dashed border-line bg-surface"
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={() => (drawing.current = false)}
          onPointerLeave={() => (drawing.current = false)}
        />
        {!hasInk && <span className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-subtle">Cliente assina aqui com o dedo</span>}
        <button type="button" onClick={clear} className="absolute top-2 right-2 rounded-full bg-bg p-2 text-muted hover:text-ink" title="Limpar">
          <Eraser className="size-4" />
        </button>
      </div>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1 size-4 accent-primary" />
        O cliente leu e concorda com o termo acima.
      </label>
      <FormMessage error={state?.error} />
      <Button type="button" onClick={submit} disabled={!hasInk || !agreed || pending}>{pending ? "Salvando…" : "Registrar assinatura"}</Button>
    </div>
  );
}
