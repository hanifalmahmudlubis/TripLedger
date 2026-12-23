import { recordSettlementAction } from "@/app/trip/actions";
import type { Transfer } from "@/domain/balance";
import { formatAmount, formatMoney } from "@/domain/money";
import { today } from "@/lib/today";
import type { TripView } from "@/server/overview";
import { ActionForm, Hidden, SubmitButton } from "./action-form";
import { SignArrow } from "./arrow";
import { TextField } from "./fields";
import { Sheet } from "./sheet";

export const nameMap = (view: TripView) => new Map(view.participants.map((p) => [p.id, p.isMe ? "Kamu" : p.name]));

/** Daftar "siapa membayar siapa" sebagai rambu. Transfer yang melibatkan saya ditaruh paling atas. */
export function TransferSigns({ view, transfers, settleable = true }: { view: TripView; transfers: Transfer[]; settleable?: boolean }) {
  const names = nameMap(view);
  const currency = view.trip.baseCurrency;
  const mine = (t: Transfer) => t.from === view.me.id || t.to === view.me.id;
  const sorted = [...transfers].sort((a, b) => Number(mine(b)) - Number(mine(a)));

  return (
    <ul className="sign px-6 py-3 sm:px-8">
      {sorted.map((t) => {
        const from = names.get(t.from)!;
        const to = names.get(t.to)!;
        return (
          <li key={`${t.from}${t.to}${t.amount}`} className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b-2 border-surface/25 py-4 last:border-0">
            <div className="flex min-w-0 flex-[1_1_18rem] items-center gap-3 text-xl font-extrabold sm:text-2xl">
              <span className="max-w-[40%] truncate">{from}</span>
              <SignArrow />
              <span className="sr-only">membayar ke</span>
              <span className="max-w-[40%] truncate">{to}</span>
            </div>
            <div className="flex flex-1 items-center justify-between gap-4 sm:flex-none">
              <span className="text-xl font-extrabold sm:text-2xl">{formatMoney(t.amount, currency)}</span>
              {settleable && (view.isOwner || mine(t)) && (
                <Sheet trigger="Tandai lunas" triggerLabel={`Tandai lunas: ${from} ke ${to}`} triggerClass={mine(t) ? "btn btn-signal" : "btn btn-onsign"} title={`${from} membayar ke ${to}`}>
                  <ActionForm action={recordSettlementAction.bind(null, view.trip.id)} className="grid gap-4">
                    <Hidden values={{ fromId: t.from, toId: t.to }} />
                    <TextField label={`Nominal yang dibayar (${currency})`} name="amount" inputMode="decimal" defaultValue={formatAmount(t.amount, currency)} hint="Ubah bila baru dibayar sebagian." />
                    <TextField label="Tanggal bayar" name="paidOn" type="date" defaultValue={today()} />
                    <p className="text-sm text-muted">TripLedger hanya mencatat. Uangnya tetap dikirim lewat transfer bank, dompet digital, atau tunai.</p>
                    <SubmitButton className="btn btn-signal justify-self-start">Tandai lunas</SubmitButton>
                  </ActionForm>
                </Sheet>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Saldo selalu disertai kata dan tanda, bukan warna saja. */
export function Net({ value, currency, className = "" }: { value: number; currency: string; className?: string }) {
  if (value === 0) return <span className={`text-muted ${className}`}>Lunas</span>;
  return (
    <span className={`${value > 0 ? "text-credit" : "text-debt"} ${className}`}>
      {value > 0 ? "+" : ""}
      {formatMoney(value, currency)}
    </span>
  );
}
