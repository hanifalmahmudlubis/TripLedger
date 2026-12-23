# TripLedger

Aplikasi web untuk merencanakan perjalanan sendiri atau rombongan, lalu menghitung otomatis **siapa membayar apa dan siapa berutang kepada siapa** dengan jumlah transfer paling sedikit.

- Trip, destinasi, dan itinerary per hari
- Peserta dengan akun sendiri lewat link undangan, atau peserta tanpa akun
- Catatan reservasi hotel dan transportasi
- Anggaran per kategori: terpakai, komitmen, sisa
- Pengeluaran bersama: beberapa pembayar, bagi rata/nominal/persen/porsi, mata uang asing
- Saldo yang bisa ditelusuri, pelunasan, dan ringkasan untuk grup chat

## Menjalankan

Butuh Node.js 22 atau lebih baru. Database tidak perlu dipasang; saat pengembangan aplikasi memakai PGlite.

```bash
npm install
npm run seed   # opsional: data contoh
npm run dev
```

Buka http://localhost:3000. Akun contoh: `sari@contoh.test` atau `bimo@contoh.test`, kata sandi `liburan-lombok`.

Pemasangan produksi ada di [docs/09-PEMASANGAN.md](docs/09-PEMASANGAN.md). Rancangan lengkap ada di folder [docs](docs), dimulai dari [brainstorming](docs/00-BRAINSTORMING.md). Cara hitungnya dijelaskan di [docs/06-PEMBAGIAN-BIAYA.md](docs/06-PEMBAGIAN-BIAYA.md).
