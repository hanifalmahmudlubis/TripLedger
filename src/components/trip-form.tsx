import type { ActionResult } from "./action-form";
import { ActionForm, SubmitButton } from "./action-form";
import { SelectField, TextField } from "./fields";
import { CURRENCIES } from "@/domain/money";

export const CURRENCY_OPTIONS = Object.fromEntries(Object.entries(CURRENCIES).map(([code, c]) => [code, `${code}, ${c.label}`]));

type Trip = { name: string; startDate: string; endDate: string; baseCurrency: string };

export function TripForm({ action, trip, submit }: { action: (data: FormData) => Promise<ActionResult>; trip?: Trip; submit: string }) {
  return (
    <ActionForm action={action} className="grid gap-4 sm:grid-cols-2">
      <TextField className="sm:col-span-2" label="Nama trip" name="name" maxLength={80} defaultValue={trip?.name} placeholder="Liburan Lombok" />
      <TextField label="Tanggal mulai" name="startDate" type="date" defaultValue={trip?.startDate} />
      <TextField label="Tanggal selesai" name="endDate" type="date" defaultValue={trip?.endDate} />
      <SelectField
        className="sm:col-span-2"
        label="Mata uang dasar"
        name="baseCurrency"
        options={CURRENCY_OPTIONS}
        defaultValue={trip?.baseCurrency ?? "IDR"}
        hint="Semua saldo dihitung dalam mata uang ini. Tidak dapat diganti setelah ada catatan uang."
      />
      <SubmitButton className="btn btn-signal sm:col-span-2 sm:justify-self-start">{submit}</SubmitButton>
    </ActionForm>
  );
}
