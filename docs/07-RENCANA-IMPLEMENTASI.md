# Rencana Implementasi TripLedger

> Untuk pelaksana: kerjakan tugas berurutan dengan pola uji gagal, tulis kode, uji lulus, commit.

**Tujuan:** aplikasi web untuk merencanakan perjalanan dan menghitung otomatis siapa berutang kepada siapa.

**Arsitektur:** hitungan murni di `src/domain`, izin dan transaksi di `src/server`, layar di `src/app`. Saldo selalu dihitung dari catatan, tidak disimpan.

**Teknologi:** Next.js, TypeScript, Tailwind CSS 4, Drizzle, PostgreSQL/PGlite, Better Auth, Zod, Vitest.

**Spesifikasi:** `docs/00` sampai `docs/06`.

## Batasan umum

- Uang berupa bilangan bulat satuan terkecil; tidak ada `number` pecahan yang disimpan.
- Teks antarmuka Bahasa Indonesia, nama kode Bahasa Inggris.
- Warna hanya dari token di `docs/02-DESAIN.md`; hijau dan merah khusus saldo dan galat.
- Bukan anggota trip selalu mendapat "tidak ditemukan".
- Pesan commit kalimat biasa tanpa awalan `feat:`.

## Kasus yang paling mungkin menggigit pengguna

1. Nominal diketik `1.250.000`, `1250000`, atau `Rp 1.250.000`: ketiganya sama. (Tugas 1)
2. ID peserta dari trip lain dikirim sebagai pembayar atau penerima: ditolak. (Tugas 3)
3. Dua orang mengklaim nama tamu yang sama: hanya satu berhasil. (Tugas 3)
4. Tanggal trip dipendekkan: kegiatan di luar rentang tetap terlihat. (Tugas 4)
5. Biaya reservasi dicatat sebagai pengeluaran dua kali: yang kedua ditolak. (Tugas 3)

## Tugas 1: Mesin hitung

**Berkas:** `src/domain/{money,split,balance,settle,budget,dates,summary}.ts`, `tests/domain/*.test.ts`

**Menghasilkan:**

```ts
parseMoney(text: string, currency: string): number | null
formatMoney(minor: number, currency: string): string
convert(amount: number, from: string, to: string, rate: string): number
allocate(total: number, weights: number[]): number[]
splitExpense(input: SplitInput): SplitResult            // melempar SplitError
computeBalances(ids: string[], expenses: LedgerExpense[], settlements: LedgerSettlement[]): Balance[]
directDebts(expenses, settlements): Transfer[]          // Transfer = { from, to, amount }
minimizeTransfers(nets: { id: string; net: number }[]): Transfer[]
summarizeBudget(limits, expenses, reservations): BudgetRow[]
```

- [x] Uji `allocate(100000, [1,1,1])` = `[33334, 33333, 33333]`; 500 masukan acak berjumlah tepat.
- [x] Uji `minimizeTransfers` untuk saldo 4, 3, 2, -5, -4 menghasilkan 3 transfer; 300 kasus acak sama dengan pencarian menyeluruh; 30 orang selesai di bawah 1 detik.
- [x] Uji utang asli dan ringkas memberi saldo akhir sama.
- [x] Tulis kode sampai `npm test` lulus, lalu commit.

## Tugas 2: Skema dan akun

**Berkas:** `src/db/{schema,index}.ts`, `drizzle/`, `src/server/auth.ts`, `src/app/api/auth/[...all]/route.ts`, `scripts/{migrate,seed}.ts`

**Menghasilkan:** `getDb(): Promise<Db>`, `createTestDb(): Promise<Db>`, `requireUser(): Promise<User>`.

- [x] Uji migrasi berjalan di PGlite dan `CHECK` menolak nominal nol.
- [x] Tulis skema sesuai `docs/04-DATABASE.md`, buat migrasi, commit.

## Tugas 3: Layanan

**Berkas:** `src/server/{access,trips,participants,plan,reservations,budgets,expenses,settlements,overview}.ts`, `tests/server/*.test.ts`

**Menghasilkan:** fungsi `(db, userId, tripId, input)` yang melempar `AppError(message)`; `getTripOverview(db, userId, tripId)` untuk semua layar trip.

- [x] Uji setiap baris tabel izin di `docs/05-ALUR-DAN-IZIN.md`.
- [x] Uji kasus 2, 3, dan 5 di atas.
- [x] Uji alur utuh: 3 orang, 4 pengeluaran, pelunasan, saldo nol.
- [x] Tulis layanan sampai lulus, commit.

## Tugas 4: Layar

**Berkas:** `src/app/**`, `src/components/**`

- [x] Halaman depan, masuk, daftar, undangan, daftar trip, trip baru.
- [x] Kerangka trip: rambu rute, navigasi atas dan bawah.
- [x] Ringkasan, Itinerary, Reservasi, Pengeluaran, Anggaran, Saldo, Peserta, pengaturan trip.
- [x] Uji `groupByDay` tetap menampilkan kegiatan di luar rentang (kasus 4).
- [x] `npm run typecheck && npm test && npm run build` lulus, commit.

## Tugas 5: Pemeriksaan dan rilis

- [x] Jalankan alur utama di browser dengan dua akun pada lebar 375 dan 1280 px.
- [x] Lengkapi `README.md`, `docs/08` sampai `11`, dan `CLAUDE.md` sesuai keadaan nyata.
- [x] Buat repo publik `TripLedger`, push, jalankan graphify (`graphify-out/` tidak ikut di-commit).
