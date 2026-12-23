import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { deleteSettlementAction } from "@/app/trip/actions";
import { CopyButton } from "@/components/copy-button";
import { DeleteSheet } from "@/components/delete-sheet";
import { Empty, PageHead } from "@/components/page-head";
import { nameMap, Net, TransferSigns } from "@/components/transfer-sign";
import { formatShort } from "@/domain/dates";
import { formatMoney } from "@/domain/money";
import { settlementText } from "@/domain/summary";
import { loadTrip } from "@/lib/load-trip";

export const metadata: Metadata = { title: "Saldo" };

export default async function BalancesPage({ params, searchParams }: PageProps<"/trip/[id]/saldo">) {
  const { id } = await params;
  const original = (await searchParams).tampilan === "asli";
  const view = await loadTrip(id);
  const names = nameMap(view);
  const currency = view.trip.baseCurrency;
  const money = (n: number) => formatMoney(n, currency);

  if (view.participants.length === 1) {
    return (
      <Empty title="Saldo muncul saat ada teman seperjalanan">
        <p className="mb-4">Kamu masih sendiri di trip ini, jadi tidak ada utang yang perlu dihitung.</p>
        <Link href={`/trip/${id}/peserta`} className="btn btn-signal">
          Tambah peserta
        </Link>
      </Empty>
    );
  }

  const transfers = original ? view.direct : view.transfers;
  const realNames = new Map(view.participants.map((p) => [p.id, p.name]));

  return (
    <div className="grid grid-cols-1 gap-10">
      <section>
        <PageHead title="Siapa membayar siapa">
          <CopyButton label="Salin untuk grup chat" text={settlementText(view.trip.name, currency, view.transfers, realNames)} />
        </PageHead>
        <nav aria-label="Tampilan utang" className="mb-3 inline-flex overflow-hidden rounded-lg border-[1.5px] border-field bg-surface">
          {[
            { label: "Paling ringkas", href: `/trip/${id}/saldo`, active: !original },
            { label: "Utang asli", href: `/trip/${id}/saldo?tampilan=asli`, active: original },
          ].map((tab) => (
            <Link key={tab.label} href={tab.href} scroll={false} aria-current={tab.active ? "true" : undefined} className="flex min-h-11 items-center px-4 font-semibold aria-[current]:bg-sign aria-[current]:text-surface">
              {tab.label}
            </Link>
          ))}
        </nav>
        <p className="mb-4 max-w-prose text-muted">
          {original
            ? "Utang antarpasangan langsung dari tiap pengeluaran, sebelum diringkas. Pakai tampilan ini untuk mengecek asal utangmu."
            : `Cara melunasi semuanya dengan jumlah transfer paling sedikit${view.direct.length > view.transfers.length ? `: ${view.transfers.length} transfer, bukan ${view.direct.length}` : ""}.`}
        </p>
        {transfers.length ? (
          <TransferSigns view={view} transfers={transfers} settleable={!original} />
        ) : (
          <Empty title={view.expenses.length ? "Semua sudah lunas" : "Belum ada yang perlu dilunasi"}>
            {view.expenses.length ? "Tidak ada yang berutang di trip ini." : "Catat pengeluaran bersama, lalu daftar siapa membayar siapa muncul di sini."}
          </Empty>
        )}
      </section>

      <section>
        <PageHead title="Saldo tiap peserta" />
        <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface">
          {view.balances.map((b) => {
            const involved = view.expenses.flatMap((e) => {
              const paid = e.payers.find((p) => p.participantId === b.id)?.amountBase ?? 0;
              const share = e.splits.find((s) => s.participantId === b.id)?.amountBase ?? 0;
              return paid || share ? [{ id: e.id, title: e.title, day: e.spentOn, paid, share }] : [];
            });
            return (
              <li key={b.id}>
                <details className="group">
                  <summary className="flex items-center gap-4 px-5 py-4 hover:bg-sign-soft">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-lg font-bold">{names.get(b.id)}</span>
                      <span className="block text-muted">{b.net > 0 ? "akan menerima" : b.net < 0 ? "harus membayar" : "tidak ada tagihan"}</span>
                    </span>
                    <Net value={b.net} currency={currency} className="text-lg font-extrabold" />
                    <ChevronDown aria-hidden size={18} className="shrink-0 text-muted transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="overflow-x-auto border-t border-line px-5 py-4">
                    <table className="w-full min-w-72">
                      <caption className="sr-only">Asal saldo {names.get(b.id)}</caption>
                      <thead>
                        <tr className="text-left text-muted">
                          <th scope="col" className="pb-1 font-semibold">Catatan</th>
                          <th scope="col" className="pb-1 pl-3 text-right font-semibold">Dibayar</th>
                          <th scope="col" className="pb-1 pl-3 text-right font-semibold">Bagian</th>
                        </tr>
                      </thead>
                      <tbody>
                        {involved.map((e) => (
                          <tr key={e.id}>
                            <td className="py-1">
                              <Link className="link [overflow-wrap:anywhere]" href={`/trip/${id}/pengeluaran#${e.id}`}>
                                {e.title}
                              </Link>{" "}
                              <span className="whitespace-nowrap text-sm text-muted">{formatShort(e.day)}</span>
                            </td>
                            <td className="py-1 pl-3 text-right">{e.paid ? money(e.paid) : ""}</td>
                            <td className="py-1 pl-3 text-right">{e.share ? money(e.share) : ""}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="border-t border-line font-bold">
                        <tr>
                          <th scope="row" className="pt-2 text-left">Jumlah</th>
                          <td className="pl-3 pt-2 text-right">{money(b.paid)}</td>
                          <td className="pl-3 pt-2 text-right">{money(b.share)}</td>
                        </tr>
                      </tfoot>
                    </table>
                    {(b.sent > 0 || b.received > 0) && (
                      <p className="mt-2 text-muted">
                        {[b.sent > 0 && `Sudah melunasi ${money(b.sent)}`, b.received > 0 && `Sudah menerima pelunasan ${money(b.received)}`].filter(Boolean).join(". ")}.
                      </p>
                    )}
                    <p className="mt-2 flex justify-between gap-4 font-bold">
                      Saldo akhir <Net value={b.net} currency={currency} />
                    </p>
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      </section>

      {view.settlements.length > 0 && (
        <section>
          <PageHead title="Riwayat pelunasan" />
          <ul className="divide-y divide-line rounded-2xl bg-surface">
            {view.settlements.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2 pl-5 pr-2">
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                  <strong>{names.get(s.from)}</strong> membayar ke <strong>{names.get(s.to)}</strong>
                  <span className="block text-sm text-muted">{formatShort(s.paidOn)}</span>
                </span>
                <span className="font-extrabold">{money(s.amount)}</span>
                {s.canUndo ? (
                  <DeleteSheet action={deleteSettlementAction.bind(null, id)} id={s.id} title="Batalkan pelunasan ini?" confirm="Batalkan pelunasan" trigger="Batalkan" triggerClass="btn px-3 text-debt underline">
                    {money(s.amount)} dari {names.get(s.from)} ke {names.get(s.to)} dianggap belum dibayar lagi.
                  </DeleteSheet>
                ) : (
                  <span className="min-h-11 pr-3" />
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
