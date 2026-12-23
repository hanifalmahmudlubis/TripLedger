import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col items-start justify-center gap-4 px-5">
      <h1 className="text-3xl">Halaman ini tidak ditemukan</h1>
      <p>Alamatnya mungkin salah, atau kamu bukan peserta trip ini. Minta link undangan bila seharusnya kamu ikut.</p>
      <Link href="/trip" className="btn btn-signal">
        Buka trip saya
      </Link>
    </main>
  );
}
