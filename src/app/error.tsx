"use client";

export default function ErrorPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col items-start justify-center gap-4 px-5">
      <h1 className="text-3xl">Halaman ini gagal dimuat</h1>
      <p>Catatan yang sudah tersimpan tetap aman. Coba muat lagi.</p>
      <button type="button" className="btn btn-signal" onClick={() => location.reload()}>
        Muat lagi
      </button>
    </main>
  );
}
