"use client";

import { useState } from "react";
import { computeBalances, type LedgerExpense } from "@/domain/balance";
import { formatMoney } from "@/domain/money";
import { minimizeTransfers } from "@/domain/settle";
import { allocate } from "@/domain/split";
import { SignArrow } from "./arrow";

const PEOPLE = ["Sari", "Bimo", "Rani", "Dewa"];
const START = [
  { title: "Vila dua malam", amount: 1_600_000, payer: "Sari" },
  { title: "Sewa mobil", amount: 700_000, payer: "Bimo" },
  { title: "Makan malam ikan bakar", amount: 420_000, payer: "Sari" },
  { title: "Kapal ke Gili", amount: 340_000, payer: "Rani" },
];

/** Contoh hidup di halaman depan; memakai mesin hitung yang sama dengan aplikasi. */
export function LiveLedger() {
  const [expenses, setExpenses] = useState(START);
  const ledger: LedgerExpense[] = expenses.map((e) => {
    const shares = allocate(e.amount, PEOPLE.map(() => 1));
    return { payers: [{ participantId: e.payer, amountBase: e.amount }], splits: PEOPLE.map((participantId, i) => ({ participantId, amountBase: shares[i]! })) };
  });
  const transfers = minimizeTransfers(computeBalances(PEOPLE, ledger, []));

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      <div className="sign px-6 py-4 sm:px-8">
        <h2 className="sr-only">Hasil hitungan</h2>
        <ul aria-live="polite" className="min-h-48">
          {transfers.map((t) => (
            <li key={`${t.from}${t.to}${t.amount}`} className="flex items-center gap-3 border-b-2 border-surface/25 py-3.5 text-lg font-extrabold last:border-0 sm:text-2xl">
              <span>{t.from}</span>
              <SignArrow />
              <span className="sr-only">membayar ke</span>
              <span>{t.to}</span>
              <span className="w-28 text-right sm:w-36">{formatMoney(t.amount, "IDR")}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-2xl bg-surface px-5 py-4">
        <p className="mb-1 font-semibold">Coba ganti siapa yang membayar:</p>
        <ul className="divide-y divide-line">
          {expenses.map((e, index) => (
            <li key={e.title} className="flex items-center gap-3 py-2">
              <label htmlFor={`bayar-${index}`} className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{e.title}</span>
                <span className="block text-muted">{formatMoney(e.amount, "IDR")}</span>
              </label>
              <select id={`bayar-${index}`} className="control w-28 shrink-0" value={e.payer} onChange={(event) => setExpenses(expenses.map((x, i) => (i === index ? { ...x, payer: event.target.value } : x)))}>
                {PEOPLE.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
