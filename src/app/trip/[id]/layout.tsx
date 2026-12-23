import { ChevronRight, Settings } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import { RefreshOnFocus } from "@/components/refresh-on-focus";
import { TopBar } from "@/components/top-bar";
import { TripNav } from "@/components/trip-nav";
import { formatRange, tripPhase } from "@/domain/dates";
import { loadTrip } from "@/lib/load-trip";
import { today } from "@/lib/today";
import { requireUser } from "@/server/auth";

export async function generateMetadata({ params }: LayoutProps<"/trip/[id]">): Promise<Metadata> {
  const { trip } = await loadTrip((await params).id);
  return { title: { default: trip.name, template: `%s, ${trip.name} | TripLedger` } };
}

export default async function TripLayout({ children, params }: LayoutProps<"/trip/[id]">) {
  const { id } = await params;
  const { trip, destinations, isOwner } = await loadTrip(id);
  const user = await requireUser(`/trip/${id}`);
  return (
    <>
      <RefreshOnFocus />
      <TopBar userName={user.name} />
      <div className="mx-auto w-full max-w-[1080px] px-4 pb-28 md:pb-16">
        <header className="sign px-6 py-6 sm:px-8 sm:py-7">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-3xl [overflow-wrap:anywhere] sm:text-4xl">{trip.name}</h1>
              <p className="mt-1 text-sign-text">
                {formatRange(trip.startDate, trip.endDate)}, {tripPhase(trip.startDate, trip.endDate, today()).toLowerCase()}
              </p>
            </div>
            {isOwner && (
              <Link href={`/trip/${id}/pengaturan`} className="btn btn-icon relative -mr-2 -mt-1 shrink-0 hover:bg-sign-deep" aria-label="Pengaturan trip">
                <Settings aria-hidden size={24} />
              </Link>
            )}
          </div>
          {destinations.length > 0 && (
            <ol aria-label="Rute" className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-lg font-bold">
              {destinations.map((stop, i) => (
                <Fragment key={stop.id}>
                  {i > 0 && <ChevronRight aria-hidden role="presentation" size={22} strokeWidth={3.5} className="text-signal" />}
                  <li className="[overflow-wrap:anywhere]">{stop.name}</li>
                </Fragment>
              ))}
            </ol>
          )}
        </header>
        <div className="mt-3">
          <TripNav tripId={id} />
        </div>
        <main className="pt-6">{children}</main>
      </div>
    </>
  );
}
