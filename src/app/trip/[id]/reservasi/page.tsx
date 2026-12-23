import { BedDouble, Bus, Car, Pencil, Plane, Plus, Ship, TrainFront } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { deleteReservationAction, saveReservationAction } from "@/app/trip/actions";
import { ActionForm, Hidden, SubmitButton } from "@/components/action-form";
import { CopyButton } from "@/components/copy-button";
import { DeleteSheet } from "@/components/delete-sheet";
import { NotesField, SelectField, TextField } from "@/components/fields";
import { Empty, PageHead } from "@/components/page-head";
import { Sheet } from "@/components/sheet";
import { RESERVATION_KIND_LABEL, RESERVATION_STATUS_LABEL } from "@/domain/constants";
import { formatDay } from "@/domain/dates";
import { formatAmount, formatMoney } from "@/domain/money";
import { loadTrip } from "@/lib/load-trip";
import type { TripView } from "@/server/overview";

export const metadata: Metadata = { title: "Reservasi" };

type Reservation = TripView["reservations"][number];
const ICONS = { hotel: BedDouble, flight: Plane, train: TrainFront, bus: Bus, ferry: Ship, car: Car };

function ReservationForm({ view, reservation: r }: { view: TripView; reservation?: Reservation }) {
  const { trip } = view;
  return (
    <ActionForm action={saveReservationAction.bind(null, trip.id)} className="grid gap-4 sm:grid-cols-2">
      <Hidden values={{ id: r?.id }} />
      <SelectField label="Jenis" name="kind" options={RESERVATION_KIND_LABEL} defaultValue={r?.kind ?? "hotel"} />
      <SelectField label="Status" name="status" options={RESERVATION_STATUS_LABEL} defaultValue={r?.status ?? "booked"} />
      <TextField className="sm:col-span-2" label="Nama" name="name" maxLength={120} defaultValue={r?.name} placeholder="Hotel Senggigi Beach atau GA 430" />
      <TextField label="Penyedia" name="provider" optional maxLength={200} defaultValue={r?.provider ?? ""} placeholder="Traveloka" />
      <TextField label="Kode booking" name="code" optional maxLength={60} defaultValue={r?.code ?? ""} />
      <TextField label="Asal" name="origin" optional maxLength={200} defaultValue={r?.origin ?? ""} />
      <TextField label="Tujuan" name="destination" optional maxLength={200} defaultValue={r?.destination ?? ""} />
      <TextField label="Check-in atau berangkat" name="startDay" type="date" defaultValue={r?.startDay ?? trip.startDate} />
      <TextField label="Jam" name="startTime" type="time" optional defaultValue={r?.startTime ?? ""} />
      <TextField label="Check-out atau tiba" name="endDay" type="date" optional defaultValue={r?.endDay ?? ""} />
      <TextField label="Jam" name="endTime" type="time" optional defaultValue={r?.endTime ?? ""} />
      <TextField className="sm:col-span-2" label={`Biaya (${trip.baseCurrency})`} name="cost" inputMode="decimal" optional defaultValue={r?.cost ? formatAmount(r.cost, trip.baseCurrency) : ""} hint="Masuk ke komitmen anggaran sampai dicatat sebagai pengeluaran." />
      <NotesField className="sm:col-span-2" name="notes" maxLength={1000} defaultValue={r?.notes ?? ""} />
      <SubmitButton className="btn btn-signal sm:col-span-2 sm:justify-self-start">Simpan reservasi</SubmitButton>
    </ActionForm>
  );
}

const when = (day: string, time: string | null) => `${formatDay(day)}${time ? ` pukul ${time}` : ""}`;

export default async function ReservationsPage({ params }: PageProps<"/trip/[id]/reservasi">) {
  const { id } = await params;
  const view = await loadTrip(id);
  return (
    <section>
      <PageHead title="Reservasi">
        <Sheet trigger={<><Plus aria-hidden size={20} /> Tambah reservasi</>} triggerClass="btn btn-signal" title="Tambah reservasi">
          <ReservationForm view={view} />
        </Sheet>
      </PageHead>
      {view.reservations.length === 0 ? (
        <Empty title="Belum ada reservasi">Simpan hotel dan tiket yang sudah dipesan supaya semua peserta bisa menemukan kode bookingnya.</Empty>
      ) : (
        <ul className="divide-y divide-line rounded-2xl bg-surface">
          {view.reservations.map((r) => {
            const Icon = ICONS[r.kind];
            const cancelled = r.status === "cancelled";
            return (
              <li key={r.id} className="grid gap-x-6 gap-y-3 px-5 py-4 sm:grid-cols-[1fr_auto]">
                <div className="flex min-w-0 gap-4">
                  <Icon aria-hidden size={26} className="mt-0.5 shrink-0 text-sign" />
                  <div className="min-w-0 [overflow-wrap:anywhere]">
                    <h3 className={`text-lg ${cancelled ? "line-through" : ""}`}>{r.name}</h3>
                    <p className="text-muted">{[RESERVATION_KIND_LABEL[r.kind], r.provider && `lewat ${r.provider}`, RESERVATION_STATUS_LABEL[r.status].toLowerCase()].filter(Boolean).join(", ")}</p>
                    {(r.origin || r.destination) && <p className="mt-1 font-semibold">{[r.origin, r.destination].filter(Boolean).join(" ke ")}</p>}
                    <p className="mt-1">
                      {when(r.startDay, r.startTime)}
                      {r.endDay && r.endDay !== r.startDay && ` sampai ${when(r.endDay, r.endTime)}`}
                      {r.endDay === r.startDay && r.endTime && ` sampai ${r.endTime}`}
                    </p>
                    {r.notes && <p className="mt-1 whitespace-pre-line text-muted">{r.notes}</p>}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                  {r.cost && <span className="mr-auto text-lg font-extrabold sm:mr-0">{formatMoney(r.cost, view.trip.baseCurrency)}</span>}
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    {r.code && <CopyButton text={r.code} label={r.code} className="btn btn-plain px-3" />}
                    {r.expenseId ? (
                      <Link href={`/trip/${id}/pengeluaran#${r.expenseId}`} className="btn px-2 text-sign underline">
                        Sudah dicatat
                      </Link>
                    ) : (
                      r.cost &&
                      !cancelled && (
                        <Link href={`/trip/${id}/pengeluaran/baru?reservasi=${r.id}`} className="btn btn-plain px-3">
                          Catat sebagai pengeluaran
                        </Link>
                      )
                    )}
                    <Sheet trigger={<Pencil aria-hidden size={18} />} triggerLabel={`Ubah ${r.name}`} triggerClass="btn btn-icon text-muted hover:bg-sign-soft" title="Ubah reservasi">
                      <ReservationForm view={view} reservation={r} />
                      <div className="mt-6 border-t border-line pt-4">
                        <DeleteSheet action={deleteReservationAction.bind(null, id)} id={r.id} title={`Hapus ${r.name}?`} confirm="Hapus reservasi" trigger="Hapus reservasi ini" triggerClass="btn px-0 text-debt underline">
                          Catatan ini hilang dari itinerary semua peserta. Pemesanan aslinya tidak ikut batal, dan pengeluaran yang sudah dicatat tetap ada.
                        </DeleteSheet>
                      </div>
                    </Sheet>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
