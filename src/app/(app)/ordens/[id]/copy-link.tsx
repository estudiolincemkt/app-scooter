"use client";

import { useState, useSyncExternalStore } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { buttonClass } from "@/components/ui/button";

export function CopyLink({ url, text }: { url: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const canShare = useSyncExternalStore(
    () => () => {},
    () => "share" in navigator,
    () => false,
  );
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        className={buttonClass("secondary", "h-10 text-sm")}
        onClick={async () => {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
      >
        {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? "Copiado" : "Copiar link"}
      </button>
      {canShare && (
        <button type="button" className={buttonClass("dark", "h-10 text-sm")} onClick={() => navigator.share({ title: "Acompanhe sua revisão", text, url })}>
          <Share2 className="size-4" /> Compartilhar
        </button>
      )}
    </div>
  );
}
