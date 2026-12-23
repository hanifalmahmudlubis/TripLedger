import { Plus } from "lucide-react";
import Link from "next/link";
import { PageHead } from "@/components/page-head";
import { TransferSigns } from "@/components/transfer-sign";
import { formatDay, groupByDay } from "@/domain/dates";
import { formatMoney } from "@/domain/money";
import { itineraryEntries } from "@/lib/itinerary-entries";
import { loadTrip } from "@/lib/load-trip";
import { today } from "@/lib/today";

export default async function SummaryPage({ params }: PageProps<"/trip/[id]">) {
  const { id } = await params;
  const view = await loadTrip(id);
  const { trip, me, transfers, balances } = view;
  const net = balances.find((b) => b.id === me.id)!.net;
  const share = balances.find((b) => b.id === me.id)!.share;
  const money = (n: number) => formatMoney(n, trip.baseCurrency);
  const alone = view.participants.length === 1;
  const mine = transfers.filter((t) => t.from === me.id || t.to === me.id);

  const now = today();
  const next = groupByDay(trip.startDate, trip.endDate, itineraryEntries(view)).find((d) => d.day >= now && d.items.length > 0);

  const limits = view.budget.filter((b) => b.limit !== null);
  const limit = limits.reduce((sum, b) => sum + b.limit!, 0);
  const remaining = limits.reduce((sum, b) => sum + b.remaining!, 0);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.6fr_1fr]">
      <div className="grid min-w-0 grid-cols-1 content-start gap-8">
        <section aria-labelledby="posisi">
          <h2 id="posisi" className="text-2xl">
            {alone ? "Pengeluaranmu" : net === 0 ? "Kamu tidak punya utang atau piutang" : net > 0 ? "Kamu akan menerima" : "Kamu harus membayar"}
          </h2>
          {(alone || net !== 0) && (
            <p className={`mt-1 text-4xl font-extrabold leading-tight sm:text-5xl ${alone ? "" : net > 0 ? "text-credit" : "text-debt"}`}>{money(alone ? view.totalSpent : Math.abs(net))}</p>
          )}
          {!alone && (
            <p className="mt-1 text-muted">
              Total pengeluaran trip {money(view.totalSpent)}, bagianmu {money(share)}.
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href={`/trip/${id}/pengeluaran/baru`} className="btn btn-signal">
              <Plus aria-hidden size={20} /> Catat pengeluaran
            </Link>
            {!alone && (
              <Link href={`/trip/${id}/saldo`} className="btn btn-plain">
                Lihat semua saldo
              </Link>
            )}
          </div>
        </section>
        {mine.length > 0 && <TransferSigns view={view} transfers={mine} settleable={false} />}
        {alone && (
          <section className="rounded-2xl bg-surface p-6">
            <h2 className="text-xl">Pergi bersama orang lain?</h2>
            <p className="mb-4 mt-1">Tambahkan peserta supaya pengeluaran bisa dibagi dan utang dihitung otomatis.</p>
            <Link href={`/trip/${id}/peserta`} className="btn btn-plain">
              Tambah peserta
            </Link>
          </section>
        )}
      </div>

      <div className="grid min-w-0 grid-cols-1 content-start gap-8">
        <section>
          <PageHead title="Agenda terdekat" />
          {next ? (
            <div className="rounded-2xl bg-surface p-5">
              <h3 className="mb-3 text-lg">{formatDay(next.day)}</h3>
              <ul className="grid gap-2">
                {next.items.map((item) => (
                  <li key={item.id} className="flex gap-3">
                    <span className="w-12 shrink-0 font-semibold text-muted">{item.time ?? ""}</span>
                    <span className="min-w-0 [overflow-wrap:anywhere]">{item.title}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="rounded-2xl bg-surface p-5">
              Belum ada kegiatan mendatang.{" "}
              <Link className="link" href={`/trip/${id}/itinerary`}>
                Susun itinerary
              </Link>
            </p>
          )}
        </section>
        <section>
          <PageHead title="Anggaran" />
          <p className="rounded-2xl bg-surface p-5">
            {limits.length ? (
              <>
                <span className={`block text-2xl font-extrabold ${remaining < 0 ? "text-debt" : ""}`}>
                  {remaining < 0 ? "Lebih" : "Sisa"} {money(Math.abs(remaining))}
                </span>
                <span className="text-muted">dari batas {money(limit)}. </span>
              </>
            ) : (
              <>Belum ada batas. </>
            )}
            <Link className="link" href={`/trip/${id}/anggaran`}>
              {limits.length ? "Rincian anggaran" : "Atur anggaran"}
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
}
