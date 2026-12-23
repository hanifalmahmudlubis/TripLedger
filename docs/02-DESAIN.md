# Desain

## Gagasan

Utang punya arah, sama seperti jalan. TripLedger meminjam bahasa **rambu penunjuk arah**: panel biru dengan garis tepi putih, huruf tebal yang terbaca sambil bergerak, dan panah yang berarti "ke sana".

Rambu dipakai di dua tempat saja: kepala halaman trip (rute destinasi) dan daftar transfer (siapa ke siapa). Bagian lain dibiarkan tenang.

## Sumber keputusan

Hasil pencarian UI/UX Pro Max dan penyesuaiannya:

| Rekomendasi alat | Dipakai? | Alasan |
|---|---|---|
| Expense Splitter: Flat Design, tanpa bayangan dan gradasi | Ya | Rambu memang datar; ringan di ponsel |
| Hijau untuk piutang, merah untuk utang | Ya | Dipertahankan khusus untuk saldo |
| Hijau `#059669` sebagai warna utama | Tidak | Tombol hijau akan terbaca sebagai "uang masuk"; warna utama diganti biru rambu |
| Font Inter | Tidak | Diganti Overpass, turunan huruf rambu jalan raya, agar punya karakter |
| Bullet chart untuk target per kategori | Ya | Dipakai di halaman Anggaran, selalu disertai angka |
| Ringkasan galat yang dapat difokus, isian tidak hilang saat gagal | Ya | Berlaku untuk semua formulir |

## Warna

| Token | Hex | Pemakaian | Kontras |
|---|---|---|---|
| `sign` | `#0B4F8A` | Rambu, tautan, navigasi aktif | putih di atasnya 8,4 |
| `signal` | `#FFC629` | Satu aksi utama per layar | tinta di atasnya 10,4 |
| `ink` | `#13212E` | Teks | 14,5 di atas latar |
| `muted` | `#51616F` | Teks pendukung | 5,7 di atas latar |
| `road` | `#EEF2F5` | Latar halaman | |
| `surface` | `#FFFFFF` | Area isi | |
| `credit` | `#04724D` | Akan menerima | 6,0 di atas putih |
| `debt` | `#B3261E` | Harus membayar, galat | 6,5 di atas putih |
| `line` / `field` | `#D5DDE4` / `#7C8B98` | Pemisah / tepi isian | tepi isian 3,5 |

Warna saldo selalu ditemani kata ("menerima", "membayar") dan tanda plus atau minus.

## Tipografi

Satu keluarga: **Overpass** (dilayani sendiri, bukan dari CDN). 800 untuk judul dan nominal besar, 600 untuk label, 400 untuk isi. Ukuran isi 16 px. Semua nominal memakai angka selebar sama dan rata kanan. Tidak ada label huruf besar semua.

## Tata letak

Rata kiri. Ponsel lebih dulu; lebar isi maksimum 1080 px.

```
Ponsel                          Desktop
+---------------------------+   +------------------------------------------------+
| [rambu biru]              |   | [rambu biru] Liburan Lombok      12-16 Jan     |
|  Liburan Lombok           |   |  Mataram ——> Senggigi ——> Gili Trawangan       |
|  Mataram -> Gili          |   +------------------------------------------------+
+---------------------------+   | Ringkasan Itinerary Reservasi Pengeluaran ...  |
| Kamu akan menerima        |   +------------------------------+-----------------+
| +Rp450.000                |   | isi utama                    | konteks         |
| ...                       |   |                              |                 |
+---------------------------+   +------------------------------+-----------------+
| 5 menu bawah              |
+---------------------------+
```

Menu bawah ponsel: Ringkasan, Itinerary, Pengeluaran, Saldo, Lainnya (Reservasi, Anggaran, Peserta). Desktop menampilkan ketujuhnya.

Kartu tidak dipakai sebagai kebiasaan. Daftar memakai baris dengan garis pemisah; kotak hanya untuk formulir dan rambu.

### Rambu transfer

```
+-----------------------------------------------+
| Bimo  ————————————————>  Sari      Rp325.000  |
|                              [Tandai lunas]   |
+-----------------------------------------------+
```

## Gerak

Satu gerak bermakna: ketika daftar transfer tampil atau berubah, garis panah tergambar dari pembayar ke penerima (400 ms). Transisi lain 150 ms. Semuanya mati bila `prefers-reduced-motion` aktif.

## Kata-kata

- Tombol menyebut hasilnya: "Simpan pengeluaran", "Tandai lunas".
- Galat menyebut perbaikannya: "Total bagian masih kurang Rp20.000 dari nominal."
- Layar kosong mengajak bertindak: "Belum ada pengeluaran. Catat yang pertama supaya saldo mulai dihitung."

## Daftar periksa

- Target sentuh minimal 44 px, fokus papan ketik terlihat, ikon Lucide tanpa emoji.
- Label isian selalu terlihat; `inputmode` sesuai jenis data.
- Diperiksa pada lebar 375, 768, dan 1280 px.
