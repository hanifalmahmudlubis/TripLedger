import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { deleteTripAction, updateTripAction } from "@/app/trip/actions";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { TextField } from "@/components/fields";
import { PageHead } from "@/components/page-head";
import { TripForm } from "@/components/trip-form";
import { loadTrip } from "@/lib/load-trip";

export const metadata: Metadata = { title: "Pengaturan" };

export default async function SettingsPage({ params }: PageProps<"/trip/[id]/pengaturan">) {
  const { id } = await params;
  const { trip, isOwner } = await loadTrip(id);
  if (!isOwner) notFound();
  return (
    <div className="mx-auto grid max-w-2xl gap-10">
      <section>
        <PageHead title="Pengaturan trip" />
        <div className="rounded-2xl bg-surface p-5 sm:p-6">
          <TripForm action={updateTripAction.bind(null, id)} trip={trip} submit="Simpan perubahan" />
        </div>
      </section>
      <section>
        <PageHead title="Hapus trip" />
        <div className="rounded-2xl bg-surface p-5 sm:p-6">
          <p className="mb-4">Itinerary, reservasi, pengeluaran, dan riwayat pelunasan semua peserta ikut terhapus dan tidak dapat dikembalikan.</p>
          <ActionForm action={deleteTripAction.bind(null, id)} className="grid gap-4">
            <TextField label={`Ketik "${trip.name}" untuk menghapus`} name="confirm" />
            <SubmitButton busy="Memproses…" className="btn btn-debt justify-self-start">
              Hapus trip
            </SubmitButton>
          </ActionForm>
        </div>
      </section>
    </div>
  );
}
