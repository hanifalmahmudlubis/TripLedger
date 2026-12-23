import Link from "next/link";
import { LiveLedger } from "@/components/live-ledger";
import { Logo } from "@/components/logo";
import { currentUser } from "@/server/auth";

const FEATURES = [
  ["Rute dan itinerary", "Susun destinasi dan kegiatan per hari. Hotel dan tiket masuk sendiri ke harinya."],
  ["Reservasi di satu tempat", "Kode booking semua orang mudah dicari, tanpa menggulir grup chat."],
  ["Anggaran yang jujur", "Biaya yang sudah dipesan ikut dihitung sebelum uangnya keluar."],
  ["Bagi biaya sesuai kenyataan", "Rata, nominal, persen, atau porsi. Yang tidak ikut makan tidak ikut membayar."],
  ["Mata uang asing", "Catat dalam ringgit atau yen dengan kurs yang kamu pakai. Saldonya tetap satu mata uang."],
  ["Semua angka bisa dibuka", "Setiap utang bisa ditelusuri sampai ke pengeluaran asalnya."],
];

export default async function HomePage() {
  const user = await currentUser();
  return (
    <>
      <header className="mx-auto flex max-w-[1160px] items-center justify-between px-5 py-4">
        <Logo />
        <Link href={user ? "/trip" : "/masuk"} className="btn btn-plain">
          {user ? "Buka trip saya" : "Masuk"}
        </Link>
      </header>
      <main className="mx-auto max-w-[1160px] px-5 pb-20">
        <section className="grid items-center gap-10 py-8 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:py-16">
          <div>
            <h1 className="text-[2.6rem] sm:text-6xl">Pulang dari liburan tanpa ribut soal utang</h1>
            <p className="mt-5 max-w-[34rem] text-lg sm:text-xl">Rencanakan perjalanan bersama dan catat siapa membayar apa. TripLedger menghitung siapa harus membayar siapa, dengan transfer paling sedikit.</p>
            <Link href={user ? "/trip" : "/daftar"} className="btn btn-signal mt-7 min-h-13 px-6 text-lg">
              {user ? "Buka trip saya" : "Buat trip pertama"}
            </Link>
          </div>
          <LiveLedger />
        </section>
        <section className="border-t border-line pt-10">
          <h2 className="mb-6 text-3xl">Dari berangkat sampai lunas</h2>
          <dl className="grid gap-x-12 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(([title, text]) => (
              <div key={title}>
                <dt className="text-lg font-bold">{title}</dt>
                <dd className="mt-1 text-muted">{text}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
    </>
  );
}
