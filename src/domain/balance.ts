import { settleGroup } from "./settle";

type Share = { participantId: string; amountBase: number };
export type LedgerExpense = { payers: Share[]; splits: Share[] };
export type Transfer = { from: string; to: string; amount: number };
export type LedgerSettlement = Transfer;
export type Balance = { id: string; paid: number; share: number; sent: number; received: number; net: number };

/** Saldo positif berarti akan menerima; negatif berarti harus membayar. */
export function computeBalances(ids: string[], expenses: LedgerExpense[], settlements: LedgerSettlement[]): Balance[] {
  const rows = new Map(ids.map((id) => [id, { id, paid: 0, share: 0, sent: 0, received: 0, net: 0 }]));
  const row = (id: string) => {
    const found = rows.get(id);
    if (!found) throw new Error(`Peserta ${id} tidak ada di trip ini.`);
    return found;
  };
  for (const expense of expenses) {
    for (const p of expense.payers) row(p.participantId).paid += p.amountBase;
    for (const s of expense.splits) row(s.participantId).share += s.amountBase;
  }
  for (const s of settlements) {
    row(s.from).sent += s.amount;
    row(s.to).received += s.amount;
  }
  for (const r of rows.values()) r.net = r.paid - r.share + r.sent - r.received;
  return [...rows.values()];
}

/** Utang antarpasangan sebelum diringkas: tiap pengeluaran diselesaikan sendiri, lalu dua arah saling dikurangkan. */
export function directDebts(expenses: LedgerExpense[], settlements: LedgerSettlement[]): Transfer[] {
  const pairs = new Map<string, { a: string; b: string; owed: number }>();
  const add = ({ from, to, amount }: Transfer) => {
    const [a, b, owed] = from < to ? [from, to, amount] : [to, from, -amount];
    const key = `${a}|${b}`;
    const pair = pairs.get(key) ?? { a, b, owed: 0 };
    pair.owed += owed;
    pairs.set(key, pair);
  };

  for (const expense of expenses) {
    const nets = new Map<string, number>();
    for (const p of expense.payers) nets.set(p.participantId, (nets.get(p.participantId) ?? 0) + p.amountBase);
    for (const s of expense.splits) nets.set(s.participantId, (nets.get(s.participantId) ?? 0) - s.amountBase);
    settleGroup([...nets].map(([id, net]) => ({ id, net }))).forEach(add);
  }
  // Membayar utang sama dengan menambah utang ke arah sebaliknya.
  for (const s of settlements) add({ from: s.to, to: s.from, amount: s.amount });

  return [...pairs.values()]
    .filter((p) => p.owed !== 0)
    .map((p) => (p.owed > 0 ? { from: p.a, to: p.b, amount: p.owed } : { from: p.b, to: p.a, amount: -p.owed }))
    .sort((x, y) => y.amount - x.amount);
}
