"use client";

import { useTransition } from "react";
import { BellRing } from "lucide-react";
import { markReminderNotified } from "../ordens/actions";

export function NotifyButton({ reminderId }: { reminderId: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(() => markReminderNotified(reminderId))}
      className="flex shrink-0 items-center gap-1 rounded-full border border-line px-3 py-1 text-xs hover:border-ink disabled:opacity-50"
    >
      <BellRing className="size-3.5" /> {pending ? "…" : "Avisado"}
    </button>
  );
}
