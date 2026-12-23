# Alur dan Izin

## Peran

| Tindakan | Peserta | Penyelenggara |
|---|---|---|
| Melihat isi trip | Ya | Ya |
| Mengubah itinerary, destinasi, reservasi, anggaran | Ya | Ya |
| Menambah peserta tanpa akun, menyalin link undangan | Ya | Ya |
| Mencatat pengeluaran | Ya | Ya |
| Mengubah atau menghapus pengeluaran | Miliknya | Semua |
| Mencatat pelunasan | Bila ia pembayar atau penerima | Semua |
| Membatalkan pelunasan | Bila ia pembayar, penerima, atau pencatat | Semua |
| Menghapus peserta, mengganti link undangan | Tidak | Ya |
| Mengubah atau menghapus trip | Tidak | Ya |

## Undangan

1. Peserta membagikan `/undangan/<token>`.
2. Penerima masuk atau mendaftar, lalu kembali ke halaman undangan.
3. Ia memilih namanya dari peserta tanpa akun, atau bergabung sebagai peserta baru.
4. Bila sudah menjadi peserta, ia langsung diarahkan ke trip.

Sebelum masuk, halaman undangan hanya menampilkan nama trip dan tanggalnya. Token terdiri dari 32 karakter acak.

## Mencatat pengeluaran

1. Isi judul dan nominal. Nilai awal: saya yang membayar, dibagi rata ke semua, tanggal hari ini.
2. Bila perlu, ubah pembayar, cara bagi, peserta yang ikut, atau mata uang.
3. Pratinjau menunjukkan bagian tiap orang memakai mesin yang sama dengan server.
4. Server memvalidasi, menghitung ulang, dan menyimpan.

## Melunasi

1. Buka Saldo; transfer yang melibatkan saya berada paling atas.
2. "Tandai lunas" membuka konfirmasi dengan nominal yang bisa diubah untuk pembayaran sebagian.
3. Saldo dihitung ulang. Pelunasan muncul di riwayat dan dapat dibatalkan.
