import { BedDouble, Bus, ChevronDown, Pencil, Plus, ShoppingBag, Tag, Ticket, Utensils } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Empty, PageHead } from "@/components/page-head";
import { nameMap } from "@/components/transfer-sign";
import { CATEGORY_LABEL, SPLIT_METHOD_LABEL } from "@/domain/constants";
import { formatDay } from "@/domain/dates";
import { formatMoney } from "@/domain/money";
import { loadTrip } from "@/lib/load-trip";

export const metadata: Metadata = { title: "Pengeluaran" };

const ICONS = { transport: Bus, lodging: BedDouble, food: Utensils, activity: Ticket, shopping: ShoppingBag, other: Tag };

export default async function ExpensesPage({ params }: PageProps<"/trip/[id]/pengeluaran">) {
  const { id } = await params;
  const view = await loadTrip(id);
  const names = nameMap(view);
  const base = view.trip.baseCurrency;
  const money = (n: number) => formatMoney(n, base);
  const days = [...Map.groupBy(view.expenses, (e) => e.spentOn)];
  const alone = view.participants.length === 1;

  return (
    <section>
      <PageHead title="Pengeluaran">
        <Link href={`/trip/${id}/pengeluaran/baru`} className="btn btn-signal">
          <Plus aria-hidden size={20} /> Catat pengeluaran
        </Link>
      </PageHead>
      {days.length === 0 ? (
        <Empty title="Belum ada pengeluaran">Catat yang pertama supaya saldo mulai dihitung. Cukup isi untuk apa dan berapa.</Empty>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          <p>
            Total <strong className="text-lg">{money(view.totalSpent)}</strong> dari {view.expenses.length} pengeluaran.
          </p>
          {days.map(([day, list]) => (
            <section key={day} aria-label={formatDay(day)}>
              <h3 className="mb-2 flex justify-between gap-4 text-base">
                {formatDay(day)} <span className="font-semibold text-muted">{money(list.reduce((s, e) => s + e.amountBase, 0))}</span>
              </h3>
              <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface">
                {list.map((e) => {
                  const Icon = ICONS[e.category];
                  const myShare = e.splits.find((s) => s.participantId === view.me.id)?.amountBase ?? 0;
                  return (
                    <li key={e.id} id={e.id} className="scroll-mt-4 target:bg-sign-soft">
                      <details className="group">
                        <summary className="flex items-center gap-4 px-5 py-3 hover:bg-sign-soft">
                          <Icon aria-hidden size={24} className="shrink-0 text-sign" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-bold">{e.title}</span>
                            <span className="block truncate text-muted">
                              {alone ? CATEGORY_LABEL[e.category] : `${e.payers.map((p) => names.get(p.participantId)).join(" dan ")} membayar`}
                            </span>
                          </span>
                          <span className="shrink-0 text-right">
                            <span className="block font-extrabold">{money(e.amountBase)}</span>
                            {!alone && <span className="block text-sm text-muted">{myShare ? `bagianmu ${money(myShare)}` : "kamu tidak ikut"}</span>}
                          </span>
                          <ChevronDown aria-hidden size={18} className="shrink-0 text-muted transition-transform group-open:rotate-180" />
                        </summary>
                        <div className="grid gap-4 border-t border-line px-5 py-4 sm:grid-cols-2">
                          {(
                            [
                              ["Dibayar oleh", e.payers],
                              [`Dibagi ${SPLIT_METHOD_LABEL[e.splitMethod].toLowerCase()} ke`, e.splits],
                            ] as const
                          ).map(([label, rows]) => (
                            <div key={label}>
                              <h4 className="mb-1 font-bold">{label}</h4>
                              <ul>
                                {rows.map((r) => (
                                  <li key={r.participantId} className="flex justify-between gap-4">
                                    <span className="truncate">{names.get(r.participantId)}</span> <span>{money(r.amountBase)}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ))}
                          <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
                            <p className="text-muted">
                              {CATEGORY_LABEL[e.category]}
                              {e.currency !== base && `, aslinya ${formatMoney(e.amount, e.currency)} dengan kurs ${e.rate.replace(".", ",")}`}
                            </p>
                            {e.canEdit && (
                              <Link href={`/trip/${id}/pengeluaran/${e.id}`} className="btn btn-plain px-3">
                                <Pencil aria-hidden size={17} /> Ubah
                              </Link>
                            )}
                          </div>
                        </div>
                      </details>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </section>
  );
}
