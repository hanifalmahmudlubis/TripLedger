import { ChevronRight, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { TopBar } from "@/components/top-bar";
import { getDb } from "@/db";
import { formatRange, tripPhase } from "@/domain/dates";
import { today } from "@/lib/today";
import { requireUser } from "@/server/auth";
import { listTrips } from "@/server/trips";

export const metadata: Metadata = { title: "Trip saya" };

export default async function TripsPage() {
  const user = await requireUser("/trip");
  const trips = await listTrips(await getDb(), user.id);
  const now = today();
  return (
    <>
      <TopBar userName={user.name} />
      <main className="mx-auto w-full max-w-[1080px] px-4 pb-16 pt-4">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl">Trip saya</h1>
          <Link href="/trip/baru" className="btn btn-signal">
            <Plus aria-hidden size={20} /> Buat trip
          </Link>
        </div>
        {trips.length === 0 ? (
          <div className="rounded-2xl bg-surface p-6 sm:p-8">
            <h2 className="text-xl">Belum ada trip</h2>
            <p className="mt-2 max-w-prose">Buat trip pertamamu, atau buka link undangan dari teman untuk bergabung ke trip mereka.</p>
          </div>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface">
            {trips.map((trip) => (
              <li key={trip.id}>
                <Link href={`/trip/${trip.id}`} className="flex items-center gap-4 px-5 py-4 hover:bg-sign-soft">
                  <span className="min-w-0 flex-1 sm:flex sm:items-center sm:justify-between sm:gap-4">
                    <span className="block min-w-0">
                      <span className="block truncate text-lg font-bold">{trip.name}</span>
                      <span className="block text-muted">
                        {formatRange(trip.startDate, trip.endDate)}, {trip.people === 1 ? "sendiri" : `${trip.people} orang`}
                      </span>
                    </span>
                    <span className="block shrink-0 font-semibold">{tripPhase(trip.startDate, trip.endDate, now)}</span>
                  </span>
                  <ChevronRight aria-hidden size={20} className="shrink-0 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
