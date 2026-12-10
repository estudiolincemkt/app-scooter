"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { AREA_LABEL, CHECKLIST_AREAS, DEFAULT_CHECKLIST } from "@/lib/checklist";
import { cn } from "@/lib/cn";
import { createOrder } from "../actions";

export function OrderForm({ vehicleId, lastKm }: { vehicleId: string; lastKm: number | null }) {
  const [state, action, pending] = useActionState(createOrder, null);
  const [damaged, setDamaged] = useState<Record<number, boolean>>({});

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="vehicle_id" value={vehicleId} />
      <Card className="grid gap-4 md:grid-cols-3">
        <Field label="Quilometragem atual" hint={lastKm != null ? `Última registrada: ${lastKm} km` : undefined}>
          <Input name="km_in" inputMode="numeric" />
        </Field>
        <div className="md:col-span-2">
          <Field label="Defeito relatado pelo cliente *">
            <Textarea name="reported_issue" required placeholder="Ex.: não liga depois que molhou; barulho no freio traseiro" className="min-h-20" />
          </Field>
        </div>
      </Card>

      <div className="grid gap-3 lg:grid-cols-3">
        {CHECKLIST_AREAS.filter((a) => DEFAULT_CHECKLIST.some((c) => c.area === a)).map((area) => (
          <Card key={area} className="flex flex-col gap-1">
            <h2 className="mb-2 text-xl">{AREA_LABEL[area]}</h2>
            {DEFAULT_CHECKLIST.map((c, i) =>
              c.area !== area ? null : (
                <div key={i} className="border-t border-line py-3 first-of-type:border-0">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm">{c.item}</span>
                    <div className="flex shrink-0 rounded-full bg-bg p-1 text-xs">
                      {(["ok", "avaria"] as const).map((v) => (
                        <label key={v} className="cursor-pointer">
                          <input
                            type="radio"
                            name={`cond_${i}`}
                            value={v}
                            defaultChecked={v === "ok"}
                            onChange={() => setDamaged((d) => ({ ...d, [i]: v === "avaria" }))}
                            className="peer sr-only"
                          />
                          <span
                            className={cn(
                              "block rounded-full px-3 py-1.5",
                              v === "ok" ? "peer-checked:bg-surface peer-checked:text-primary-strong" : "peer-checked:bg-danger peer-checked:text-white",
                            )}
                          >
                            {v === "ok" ? "OK" : "Avaria"}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                  {damaged[i] && <Input name={`note_${i}`} placeholder="Descreva a avaria" className="mt-2 py-2 text-sm" />}
                </div>
              ),
            )}
          </Card>
        ))}
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <p className="text-sm text-muted">As fotos você tira no próximo passo, já dentro da OS.</p>
        <FormMessage error={state?.error} />
        <Button type="submit" disabled={pending} className="md:ml-auto">{pending ? "Abrindo…" : "Abrir OS e tirar fotos"}</Button>
      </div>
    </form>
  );
}
