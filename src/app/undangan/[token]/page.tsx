import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Logo } from "@/components/logo";
import { getDb } from "@/db";
import { formatRange } from "@/domain/dates";
import { currentUser } from "@/server/auth";
import { getInvite } from "@/server/participants";
import { joinTripAction } from "@/app/trip/actions";

export const metadata: Metadata = { title: "Undangan trip", robots: { index: false } };

export default async function InvitePage({ params }: PageProps<"/undangan/[token]">) {
  const { token } = await params;
  const [invite, user] = await Promise.all([getInvite(await getDb(), token), currentUser()]);
  const back = encodeURIComponent(`/undangan/${token}`);
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-4 py-6">
      <Link href="/" className="inline-flex min-h-11 items-center self-start">
        <Logo />
      </Link>
      <div className="my-auto grid gap-4">
        {!invite ? (
          <div className="rounded-2xl bg-surface p-6 sm:p-8">
            <h1 className="text-2xl">Undangan ini sudah tidak berlaku</h1>
            <p className="mt-2">Minta link terbaru dari orang yang mengundangmu.</p>
          </div>
        ) : (
          <>
            <div className="sign px-7 py-7">
              <h1 className="text-3xl [overflow-wrap:anywhere]">{invite.tripName}</h1>
              <p className="mt-2 text-lg text-sign-text">{formatRange(invite.startDate, invite.endDate)}</p>
            </div>
            <div className="rounded-2xl bg-surface p-6">
              {!user ? (
                <>
                  <p className="mb-4">Kamu diundang ke trip ini. Masuk dulu untuk bergabung.</p>
                  <div className="flex flex-wrap gap-3">
                    <Link href={`/daftar?ke=${back}`} className="btn btn-signal">
                      Buat akun
                    </Link>
                    <Link href={`/masuk?ke=${back}`} className="btn btn-plain">
                      Masuk
                    </Link>
                  </div>
                </>
              ) : (
                <ActionForm action={joinTripAction.bind(null, token)} className="grid gap-4">
                  {invite.guests.length > 0 && (
                    <fieldset className="grid gap-1">
                      <legend className="mb-2 font-semibold">Namamu sudah ada di daftar?</legend>
                      {[...invite.guests.map((g) => [g.id, `Saya adalah ${g.name}`] as const), ["baru", "Belum ada, saya peserta baru"] as const].map(([value, label]) => (
                        <label key={value} className="flex min-h-11 cursor-pointer items-center gap-3">
                          <input type="radio" name="guest" value={value} defaultChecked={value === "baru"} className="size-5 accent-sign" />
                          {label}
                        </label>
                      ))}
                    </fieldset>
                  )}
                  <SubmitButton className="btn btn-signal justify-self-start">Gabung ke trip</SubmitButton>
                </ActionForm>
              )}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
