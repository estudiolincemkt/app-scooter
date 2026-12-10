import { STATUS_COLOR, STATUS_LABEL, type OrderStatus } from "@/lib/status";
import { cn } from "@/lib/cn";

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium">
      <span className={cn("size-2 rounded-full", STATUS_COLOR[status])} />
      {STATUS_LABEL[status]}
    </span>
  );
}
