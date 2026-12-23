import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { deleteExpenseAction } from "@/app/trip/actions";
import { DeleteSheet } from "@/components/delete-sheet";
import { ExpenseForm } from "@/components/expense-form";
import { PageHead } from "@/components/page-head";
import { CURRENCY_OPTIONS } from "@/components/trip-form";
import { loadTrip } from "@/lib/load-trip";

export const metadata: Metadata = { title: "Ubah pengeluaran" };

export default async function EditExpensePage({ params }: PageProps<"/trip/[id]/pengeluaran/[expenseId]">) {
  const { id, expenseId } = await params;
  const view = await loadTrip(id);
  const expense = view.expenses.find((e) => e.id === expenseId);
  if (!expense?.canEdit) notFound();
  return (
    <div className="mx-auto max-w-2xl">
      <PageHead title="Ubah pengeluaran">
        <DeleteSheet action={deleteExpenseAction.bind(null, id)} id={expense.id} title={`Hapus ${expense.title}?`} confirm="Hapus pengeluaran" trigger="Hapus" triggerClass="btn text-debt underline">
          Saldo semua peserta dihitung ulang tanpa pengeluaran ini. Tindakan ini tidak dapat dibatalkan.
        </DeleteSheet>
      </PageHead>
      <ExpenseForm
        tripId={id}
        baseCurrency={view.trip.baseCurrency}
        people={view.participants}
        draft={{ ...expense, method: expense.splitMethod }}
        currencies={CURRENCY_OPTIONS}
      />
    </div>
  );
}
