import type { SplitMethod } from "./constants";
import { convert, formatMoney, MAX_AMOUNT } from "./money";

/** Kesalahan isian yang pesannya layak dibaca pengguna. */
export class SplitError extends Error {}

export type SplitInput = {
  amount: number;
  currency: string;
  baseCurrency: string;
  rate: string;
  method: SplitMethod;
  payers: { participantId: string; amount: number }[];
  /** Arti bobot: rata = 1, nominal = satuan terkecil, persen = persen x 100, porsi = bilangan bulat. */
  splits: { participantId: string; weight: number }[];
};

export type SplitResult = {
  amountBase: number;
  payers: { participantId: string; amount: number; amountBase: number }[];
  splits: { participantId: string; weight: number; amountBase: number }[];
};

/** Membagi bilangan bulat menurut bobot; hasilnya selalu berjumlah tepat `total`. */
export function allocate(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + BigInt(b), 0n);
  if (sum <= 0n) throw new SplitError("Jumlah bagian harus lebih dari nol.");
  const rows = weights.map((weight, index) => {
    const product = BigInt(total) * BigInt(weight);
    return { index, part: Number(product / sum), rest: product % sum };
  });
  let left = total - rows.reduce((a, r) => a + r.part, 0);
  const byRest = [...rows].sort((a, b) => (a.rest === b.rest ? a.index - b.index : a.rest > b.rest ? -1 : 1));
  for (const row of byRest) {
    if (left === 0) break;
    row.part += 1;
    left -= 1;
  }
  return rows.map((r) => r.part);
}

const total = (values: number[]) => values.reduce((a, b) => a + b, 0);

function assertTotal(label: string, actual: number, expected: number, currency: string) {
  if (actual === expected) return;
  const gap = formatMoney(Math.abs(expected - actual), currency);
  throw new SplitError(`Total ${label} ${actual < expected ? "masih kurang" : "kelebihan"} ${gap} dari nominal.`);
}

function assertUnique(ids: string[]) {
  if (new Set(ids).size !== ids.length) throw new SplitError("Peserta tidak boleh tercatat dua kali.");
}

const isCount = (n: number) => Number.isSafeInteger(n) && n >= 0;

export function splitExpense(input: SplitInput): SplitResult {
  const { amount, currency, method } = input;
  if (!isCount(amount) || amount === 0 || amount > MAX_AMOUNT) throw new SplitError("Isi nominal lebih dari nol.");
  if (![...input.payers.map((p) => p.amount), ...input.splits.map((s) => s.weight)].every(isCount)) {
    throw new SplitError("Nominal dan bagian tidak boleh negatif.");
  }

  const payers = input.payers.filter((p) => p.amount > 0);
  const splits = input.splits.filter((s) => s.weight > 0);
  if (!payers.length) throw new SplitError("Pilih siapa yang membayar.");
  if (!splits.length) throw new SplitError("Pilih minimal satu peserta yang ikut dibagi.");
  assertUnique(payers.map((p) => p.participantId));
  assertUnique(splits.map((s) => s.participantId));
  assertTotal("pembayar", total(payers.map((p) => p.amount)), amount, currency);

  const weights = splits.map((s) => (method === "equal" ? 1 : s.weight));
  if (method === "exact") assertTotal("bagian", total(weights), amount, currency);
  if (method === "percent" && total(weights) !== 10_000) {
    const percent = String(total(weights) / 100).replace(".", ",");
    throw new SplitError(`Total persen ${total(weights) < 10_000 ? "baru" : "menjadi"} ${percent}%, harus 100%.`);
  }

  let amountBase: number;
  try {
    amountBase = convert(amount, currency, input.baseCurrency, input.rate);
  } catch (error) {
    throw new SplitError((error as Error).message);
  }
  if (amountBase < 1 || amountBase > MAX_AMOUNT) throw new SplitError("Hasil konversi terlalu kecil atau terlalu besar. Periksa kursnya.");

  const paid = allocate(amountBase, payers.map((p) => p.amount));
  const shares = allocate(amountBase, weights);
  return {
    amountBase,
    payers: payers.map((p, i) => ({ ...p, amountBase: paid[i]! })),
    splits: splits.map((s, i) => ({ participantId: s.participantId, weight: weights[i]!, amountBase: shares[i]! })),
  };
}
