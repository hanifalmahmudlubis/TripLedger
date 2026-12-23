import type { Metadata } from "next";
import { createTripAction } from "../actions";
import { TopBar } from "@/components/top-bar";
import { TripForm } from "@/components/trip-form";
import { requireUser } from "@/server/auth";

export const metadata: Metadata = { title: "Buat trip" };

export default async function NewTripPage() {
  const user = await requireUser("/trip/baru");
  return (
    <>
      <TopBar userName={user.name} />
      <main className="mx-auto w-full max-w-2xl px-4 pb-16 pt-4">
        <h1 className="mb-6 text-3xl">Buat trip</h1>
        <div className="rounded-2xl bg-surface p-5 sm:p-8">
          <TripForm action={createTripAction} submit="Buat trip" />
        </div>
      </main>
    </>
  );
}
