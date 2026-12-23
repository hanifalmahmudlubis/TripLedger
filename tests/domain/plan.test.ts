import { describe, expect, test } from "vitest";
import { summarizeBudget } from "@/domain/budget";
import { eachDay, formatDay, formatRange, groupByDay, tripPhase } from "@/domain/dates";
import { settlementText } from "@/domain/summary";

describe("anggaran", () => {
  test("memisahkan terpakai dan komitmen tanpa hitung ganda", () => {
    const rows = summarizeBudget(
      [{ category: "lodging", amount: 1_000_000 }],
      [{ category: "lodging", amountBase: 300_000 }, { category: "food", amountBase: 50_000 }],
      [
        { kind: "hotel", cost: 400_000, status: "booked", expensed: false },
        { kind: "hotel", cost: 300_000, status: "confirmed", expensed: true },
        { kind: "flight", cost: 900_000, status: "cancelled", expensed: false },
      ],
    );
    expect(rows.find((r) => r.category === "lodging")).toEqual({ category: "lodging", limit: 1_000_000, spent: 300_000, committed: 400_000, remaining: 300_000 });
    expect(rows.find((r) => r.category === "food")).toEqual({ category: "food", limit: null, spent: 50_000, committed: 0, remaining: null });
    expect(rows.find((r) => r.category === "transport")).toMatchObject({ committed: 0 });
  });
});

describe("tanggal", () => {
  test("eachDay melewati pergantian bulan", () => {
    expect(eachDay("2026-12-30", "2027-01-02")).toEqual(["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]);
  });
  test("format Indonesia", () => {
    expect(formatDay("2026-12-23")).toBe("Rabu, 23 Desember");
    expect(formatRange("2027-01-12", "2027-01-16")).toBe("12–16 Jan 2027");
    expect(formatRange("2026-12-30", "2027-01-02")).toBe("30 Des 2026 – 2 Jan 2027");
    expect(formatRange("2027-01-30", "2027-02-02")).toBe("30 Jan – 2 Feb 2027");
    expect(formatRange("2027-01-12", "2027-01-12")).toBe("12 Jan 2027");
  });
  test("kegiatan di luar rentang trip tetap tampil, dan tanpa jam di akhir", () => {
    const days = groupByDay("2027-01-12", "2027-01-13", [
      { day: "2027-01-12", time: null, id: "tanpa-jam" },
      { day: "2027-01-12", time: "09:00", id: "pagi" },
      { day: "2027-01-15", time: "10:00", id: "lewat" },
    ]);
    expect(days.map((d) => [d.day, d.outside, d.items.map((i) => i.id)])).toEqual([
      ["2027-01-12", false, ["pagi", "tanpa-jam"]],
      ["2027-01-13", false, []],
      ["2027-01-15", true, ["lewat"]],
    ]);
  });
});

test("ringkasan siap tempel ke grup chat", () => {
  const names = new Map([["a", "Sari"], ["b", "Bimo"]]);
  expect(settlementText("Lombok", "IDR", [{ from: "b", to: "a", amount: 325000 }], names)).toBe(
    "Pelunasan Lombok\n\n1. Bimo bayar ke Sari: Rp325.000\n\nDihitung otomatis oleh TripLedger.",
  );
  expect(settlementText("Lombok", "IDR", [], names)).toBe("Pelunasan Lombok\n\nSemua sudah lunas.\n\nDihitung otomatis oleh TripLedger.");
});

describe("tripPhase", () => {
  test.each([
    ["2027-01-10", "Mulai 2 hari lagi"],
    ["2027-01-11", "Mulai besok"],
    ["2027-01-12", "Hari ke-1 dari 5"],
    ["2027-01-16", "Hari ke-5 dari 5"],
    ["2027-01-17", "Selesai"],
  ])("%s: %s", (today, label) => expect(tripPhase("2027-01-12", "2027-01-16", today)).toBe(label));
});
