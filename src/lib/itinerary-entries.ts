import { RESERVATION_KIND_LABEL } from "@/domain/constants";
import type { TripView } from "@/server/overview";

export type Entry = { id: string; day: string; time: string | null; title: string; item?: TripView["items"][number]; reservation?: TripView["reservations"][number] };

/** Kegiatan dan reservasi dalam satu garis waktu. Hotel muncul dua kali: check-in dan check-out. */
export function itineraryEntries(view: TripView): Entry[] {
  const items = view.items.map((item): Entry => ({ id: item.id, day: item.day, time: item.startTime, title: item.title, item }));
  const bookings = view.reservations
    .filter((r) => r.status !== "cancelled")
    .flatMap((r): Entry[] => {
      const hotel = r.kind === "hotel";
      const start: Entry = { id: r.id, day: r.startDay, time: r.startTime, title: `${hotel ? "Check-in" : RESERVATION_KIND_LABEL[r.kind]} ${r.name}`, reservation: r };
      if (!hotel || !r.endDay) return [start];
      return [start, { id: `${r.id}-keluar`, day: r.endDay, time: r.endTime, title: `Check-out ${r.name}`, reservation: r }];
    });
  return [...items, ...bookings];
}
