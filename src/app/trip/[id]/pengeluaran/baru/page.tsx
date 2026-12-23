import type { Metadata } from "next";
import { ExpenseForm, type ExpenseDraft } from "@/components/expense-form";
import { PageHead } from "@/components/page-head";
import { CURRENCY_OPTIONS } from "@/components/trip-form";
import { reservationCategory } from "@/domain/constants";
import { loadTrip } from "@/lib/load-trip";
import { today } from "@/lib/today";

export const metadata: Metadata = { title: "Catat pengeluaran" };

export default async function NewExpensePage({ params, searchParams }: PageProps<"/trip/[id]/pengeluaran/baru">) {
  const { id } = await params;
  const { reservasi } = await searchParams;
  const view = await loadTrip(id);
  const booking = view.reservations.find((r) => r.id === reservasi && !r.expenseId);
  const draft: ExpenseDraft = {
    title: booking?.name ?? "",
    category: booking ? reservationCategory(booking.kind) : "food",
    spentOn: today(),
    amount: booking?.cost ?? null,
    currency: view.trip.baseCurrency,
    rate: "1",
    method: "equal",
    payers: [{ participantId: view.me.id, amount: booking?.cost ?? 0 }],
    splits: view.participants.map((p) => ({ participantId: p.id, weight: 1 })),
    reservationId: booking?.id ?? null,
  };
  return (
    <div className="mx-auto max-w-2xl">
      <PageHead title="Catat pengeluaran" />
      <ExpenseForm tripId={id} baseCurrency={view.trip.baseCurrency} people={view.participants} draft={draft} currencies={CURRENCY_OPTIONS} />
    </div>
  );
}
