import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { safePath } from "@/domain/safe-path";
import { currentUser } from "@/server/auth";

export const metadata: Metadata = { title: "Masuk" };

export default async function Page({ searchParams }: PageProps<"/masuk">) {
  const returnTo = safePath((await searchParams).ke);
  if (await currentUser()) redirect(returnTo);
  return (
    <>
      <h1 className="mb-6 text-3xl">Masuk ke TripLedger</h1>
      <AuthForm mode="masuk" returnTo={returnTo} />
      <p className="mt-6">
        Belum punya akun?{" "}
        <Link className="link" href={`/daftar?ke=${encodeURIComponent(returnTo)}`}>
          Buat akun
        </Link>
      </p>
    </>
  );
}
