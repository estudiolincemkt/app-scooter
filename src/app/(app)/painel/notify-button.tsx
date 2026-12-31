"use client";

import { useState, useTransition } from "react";
import { BellRing } from "lucide-react";
import { markReminderNotified } from "../ordens/actions";

export function NotifyButton({ reminderId, label }: { reminderId: string; label: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="flex shrink-0 items-center gap-3">
      {error && <span className="text-xs text-danger">{error}</span>}
      <button
        type="button"
        disabled={pending}
        onClick={() => start(async () => setError((await markReminderNotified(reminderId))?.error ?? null))}
        className="flex shrink-0 items-center gap-1 rounded-full border border-line px-3 py-1 text-xs hover:border-ink disabled:opacity-50"
      >
        <BellRing className="size-3.5" /> {pending ? "…" : label}
      </button>
    </span>
  );
}
