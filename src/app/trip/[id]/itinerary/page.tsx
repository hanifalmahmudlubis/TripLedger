import { ArrowDown, ArrowUp, BedDouble, MapPin, Pencil, Plus, Ticket } from "lucide-react";
import type { Metadata } from "next";
import { deleteDestinationAction, deleteItemAction, moveDestinationAction, saveDestinationAction, saveItemAction } from "@/app/trip/actions";
import { ActionForm, Hidden, SubmitButton } from "@/components/action-form";
import { DeleteSheet } from "@/components/delete-sheet";
import { NotesField, TextField } from "@/components/fields";
import { Empty, PageHead } from "@/components/page-head";
import { Sheet } from "@/components/sheet";
import { formatDay, formatShort, groupByDay } from "@/domain/dates";
import { itineraryEntries } from "@/lib/itinerary-entries";
import { loadTrip } from "@/lib/load-trip";
import type { TripView } from "@/server/overview";

export const metadata: Metadata = { title: "Itinerary" };

type Item = TripView["items"][number];
type Stop = TripView["destinations"][number];

function ItemForm({ tripId, day, item }: { tripId: string; day: string; item?: Item }) {
  return (
    <ActionForm action={saveItemAction.bind(null, tripId)} className="grid gap-4">
      <Hidden values={{ id: item?.id }} />
      <TextField label="Nama kegiatan" name="title" maxLength={120} defaultValue={item?.title} placeholder="Snorkeling di Gili Meno" />
      <TextField label="Tanggal" name="day" type="date" defaultValue={item?.day ?? day} />
      <div className="grid grid-cols-2 gap-4">
        <TextField label="Mulai" name="startTime" type="time" optional defaultValue={item?.startTime ?? ""} />
        <TextField label="Selesai" name="endTime" type="time" optional defaultValue={item?.endTime ?? ""} />
      </div>
      <TextField label="Lokasi" name="location" optional maxLength={200} defaultValue={item?.location ?? ""} />
      <NotesField name="notes" maxLength={1000} defaultValue={item?.notes ?? ""} />
      <SubmitButton className="btn btn-signal justify-self-start">Simpan kegiatan</SubmitButton>
    </ActionForm>
  );
}

function StopForm({ tripId, stop }: { tripId: string; stop?: Stop }) {
  return (
    <ActionForm action={saveDestinationAction.bind(null, tripId)} className="grid gap-4">
      <Hidden values={{ id: stop?.id }} />
      <TextField label="Nama destinasi" name="name" maxLength={80} defaultValue={stop?.name} placeholder="Gili Trawangan" />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Tiba" name="arriveOn" type="date" optional defaultValue={stop?.arriveOn ?? ""} />
        <TextField label="Pergi" name="leaveOn" type="date" optional defaultValue={stop?.leaveOn ?? ""} />
      </div>
      <SubmitButton className="btn btn-signal justify-self-start">Simpan destinasi</SubmitButton>
    </ActionForm>
  );
}

const stay = (s: Stop) => [s.arriveOn && `tiba ${formatShort(s.arriveOn)}`, s.leaveOn && `pergi ${formatShort(s.leaveOn)}`].filter(Boolean).join(", ");

export default async function ItineraryPage({ params }: PageProps<"/trip/[id]/itinerary">) {
  const { id } = await params;
  const view = await loadTrip(id);
  const { trip, destinations } = view;
  const days = groupByDay(trip.startDate, trip.endDate, itineraryEntries(view));

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_20rem]">
      <section className="min-w-0 lg:order-1">
        <PageHead title="Itinerary">
          <Sheet trigger={<><Plus aria-hidden size={20} /> Tambah kegiatan</>} triggerClass="btn btn-signal" title="Tambah kegiatan">
            <ItemForm tripId={id} day={trip.startDate} />
          </Sheet>
        </PageHead>
        <ol className="grid gap-4">
          {days.map(({ day, outside, items }) => (
            <li key={day} className="rounded-2xl bg-surface">
              <div className="flex items-center justify-between gap-3 py-2 pl-5 pr-2">
                <h3 className="text-lg">
                  {formatDay(day)}
                  {outside && <span className="block text-sm font-semibold text-debt">Di luar tanggal trip</span>}
                </h3>
                <Sheet trigger={<Plus aria-hidden size={20} />} triggerLabel={`Tambah kegiatan ${formatDay(day)}`} triggerClass="btn btn-icon text-sign hover:bg-sign-soft" title={`Tambah kegiatan ${formatDay(day)}`}>
                  <ItemForm tripId={id} day={day} />
                </Sheet>
              </div>
              {items.length === 0 ? (
                <p className="px-5 pb-4 text-muted">Belum ada kegiatan.</p>
              ) : (
                <ul className="divide-y divide-line border-t border-line">
                  {items.map(({ id: key, time, title, item, reservation }) => (
                    <li key={key} className="flex items-start gap-4 py-3 pl-5 pr-2">
                      <span className="w-12 shrink-0 pt-0.5 font-bold">
                        {time ?? <span className="sr-only">Tanpa jam</span>}
                        {item?.endTime && <span className="block text-sm font-normal text-muted">{item.endTime}</span>}
                      </span>
                      <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                        <p className="font-semibold">{title}</p>
                        {item?.location && (
                          <p className="flex items-start gap-1.5 text-muted">
                            <MapPin aria-hidden size={17} className="mt-0.5 shrink-0" /> {item.location}
                          </p>
                        )}
                        {item?.notes && <p className="whitespace-pre-line text-muted">{item.notes}</p>}
                        {reservation && (
                          <p className="flex items-start gap-1.5 text-muted">
                            {reservation.kind === "hotel" ? <BedDouble aria-hidden size={17} className="mt-0.5 shrink-0" /> : <Ticket aria-hidden size={17} className="mt-0.5 shrink-0" />}
                            {[reservation.origin && reservation.destination && `${reservation.origin} ke ${reservation.destination}`, reservation.code && `kode ${reservation.code}`].filter(Boolean).join(", ") || "Dari reservasi"}
                          </p>
                        )}
                      </div>
                      {item && (
                        <Sheet trigger={<Pencil aria-hidden size={18} />} triggerLabel={`Ubah ${title}`} triggerClass="btn btn-icon text-muted hover:bg-sign-soft" title="Ubah kegiatan">
                          <ItemForm tripId={id} day={day} item={item} />
                          <div className="mt-6 border-t border-line pt-4">
                            <ActionForm action={deleteItemAction.bind(null, id)}>
                              <Hidden values={{ id: item.id }} />
                              <SubmitButton className="btn px-0 text-debt underline">Hapus kegiatan ini</SubmitButton>
                            </ActionForm>
                          </div>
                        </Sheet>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      </section>

      <section className="lg:order-2">
        <PageHead title="Destinasi">
          <Sheet trigger={<><Plus aria-hidden size={20} /> Tambah</>} triggerLabel="Tambah destinasi" title="Tambah destinasi">
            <StopForm tripId={id} />
          </Sheet>
        </PageHead>
        {destinations.length === 0 ? (
          <Empty title="Rute masih kosong">Tambahkan tempat yang dikunjungi secara berurutan. Rutenya tampil di rambu trip.</Empty>
        ) : (
          <ol className="divide-y divide-line rounded-2xl bg-surface">
            {destinations.map((stop, i) => (
              <li key={stop.id} className="py-2 pl-5 pr-2">
                <div className="flex items-center gap-1">
                  <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                    <p className="font-bold">{stop.name}</p>
                    {stay(stop) && <p className="text-sm text-muted">{stay(stop)}</p>}
                  </div>
                  <ActionForm action={moveDestinationAction.bind(null, id)}>
                    <Hidden values={{ id: stop.id, direction: "up" }} />
                    <button className="btn btn-icon text-muted hover:bg-sign-soft disabled:invisible" disabled={i === 0} aria-label={`Naikkan ${stop.name}`}>
                      <ArrowUp aria-hidden size={18} />
                    </button>
                  </ActionForm>
                  <ActionForm action={moveDestinationAction.bind(null, id)}>
                    <Hidden values={{ id: stop.id, direction: "down" }} />
                    <button className="btn btn-icon text-muted hover:bg-sign-soft disabled:invisible" disabled={i === destinations.length - 1} aria-label={`Turunkan ${stop.name}`}>
                      <ArrowDown aria-hidden size={18} />
                    </button>
                  </ActionForm>
                  <Sheet trigger={<Pencil aria-hidden size={18} />} triggerLabel={`Ubah ${stop.name}`} triggerClass="btn btn-icon text-muted hover:bg-sign-soft" title="Ubah destinasi">
                    <StopForm tripId={id} stop={stop} />
                    <div className="mt-6 border-t border-line pt-4">
                      <DeleteSheet action={deleteDestinationAction.bind(null, id)} id={stop.id} title={`Hapus ${stop.name}?`} confirm="Hapus destinasi" trigger="Hapus destinasi ini" triggerClass="btn px-0 text-debt underline">
                        Destinasi ini hilang dari rute. Kegiatan di itinerary tidak berubah.
                      </DeleteSheet>
                    </div>
                  </Sheet>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
