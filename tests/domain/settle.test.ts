import { describe, expect, test } from "vitest";
import { computeBalances, directDebts, type LedgerExpense, type Transfer } from "@/domain/balance";
import { minimizeTransfers } from "@/domain/settle";
import { allocate } from "@/domain/split";
import { rng } from "./random";

const nets = (values: number[]) => values.map((net, i) => ({ id: `p${i}`, net }));

function apply(values: { id: string; net: number }[], transfers: Transfer[]) {
  const left = new Map(values.map((v) => [v.id, v.net]));
  for (const t of transfers) {
    expect(t.amount).toBeGreaterThan(0);
    left.set(t.from, left.get(t.from)! + t.amount);
    left.set(t.to, left.get(t.to)! - t.amount);
  }
  return [...left.values()];
}

/** Pencarian menyeluruh: orang pertama yang belum nol dilunasi dengan semua kemungkinan lawan. */
function bruteForce(b: number[], i = 0): number {
  while (i < b.length && b[i] === 0) i++;
  if (i === b.length) return 0;
  let best = Infinity;
  for (let j = i + 1; j < b.length; j++) {
    if (b[i]! * b[j]! >= 0) continue;
    const next = [...b];
    next[j]! += b[i]!;
    next[i] = 0;
    best = Math.min(best, 1 + bruteForce(next, i + 1));
  }
  return best;
}

function randomNets(r: ReturnType<typeof rng>, n: number, max: number) {
  const values = Array.from({ length: n - 1 }, () => r(-max, max));
  return [...values, -values.reduce((a, b) => a + b, 0)];
}

describe("minimizeTransfers", () => {
  test("semua lunas berarti tanpa transfer", () => expect(minimizeTransfers(nets([0, 0]))).toEqual([]));

  test("satu utang", () => {
    expect(minimizeTransfers(nets([5000, -5000]))).toEqual([{ from: "p1", to: "p0", amount: 5000 }]);
  });

  test("menemukan 3 transfer saat cara rakus butuh 4", () => {
    const input = nets([4, 3, 2, -5, -4]);
    const result = minimizeTransfers(input);
    expect(result).toHaveLength(3);
    expect(apply(input, result).every((v) => v === 0)).toBe(true);
  });

  test("sama dengan pencarian menyeluruh pada 300 kasus acak", () => {
    const r = rng(42);
    for (let i = 0; i < 300; i++) {
      const values = randomNets(r, r(2, 7), 6);
      const result = minimizeTransfers(nets(values));
      expect(apply(nets(values), result).every((v) => v === 0)).toBe(true);
      expect(result.length).toBe(bruteForce(values));
    }
  });

  test("14 dan 30 orang selesai cepat dan tuntas", () => {
    const r = rng(3);
    for (const n of [14, 15, 30]) {
      const values = randomNets(r, n, 1_000_000);
      const start = performance.now();
      const result = minimizeTransfers(nets(values));
      expect(performance.now() - start).toBeLessThan(1000);
      expect(result.length).toBeLessThanOrEqual(n - 1);
      expect(apply(nets(values), result).every((v) => v === 0)).toBe(true);
    }
  });

  test("menolak saldo yang tidak berjumlah nol", () => {
    expect(() => minimizeTransfers(nets([5, -4]))).toThrow(/nol/);
  });
});

describe("saldo dan utang asli", () => {
  const hotel: LedgerExpense = { payers: [{ participantId: "a", amountBase: 90 }], splits: ["a", "b", "c"].map((id) => ({ participantId: id, amountBase: 30 })) };
  const lunch: LedgerExpense = { payers: [{ participantId: "b", amountBase: 60 }], splits: ["a", "b"].map((id) => ({ participantId: id, amountBase: 30 })) };

  test("menghitung dibayar, bagian, dan saldo", () => {
    expect(computeBalances(["a", "b", "c"], [hotel, lunch], [{ from: "c", to: "a", amount: 10 }])).toEqual([
      { id: "a", paid: 90, share: 60, sent: 0, received: 10, net: 20 },
      { id: "b", paid: 60, share: 60, sent: 0, received: 0, net: 0 },
      { id: "c", paid: 0, share: 30, sent: 10, received: 0, net: -20 },
    ]);
  });

  test("utang dua arah saling dikurangkan", () => {
    expect(directDebts([hotel, lunch], [])).toEqual([{ from: "c", to: "a", amount: 30 }]);
  });

  test("pelunasan berlebih membalik arah utang", () => {
    expect(directDebts([hotel], [{ from: "b", to: "a", amount: 50 }])).toContainEqual({ from: "a", to: "b", amount: 20 });
  });

  test("utang asli dan ringkas memberi saldo akhir yang sama", () => {
    const r = rng(11);
    for (let i = 0; i < 100; i++) {
      const ids = Array.from({ length: r(2, 8) }, (_, k) => `p${k}`);
      const expenses = Array.from({ length: r(1, 12) }, (): LedgerExpense => {
        const total = r(1, 900_000);
        const w = () => ids.map(() => r(0, 3)).map((v, k) => (k === 0 ? v + 1 : v));
        const paid = allocate(total, w());
        const share = allocate(total, w());
        return { payers: ids.map((id, k) => ({ participantId: id, amountBase: paid[k]! })), splits: ids.map((id, k) => ({ participantId: id, amountBase: share[k]! })) };
      });
      const balances = computeBalances(ids, expenses, []);
      expect(balances.reduce((s, b) => s + b.net, 0)).toBe(0);
      expect(apply(balances, directDebts(expenses, [])).every((v) => v === 0)).toBe(true);
      expect(apply(balances, minimizeTransfers(balances)).every((v) => v === 0)).toBe(true);
    }
  });
});
