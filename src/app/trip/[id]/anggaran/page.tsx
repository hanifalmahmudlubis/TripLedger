import type { Metadata } from "next";
import { saveBudgetsAction } from "@/app/trip/actions";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { TextField } from "@/components/fields";
import { PageHead } from "@/components/page-head";
import { Sheet } from "@/components/sheet";
import type { BudgetRow } from "@/domain/budget";
import { CATEGORY_LABEL } from "@/domain/constants";
import { formatAmount, formatMoney } from "@/domain/money";
import { loadTrip } from "@/lib/load-trip";

export const metadata: Metadata = { title: "Anggaran" };

/** Bullet chart: isi penuh = terpakai, garis miring = komitmen, tanda tegak = batas. */
function Bullet({ row, scale }: { row: BudgetRow; scale: number }) {
  const width = (n: number) => `${Math.min(100, (n / scale) * 100)}%`;
  return (
    <div aria-hidden className="relative my-2 h-5 rounded bg-road">
      <div className="flex h-full overflow-hidden rounded">
        <div className="bg-sign" style={{ width: width(row.spent) }} />
        <div className="bg-[repeating-linear-gradient(135deg,var(--color-sign)_0_3px,var(--color-sign-text)_3px_8px)]" style={{ width: width(row.committed) }} />
      </div>
      {row.limit !== null && <div className="absolute -inset-y-1 w-1 -translate-x-1/2 rounded bg-ink" style={{ left: width(row.limit) }} />}
    </div>
  );
}

export default async function BudgetPage({ params }: PageProps<"/trip/[id]/anggaran">) {
  const { id } = await params;
  const view = await loadTrip(id);
  const currency = view.trip.baseCurrency;
  const money = (n: number) => formatMoney(n, currency);
  const rows = view.budget;
  // Semua kategori memakai skala yang sama supaya panjang batangnya bisa dibandingkan.
  const scale = Math.max(1, ...rows.map((r) => Math.max(r.limit ?? 0, r.spent + r.committed))) * 1.02;

  return (
    <section>
      <PageHead title="Anggaran">
        <Sheet trigger="Atur batas" triggerClass="btn btn-signal" title="Batas per kategori">
          <ActionForm action={saveBudgetsAction.bind(null, id)} className="grid gap-4">
            <p>Untuk seluruh rombongan, dalam {currency}. Kosongkan kategori yang tidak dibatasi.</p>
            {rows.map((r) => (
              <TextField key={r.category} label={CATEGORY_LABEL[r.category]} name={r.category} inputMode="decimal" optional defaultValue={r.limit ? formatAmount(r.limit, currency) : ""} />
            ))}
            <SubmitButton className="btn btn-signal justify-self-start">Simpan batas</SubmitButton>
          </ActionForm>
        </Sheet>
      </PageHead>
      <ul aria-label="Keterangan grafik" className="mb-3 flex flex-wrap gap-x-6 gap-y-1">
        <li className="flex items-center gap-2">
          <span aria-hidden className="h-4 w-6 rounded-sm bg-sign" /> Terpakai
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="h-4 w-6 rounded-sm bg-[repeating-linear-gradient(135deg,var(--color-sign)_0_3px,var(--color-sign-text)_3px_8px)]" /> Komitmen dari reservasi
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="h-5 w-1 rounded bg-ink" /> Batas
        </li>
      </ul>
      <ul className="divide-y divide-line rounded-2xl bg-surface">
        {rows.map((row) => (
          <li key={row.category} className="px-5 py-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <h3 className="text-lg">{CATEGORY_LABEL[row.category]}</h3>
              <p className={`font-bold ${row.remaining !== null && row.remaining < 0 ? "text-debt" : ""}`}>
                {row.remaining === null ? <span className="font-normal text-muted">Tanpa batas</span> : `${row.remaining < 0 ? "Lebih" : "Sisa"} ${money(Math.abs(row.remaining))}`}
              </p>
            </div>
            <Bullet row={row} scale={scale} />
            <p className="text-muted">
              Terpakai {money(row.spent)}
              {row.committed > 0 && `, komitmen ${money(row.committed)}`}
              {row.limit !== null && `, batas ${money(row.limit)}`}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
