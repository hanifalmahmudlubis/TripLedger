# Brainstorming

Status: disetujui 23 Desember 2026.

## Masalah

Rencana perjalanan rombongan biasanya tersebar: tanggal di grup chat, kode booking di email satu orang, dan catatan uang di kepala masing-masing. Setelah pulang, seseorang harus menghitung ulang siapa menalangi apa, dan hasilnya sering diperdebatkan.

TripLedger menyatukan rencana dan catatan uang, lalu menjawab satu pertanyaan: **siapa harus membayar siapa, berapa, dan dari mana angkanya?**

## Untuk siapa

- **Rombongan** 2 sampai 30 orang: teman, keluarga, rekan kerja. Setiap orang punya akun dan mencatat dari ponselnya sendiri.
- **Pelancong sendiri** yang butuh itinerary, reservasi, dan anggaran. Bagian utang tidak ditampilkan bila pesertanya satu.

## Temuan yang menentukan rancangan

1. **Total yang benar belum cukup; orang harus percaya.** Setiap angka utang harus bisa dibuka sampai ke pengeluaran asalnya.
2. **Jumlah transfer lebih mengganggu daripada nominalnya.** Lima orang dengan dua puluh pengeluaran bisa selesai dengan paling banyak empat transfer.
3. **Tidak semua orang mau membuat akun.** Orang tua atau anak tetap ikut dibagi biaya. Peserta tanpa akun harus bisa dicatat, lalu ditautkan ke akun belakangan.
4. **Pembulatan memicu selisih.** Rp100.000 dibagi tiga tidak habis. Uang disimpan sebagai bilangan bulat dan sisa rupiah dibagikan dengan aturan tetap.

## Pendekatan yang dipertimbangkan

| Pilihan | Kelebihan | Kekurangan |
|---|---|---|
| **Next.js + PostgreSQL, akun per peserta (dipilih)** | Semua peserta melihat saldo yang sama dari perangkat masing-masing; satu kerangka untuk layar dan server | Butuh hosting dan database |
| React tanpa server, satu pencatat | Cepat jadi, hosting gratis | Data hanya ada di satu browser |
| Laravel + MySQL | Berjalan di XAMPP; login sudah matang | Logika hitung tidak bisa dipakai ulang di browser untuk pratinjau pembagian |

## Keputusan pengguna

- Semua peserta memakai akun sendiri; Next.js + PostgreSQL.
- Repo GitHub publik bernama `TripLedger`.
- Desain memakai UI/UX Pro Max; proyek dipetakan dengan graphify.

## Keputusan yang diambil saat merancang

| Keputusan | Alasan |
|---|---|
| PGlite saat pengembangan, PostgreSQL saat produksi | PGlite adalah PostgreSQL yang berjalan di dalam Node, jadi proyek langsung jalan tanpa memasang database |
| Satu mata uang dasar per trip, kurs diisi manual | Hasil tidak berubah diam-diam karena kurs harian |
| Pelunasan dicatat, bukan dibayar lewat aplikasi | Menangani uang sungguhan membawa kewajiban hukum yang tidak dibutuhkan di sini |
| Reservasi dicatat, bukan dipesan | Orang sudah memesan di Traveloka, tiket.com, atau langsung ke hotel |
| Antarmuka Bahasa Indonesia, kode Bahasa Inggris | Pengguna lokal; kode tetap lazim dibaca pengembang |

## Yang akan membuat proyek ini gagal

- Jumlah saldo semua peserta tidak nol.
- Orang luar bisa membaca trip yang bukan miliknya.
- Mencatat makan siang butuh lebih dari setengah menit.
- Angka utang muncul tanpa penjelasan.
