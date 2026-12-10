"use client";

import { useRef, useState, useTransition } from "react";
import { Camera } from "lucide-react";
import type { ChecklistArea } from "@/lib/checklist";
import { uploadPhoto } from "../actions";

/** Reduz a foto no aparelho (máx. 1600 px, JPEG 80%) antes de enviar. */
async function compress(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("compress"))), "image/jpeg", 0.8));
}

export function PhotoUploader({ orderId, area, label }: { orderId: string; area: ChecklistArea; label: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  function onFiles(files: FileList | null) {
    if (!files?.length) return;
    start(async () => {
      let failed = 0;
      for (const file of Array.from(files)) {
        try {
          const fd = new FormData();
          fd.set("order_id", orderId);
          fd.set("area", area);
          fd.set("photo", new File([await compress(file)], "foto.jpg", { type: "image/jpeg" }));
          const res = await uploadPhoto(null, fd);
          if (res?.error) failed++;
        } catch {
          failed++;
        }
      }
      setMsg(failed ? `${failed} foto(s) não enviada(s). Tente de novo.` : null);
      if (input.current) input.current.value = "";
    });
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={pending}
        className="flex h-24 w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-line text-sm text-muted hover:border-primary hover:text-primary-strong disabled:opacity-50"
      >
        <Camera className="size-5" />
        {pending ? "Enviando…" : `Fotografar ${label.toLowerCase()}`}
      </button>
      <input ref={input} type="file" accept="image/*" capture="environment" multiple hidden onChange={(e) => onFiles(e.target.files)} />
      {msg && <p className="mt-1 text-xs text-danger">{msg}</p>}
    </div>
  );
}
