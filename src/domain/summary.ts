import type { Transfer } from "./balance";
import { formatMoney } from "./money";

/** Teks polos untuk ditempel ke grup chat. */
export function settlementText(tripName: string, currency: string, transfers: Transfer[], names: Map<string, string>): string {
  const lines = transfers.map((t, i) => `${i + 1}. ${names.get(t.from)} bayar ke ${names.get(t.to)}: ${formatMoney(t.amount, currency)}`);
  return [`Pelunasan ${tripName}`, lines.length ? lines.join("\n") : "Semua sudah lunas.", "Dihitung otomatis oleh TripLedger."].join("\n\n");
}
