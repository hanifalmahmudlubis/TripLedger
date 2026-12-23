import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { safePath } from "@/domain/safe-path";
import { currentUser } from "@/server/auth";

export const metadata: Metadata = { title: "Buat akun" };

export default async function Page({ searchParams }: PageProps<"/daftar">) {
  const returnTo = safePath((await searchParams).ke);
  if (await currentUser()) redirect(returnTo);
  return (
    <>
      <h1 className="mb-6 text-3xl">Buat akun TripLedger</h1>
      <AuthForm mode="daftar" returnTo={returnTo} />
      <p className="mt-6">
        Sudah punya akun?{" "}
        <Link className="link" href={`/masuk?ke=${encodeURIComponent(returnTo)}`}>
          Masuk
        </Link>
      </p>
    </>
  );
}
