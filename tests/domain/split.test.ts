import { describe, expect, test } from "vitest";
import { allocate, splitExpense, type SplitInput } from "@/domain/split";
import { rng } from "./random";

const sum = (n: number[]) => n.reduce((a, b) => a + b, 0);
const base: SplitInput = {
  amount: 100000,
  currency: "IDR",
  baseCurrency: "IDR",
  rate: "1",
  method: "equal",
  payers: [{ participantId: "a", amount: 100000 }],
  splits: [
    { participantId: "a", weight: 1 },
    { participantId: "b", weight: 1 },
    { participantId: "c", weight: 1 },
  ],
};

describe("allocate", () => {
  test("sisa pembagian diberikan ke urutan pertama", () => {
    expect(allocate(100000, [1, 1, 1])).toEqual([33334, 33333, 33333]);
  });
  test("bobot nol tidak menerima apa pun", () => {
    expect(allocate(10, [0, 1, 0])).toEqual([0, 10, 0]);
  });
  test("pecahan terbesar didahulukan", () => {
    expect(allocate(10, [1, 2, 4])).toEqual([1, 3, 6]);
  });
  test("selalu berjumlah tepat untuk 500 masukan acak", () => {
    const r = rng(7);
    for (let i = 0; i < 500; i++) {
      const total = r(1, 2_000_000_000);
      const weights = Array.from({ length: r(1, 30) }, () => r(1, 5_000_000));
      const parts = allocate(total, weights);
      expect(sum(parts)).toBe(total);
      parts.forEach((p, j) => expect(Math.abs(p - (total * weights[j]!) / sum(weights))).toBeLessThanOrEqual(1.001));
    }
  });
});

describe("splitExpense", () => {
  test("rata", () => {
    expect(splitExpense(base)).toEqual({
      amountBase: 100000,
      payers: [{ participantId: "a", amount: 100000, amountBase: 100000 }],
      splits: [
        { participantId: "a", weight: 1, amountBase: 33334 },
        { participantId: "b", weight: 1, amountBase: 33333 },
        { participantId: "c", weight: 1, amountBase: 33333 },
      ],
    });
  });

  test("porsi: pasangan dihitung dua", () => {
    const result = splitExpense({ ...base, amount: 90000, payers: [{ participantId: "b", amount: 90000 }], method: "shares", splits: [{ participantId: "a", weight: 2 }, { participantId: "b", weight: 1 }] });
    expect(result.splits.map((s) => s.amountBase)).toEqual([60000, 30000]);
  });

  test("persen harus berjumlah 100", () => {
    const splits = [{ participantId: "a", weight: 7000 }, { participantId: "b", weight: 2000 }];
    expect(() => splitExpense({ ...base, method: "percent", splits })).toThrow("Total persen baru 90%, harus 100%.");
  });

  test("nominal yang kurang menyebut selisihnya", () => {
    const splits = [{ participantId: "a", weight: 50000 }, { participantId: "b", weight: 30000 }];
    expect(() => splitExpense({ ...base, method: "exact", splits })).toThrow("Total bagian masih kurang Rp20.000 dari nominal.");
  });

  test("nominal yang lebih menyebut selisihnya", () => {
    const splits = [{ participantId: "a", weight: 150000 }];
    expect(() => splitExpense({ ...base, method: "exact", splits })).toThrow("Total bagian kelebihan Rp50.000 dari nominal.");
  });

  test("total pembayar harus sama dengan nominal", () => {
    expect(() => splitExpense({ ...base, payers: [{ participantId: "a", amount: 40000 }] })).toThrow("Total pembayar masih kurang Rp60.000 dari nominal.");
  });

  test("mata uang asing: pembayar dan bagian tetap berjumlah sama", () => {
    const result = splitExpense({
      ...base,
      amount: 1001,
      currency: "USD",
      rate: "16333.33",
      payers: [{ participantId: "a", amount: 334 }, { participantId: "b", amount: 667 }],
    });
    expect(result.amountBase).toBe(163497);
    expect(sum(result.payers.map((p) => p.amountBase))).toBe(163497);
    expect(sum(result.splits.map((p) => p.amountBase))).toBe(163497);
  });

  test("baris bernilai nol dibuang", () => {
    const result = splitExpense({ ...base, method: "shares", splits: [{ participantId: "a", weight: 1 }, { participantId: "b", weight: 0 }] });
    expect(result.splits.map((s) => s.participantId)).toEqual(["a"]);
  });

  test.each([
    ["nominal nol", { amount: 0 }, "Isi nominal lebih dari nol."],
    ["tanpa peserta", { splits: [] }, "Pilih minimal satu peserta yang ikut dibagi."],
    ["tanpa pembayar", { payers: [] }, "Pilih siapa yang membayar."],
    ["peserta ganda", { splits: [{ participantId: "a", weight: 1 }, { participantId: "a", weight: 1 }] }, "Peserta tidak boleh tercatat dua kali."],
  ])("menolak %s", (_name, patch, message) => {
    expect(() => splitExpense({ ...base, ...patch })).toThrow(message);
  });
});
