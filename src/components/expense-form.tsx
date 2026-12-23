"use client";

import Link from "next/link";
import { useId, useState, useTransition, type FormEvent } from "react";
import { saveExpenseAction } from "@/app/trip/actions";
import { CATEGORY_LABEL, SPLIT_METHODS, SPLIT_METHOD_LABEL, type Category, type SplitMethod } from "@/domain/constants";
import { formatAmount, formatMoney, parseMoney, parsePercent, parseRate } from "@/domain/money";
import { SplitError, splitExpense, type SplitResult } from "@/domain/split";
import { FormError } from "./action-form";
import { SelectField, TextField } from "./fields";

type Person = { id: string; name: string };
export type ExpenseDraft = {
  id?: string;
  title: string;
  category: Category;
  spentOn: string;
  amount: number | null;
  currency: string;
  rate: string;
  method: SplitMethod;
  payers: { participantId: string; amount: number }[];
  splits: { participantId: string; weight: number }[];
  reservationId: string | null;
};
type Props = { tripId: string; baseCurrency: string; people: Person[]; draft: ExpenseDraft; currencies: Record<string, string> };

const METHOD_HINT: Record<SplitMethod, string> = {
  equal: "Semua yang dicentang menanggung sama besar.",
  exact: "Isi nominal tiap orang. Yang kosong tidak ikut menanggung.",
  percent: "Isi persen tiap orang sampai berjumlah 100.",
  shares: "Isi porsi tiap orang, misalnya 2 untuk pasangan yang dihitung bersama.",
};

function weightText(method: SplitMethod, weight: number, currency: string) {
  if (method === "exact") return formatAmount(weight, currency);
  if (method === "percent") return String(weight / 100).replace(".", ",");
  return String(weight);
}

export function ExpenseForm({ tripId, baseCurrency, people, draft, currencies }: Props) {
  const uid = useId();
  const [title, setTitle] = useState(draft.title);
  const [category, setCategory] = useState<string>(draft.category);
  const [spentOn, setSpentOn] = useState(draft.spentOn);
  const [amount, setAmount] = useState(draft.amount ? formatAmount(draft.amount, draft.currency) : "");
  const [currency, setCurrency] = useState(draft.currency);
  const [rate, setRate] = useState(draft.currency === baseCurrency ? "" : draft.rate.replace(".", ","));
  const [several, setSeveral] = useState(draft.payers.length > 1);
  const [payer, setPayer] = useState(draft.payers[0]!.participantId);
  const [paid, setPaid] = useState<Record<string, string>>(() =>
    draft.payers.length > 1 ? Object.fromEntries(draft.payers.map((p) => [p.participantId, formatAmount(p.amount, draft.currency)])) : {},
  );
  const [method, setMethod] = useState(draft.method);
  const [included, setIncluded] = useState(() => new Set(draft.splits.map((s) => s.participantId)));
  const [weights, setWeights] = useState<Record<string, string>>(() =>
    draft.method === "equal" ? {} : Object.fromEntries(draft.splits.map((s) => [s.participantId, weightText(draft.method, s.weight, draft.currency)])),
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const foreign = currency !== baseCurrency;

  function read(name: string, text: string | undefined, parser: (t: string) => number | null, what: string): number {
    if (!text?.trim()) return 0;
    const value = parser(text);
    if (value === null) throw new SplitError(`${what} untuk ${name} tidak terbaca.`);
    return value;
  }

  /** Mesin yang sama dengan server, jadi pratinjau tidak mungkin berbeda dari hasil simpan. */
  function calculate() {
    const total = parseMoney(amount, currency);
    if (total === null) throw new SplitError(amount.trim() ? "Nominal tidak terbaca. Tulis angka saja, misalnya 150.000." : "Isi nominal pengeluaran.");
    const usedRate = foreign ? parseRate(rate) : "1";
    if (usedRate === null) throw new SplitError(`Isi kurs: 1 ${currency} sama dengan berapa ${baseCurrency}.`);
    const asMoney = (t: string) => parseMoney(t, currency);
    const asShare = (t: string) => (/^\d{1,4}$/.test(t.trim()) ? Number(t) : null);
    const parser = method === "exact" ? asMoney : method === "percent" ? parsePercent : asShare;
    const input = {
      amount: total,
      currency,
      rate: usedRate,
      method,
      payers: several ? people.map((p) => ({ participantId: p.id, amount: read(p.name, paid[p.id], asMoney, "Nominal bayar") })) : [{ participantId: payer, amount: total }],
      splits:
        method === "equal"
          ? people.filter((p) => included.has(p.id)).map((p) => ({ participantId: p.id, weight: 1 }))
          : people.map((p) => ({ participantId: p.id, weight: read(p.name, weights[p.id], parser, "Bagian") })),
    };
    return { input, result: splitExpense({ ...input, baseCurrency }) };
  }

  let result: SplitResult | null = null;
  let problem: string | null = null;
  try {
    result = calculate().result;
  } catch (e) {
    if (!(e instanceof SplitError)) throw e;
    problem = e.message;
  }
  const shareOf = (id: string) => result?.splits.find((s) => s.participantId === id)?.amountBase ?? 0;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    setError(null);
    let input;
    try {
      input = calculate().input;
    } catch (e) {
      setError((e as Error).message);
      return;
    }
    start(async () => {
      const failed = await saveExpenseAction(tripId, { ...input, id: draft.id, title, category: category as Category, spentOn, reservationId: draft.reservationId });
      if (failed?.error) setError(failed.error);
    });
  }

  function chooseMethod(next: SplitMethod) {
    setMethod(next);
    setWeights(next === "shares" ? Object.fromEntries(people.map((p) => [p.id, "1"])) : {});
  }

  const toggle = (id: string) =>
    setIncluded((old) => {
      const next = new Set(old);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-6">
      <FormError message={error} />
      <div className="grid gap-4 rounded-2xl bg-surface p-5 sm:grid-cols-2 sm:p-6">
        <TextField className="sm:col-span-2" label="Untuk apa?" name="title" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Makan malam di Senggigi" />
        <TextField label="Nominal" name="amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="150.000" />
        <SelectField label="Mata uang" name="currency" options={currencies} value={currency} onChange={(e) => setCurrency(e.target.value)} />
        {foreign && (
          <TextField
            className="sm:col-span-2"
            label={`Kurs: 1 ${currency} berapa ${baseCurrency}?`}
            name="rate"
            inputMode="decimal"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
            hint={result ? `${formatMoney(parseMoney(amount, currency) ?? 0, currency)} dicatat sebagai ${formatMoney(result.amountBase, baseCurrency)}.` : "Pakai kurs saat kamu membayar atau menukar uang."}
          />
        )}
        <SelectField label="Kategori" name="category" options={CATEGORY_LABEL} value={category} onChange={(e) => setCategory(e.target.value)} />
        <TextField label="Tanggal" name="spentOn" type="date" value={spentOn} onChange={(e) => setSpentOn(e.target.value)} />
      </div>

      <fieldset className="rounded-2xl bg-surface p-5 sm:p-6">
        <legend className="sr-only">Siapa yang membayar</legend>
        <h2 aria-hidden className="mb-3 text-xl">
          Siapa yang membayar?
        </h2>
        {several ? (
          <ul className="grid gap-2">
            {people.map((p) => (
              <li key={p.id} className="flex items-center gap-3">
                <label htmlFor={`${uid}-paid-${p.id}`} className="min-w-0 flex-1 truncate font-semibold">
                  {p.name}
                </label>
                <input id={`${uid}-paid-${p.id}`} className="control max-w-40 text-right" inputMode="decimal" placeholder="0" autoComplete="off" value={paid[p.id] ?? ""} onChange={(e) => setPaid({ ...paid, [p.id]: e.target.value })} />
              </li>
            ))}
          </ul>
        ) : (
          <SelectField label="Dibayar oleh" name="payer" options={Object.fromEntries(people.map((p) => [p.id, p.name]))} value={payer} onChange={(e) => setPayer(e.target.value)} />
        )}
        {people.length > 1 && (
          <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3">
            <input type="checkbox" className="size-5 accent-sign" checked={several} onChange={(e) => setSeveral(e.target.checked)} />
            Dibayar beberapa orang
          </label>
        )}
      </fieldset>

      {people.length > 1 && (
        <fieldset className="rounded-2xl bg-surface p-5 sm:p-6">
          <legend className="sr-only">Cara membagi</legend>
          <h2 aria-hidden className="mb-3 text-xl">
            Dibagi bagaimana?
          </h2>
          <div className="grid grid-cols-4 overflow-hidden rounded-lg border-[1.5px] border-field">
            {SPLIT_METHODS.map((m) => (
              <label key={m} className="flex min-h-11 cursor-pointer items-center justify-center border-r border-line px-1 text-center font-semibold last:border-0 has-checked:bg-sign has-checked:text-surface has-focus-visible:outline-3 has-focus-visible:-outline-offset-3 has-focus-visible:outline-signal">
                <input type="radio" name="method" className="sr-only" checked={method === m} onChange={() => chooseMethod(m)} />
                {SPLIT_METHOD_LABEL[m]}
              </label>
            ))}
          </div>
          <p className="mb-3 mt-2 text-muted">{METHOD_HINT[method]}</p>
          <ul className="divide-y divide-line">
            {people.map((p) => (
              <li key={p.id} className="flex min-h-14 items-center gap-3 py-1.5">
                {method === "equal" ? (
                  <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3 font-semibold">
                    <input type="checkbox" className="size-5 shrink-0 accent-sign" checked={included.has(p.id)} onChange={() => toggle(p.id)} />
                    <span className="truncate">{p.name}</span>
                  </label>
                ) : (
                  <>
                    <label htmlFor={`${uid}-w-${p.id}`} className="min-w-0 flex-1 truncate font-semibold">
                      {p.name}
                    </label>
                    <input
                      id={`${uid}-w-${p.id}`}
                      className={`control text-right ${method === "exact" ? "max-w-32" : "max-w-20"}`}
                      inputMode={method === "shares" ? "numeric" : "decimal"}
                      placeholder="0"
                      autoComplete="off"
                      value={weights[p.id] ?? ""}
                      onChange={(e) => setWeights({ ...weights, [p.id]: e.target.value })}
                    />
                    {method === "percent" && <span className="-ml-1">%</span>}
                  </>
                )}
                <span className={`w-28 shrink-0 text-right ${shareOf(p.id) ? "font-bold" : "text-muted"}`}>{result ? formatMoney(shareOf(p.id), baseCurrency) : ""}</span>
              </li>
            ))}
          </ul>
          <p aria-live="polite" className={`mt-3 min-h-6 ${problem && amount ? "font-semibold text-debt" : "text-muted"}`}>
            {result ? `Total ${formatMoney(result.amountBase, baseCurrency)} terbagi habis.` : amount ? problem : "Isi nominal untuk melihat bagian tiap orang."}
          </p>
        </fieldset>
      )}

      <div className="flex flex-wrap gap-3">
        <button type="submit" className="btn btn-signal" disabled={pending} aria-busy={pending}>
          {pending ? "Menyimpan…" : "Simpan pengeluaran"}
        </button>
        <Link href={`/trip/${tripId}/pengeluaran`} className="btn btn-plain">
          Batal
        </Link>
      </div>
    </form>
  );
}
