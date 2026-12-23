import { CATEGORIES, reservationCategory, type Category, type ReservationKind, type ReservationStatus } from "./constants";

export type BudgetRow = { category: Category; limit: number | null; spent: number; committed: number; remaining: number | null };

/** Komitmen adalah biaya reservasi aktif yang belum dicatat sebagai pengeluaran. */
export function summarizeBudget(
  limits: { category: Category; amount: number }[],
  expenses: { category: Category; amountBase: number }[],
  reservations: { kind: ReservationKind; cost: number | null; status: ReservationStatus; expensed: boolean }[],
): BudgetRow[] {
  return CATEGORIES.map((category) => {
    const limit = limits.find((l) => l.category === category)?.amount ?? null;
    const spent = expenses.reduce((sum, e) => (e.category === category ? sum + e.amountBase : sum), 0);
    const committed = reservations.reduce(
      (sum, r) => (reservationCategory(r.kind) === category && r.status !== "cancelled" && !r.expensed ? sum + (r.cost ?? 0) : sum),
      0,
    );
    return { category, limit, spent, committed, remaining: limit === null ? null : limit - spent - committed };
  });
}
