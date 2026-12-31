"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { VEHICLE_TYPE_LABEL, VEHICLE_TYPES } from "@/lib/vehicles";
import { createVehicle } from "../actions";

export function VehicleForm({ serial, forNewOrder }: { serial?: string; forNewOrder: boolean }) {
  const [state, action, pending] = useActionState(createVehicle, null);
  return (
    <form action={action} className="grid gap-3 lg:grid-cols-2">
      {forNewOrder && <input type="hidden" name="para" value="os" />}
      <Card className="flex flex-col gap-4">
        <h2 className="text-xl">Veículo</h2>
        <div className="grid grid-cols-4 gap-2">
          {VEHICLE_TYPES.map((t, i) => (
            <label key={t} className="cursor-pointer">
              <input type="radio" name="type" value={t} defaultChecked={i === 0} className="peer sr-only" />
              <span className="flex h-11 items-center justify-center rounded-full border border-line text-sm peer-checked:border-primary peer-checked:bg-primary-soft peer-checked:text-primary-strong">
                {VEHICLE_TYPE_LABEL[t]}
              </span>
            </label>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Marca"><Input name="brand" placeholder="Ex.: Xiaomi" /></Field>
          <Field label="Modelo *"><Input name="model" required placeholder="Ex.: Pro 2" /></Field>
          <Field label="Número de série"><Input name="serial_number" defaultValue={serial} className="uppercase" /></Field>
          <Field label="Placa"><Input name="plate" className="uppercase" /></Field>
          <Field label="Bateria (Ah)"><Input name="battery_ah" inputMode="decimal" placeholder="Ex.: 12,5" /></Field>
          <Field label="Série da bateria"><Input name="battery_serial" className="uppercase" /></Field>
          <Field label="Quilometragem"><Input name="current_km" inputMode="numeric" /></Field>
        </div>
      </Card>
      <Card className="flex flex-col gap-4">
        <h2 className="text-xl">Cliente</h2>
        <Field label="Nome *"><Input name="customer_name" required autoComplete="off" /></Field>
        <Field label="WhatsApp *" hint="Com DDD. É para onde vão os avisos da OS. Confirme que o cliente autoriza.">
          <Input name="customer_whatsapp" required inputMode="tel" placeholder="(48) 99999-9999" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="CPF"><Input name="customer_cpf" inputMode="numeric" /></Field>
          <Field label="E-mail"><Input name="customer_email" type="email" /></Field>
        </div>
      </Card>
      <div className="flex flex-col gap-3 lg:col-span-2 lg:flex-row lg:items-center">
        <FormMessage error={state?.error} />
        <Button type="submit" disabled={pending} className="lg:ml-auto">
          {pending ? "Salvando…" : forNewOrder ? "Salvar e abrir OS" : "Salvar veículo"}
        </Button>
      </div>
    </form>
  );
}
