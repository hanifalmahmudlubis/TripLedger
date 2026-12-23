import { Pencil, Plus } from "lucide-react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { addGuestAction, removeParticipantAction, renameParticipantAction, rotateInviteAction } from "@/app/trip/actions";
import { ActionForm, Hidden, SubmitButton } from "@/components/action-form";
import { CopyButton } from "@/components/copy-button";
import { DeleteSheet } from "@/components/delete-sheet";
import { TextField } from "@/components/fields";
import { PageHead } from "@/components/page-head";
import { Sheet } from "@/components/sheet";
import { loadTrip } from "@/lib/load-trip";

export const metadata: Metadata = { title: "Peserta" };

async function origin() {
  if (process.env.BETTER_AUTH_URL) return new URL(process.env.BETTER_AUTH_URL).origin;
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
}

export default async function ParticipantsPage({ params }: PageProps<"/trip/[id]/peserta">) {
  const { id } = await params;
  const view = await loadTrip(id);
  const invite = `${await origin()}/undangan/${view.trip.inviteToken}`;
  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.4fr_1fr]">
      <section className="min-w-0">
        <PageHead title="Peserta">
          <Sheet trigger={<><Plus aria-hidden size={20} /> Tambah tanpa akun</>} title="Tambah peserta tanpa akun">
            <ActionForm action={addGuestAction.bind(null, id)} className="grid gap-4">
              <TextField label="Nama peserta" name="name" maxLength={40} hint="Cocok untuk anak atau orang tua. Ia bisa mengambil nama ini nanti lewat link undangan." />
              <SubmitButton className="btn btn-signal justify-self-start">Tambah peserta</SubmitButton>
            </ActionForm>
          </Sheet>
        </PageHead>
        <ul className="divide-y divide-line rounded-2xl bg-surface">
          {view.participants.map((p) => (
            <li key={p.id} className="flex items-center gap-3 py-2 pl-5 pr-2">
              <div className="min-w-0 flex-1 py-1 [overflow-wrap:anywhere]">
                <p className="font-bold">
                  {p.name}
                  {p.isMe && <span className="font-normal text-muted"> (kamu)</span>}
                </p>
                <p className="text-sm text-muted">{p.isOwner ? "Penyelenggara" : p.hasAccount ? "Peserta" : "Tanpa akun"}</p>
              </div>
              {(view.isOwner || p.isMe || !p.hasAccount) && (
                <Sheet trigger={<Pencil aria-hidden size={18} />} triggerLabel={`Ubah ${p.name}`} triggerClass="btn btn-icon text-muted hover:bg-sign-soft" title={`Ubah ${p.name}`}>
                  <ActionForm action={renameParticipantAction.bind(null, id)} className="grid gap-4">
                    <Hidden values={{ id: p.id }} />
                    <TextField label="Nama di trip ini" name="name" maxLength={40} defaultValue={p.name} />
                    <SubmitButton className="btn btn-signal justify-self-start">Simpan nama</SubmitButton>
                  </ActionForm>
                  {view.isOwner && !p.isOwner && (
                    <div className="mt-6 border-t border-line pt-4">
                      <DeleteSheet action={removeParticipantAction.bind(null, id)} id={p.id} title={`Keluarkan ${p.name}?`} confirm="Keluarkan peserta" trigger="Keluarkan dari trip" triggerClass="btn px-0 text-debt underline">
                        {p.name} tidak bisa lagi membuka trip ini. Peserta yang punya catatan uang tidak dapat dikeluarkan.
                      </DeleteSheet>
                    </div>
                  )}
                </Sheet>
              )}
            </li>
          ))}
        </ul>
      </section>
      <section>
        <PageHead title="Undang teman" />
        <div className="rounded-2xl bg-surface p-5">
          <p className="mb-3">Kirim link ini ke grup. Siapa pun yang memegangnya dapat bergabung dan melihat seluruh isi trip.</p>
          <p className="mb-3 rounded-lg bg-road px-3 py-2 text-sm [overflow-wrap:anywhere]">{invite}</p>
          <div className="flex flex-wrap gap-2">
            <CopyButton text={invite} label="Salin link undangan" className="btn btn-signal" />
            {view.isOwner && (
              <DeleteSheet action={rotateInviteAction.bind(null, id)} id="link" title="Ganti link undangan?" confirm="Ganti link" trigger="Ganti link" triggerClass="btn px-3 underline">
                Link lama langsung mati. Peserta yang sudah bergabung tidak terpengaruh.
              </DeleteSheet>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
