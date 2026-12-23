# Arsitektur

## Teknologi

Next.js (App Router) dan TypeScript, Tailwind CSS 4, Drizzle ORM, PostgreSQL atau PGlite, Better Auth, Zod, Vitest.

## Lapisan

```
src/app          layar dan server action (tipis)
   |
src/server       layanan: izin, transaksi, kueri
   |                      |
src/domain       hitungan murni     src/db   skema dan koneksi
```

| Bagian | Tugas | Larangan |
|---|---|---|
| `src/domain` | Uang, pembagian, saldo, penyederhanaan utang, format | Tanpa database, jaringan, atau jam |
| `src/db` | Skema Drizzle, migrasi, koneksi | Tanpa aturan bisnis |
| `src/server` | Memeriksa izin, validasi Zod, menyimpan dalam transaksi | Tanpa React |
| `src/app` | Menampilkan, memanggil layanan | Tanpa kueri database langsung |

`src/domain` dipakai server untuk angka resmi dan browser untuk pratinjau, jadi keduanya tidak mungkin berbeda.

## Aturan utama

1. Browser tidak pernah mengirim hasil hitungan. Server menghitung ulang dari nominal dan bobot.
2. Setiap layanan trip dimulai dengan `requireMember`. Bukan anggota mendapat "tidak ditemukan", bukan "dilarang", supaya keberadaan trip tidak bocor.
3. Saldo tidak disimpan. Saldo dihitung dari pengeluaran dan pelunasan setiap kali dibaca.
4. Semua perubahan pengeluaran berlangsung dalam satu transaksi.

## Koneksi database

`DATABASE_URL` terisi: PostgreSQL. Kosong: PGlite di folder `.data/`. Pada produksi `DATABASE_URL` wajib ada; aplikasi menolak berjalan tanpanya.

## Kesegaran data

Halaman trip menyegarkan diri saat tab kembali aktif. Pembaruan seketika tidak diperlukan untuk versi 1.
