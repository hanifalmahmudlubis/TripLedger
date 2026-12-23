# Pembagian Biaya

Dokumen acuan untuk `src/domain`. Bila aturan berubah, ubah dokumen dan ujinya dalam commit yang sama.

## 1. Membagi satu nominal

`allocate(total, weights)` membagi bilangan bulat menurut bobot:

1. Setiap orang mendapat `floor(total * bobot / jumlahBobot)`.
2. Sisa dibagikan satu per satu kepada pecahan terbesar; bila seri, yang lebih dulu di daftar.

Hasilnya selalu berjumlah tepat `total`. Contoh: Rp100.000 dibagi tiga menjadi 33.334, 33.333, 33.333.

| Cara bagi | Bobot | Syarat |
|---|---|---|
| Rata | 1 untuk tiap orang yang ikut | Minimal satu orang |
| Nominal | Nominal tiap orang | Jumlah = nominal pengeluaran |
| Persen | Persen x 100 | Jumlah = 100% |
| Porsi | Bilangan bulat, mis. 2 untuk pasangan | Jumlah lebih dari 0 |

## 2. Mata uang asing

`amountBase = bulatkan(nominal x kurs)`. Kurs berarti "1 unit mata uang asing = sekian mata uang dasar", maksimum 10 angka desimal, dihitung dengan `BigInt`. Pembayar dan bagian kemudian dialokasikan dari `amountBase` memakai nominal aslinya sebagai bobot, sehingga pembulatan kurs tidak menimbulkan selisih.

## 3. Saldo

```
saldo = dibayar - bagian + pelunasan dikirim - pelunasan diterima
```

Positif berarti akan menerima, negatif berarti harus membayar. Jumlah saldo semua peserta selalu nol.

## 4. Transfer paling sedikit

Bila `n` orang bersaldo tidak nol dapat dipecah menjadi `k` kelompok yang masing-masing berjumlah nol, transfer yang dibutuhkan adalah `n - k`. Jadi tujuannya mencari `k` terbesar.

Pasangan yang saling meniadakan dicocokkan lebih dulu; langkah ini tidak pernah menambah transfer. Untuk sisanya:

- **Sampai 14 orang:** dicari pasti dengan pemrograman dinamis atas himpunan bagian.
- **Lebih dari 14 orang:** diselesaikan rakus (pengutang terbesar ke penerima terbesar). Hasilnya paling banyak `n - 1` transfer.

Contoh saat cara rakus kalah. Saldo (ribu rupiah): A +4, B +3, C +2, D -5, E -4.

| Cara | Transfer | Jumlah |
|---|---|---|
| Rakus | D ke A 4, E ke B 3, D ke C 1, E ke C 1 | 4 |
| TripLedger | E ke A 4, D ke B 3, D ke C 2 | **3** |

TripLedger menemukan dua kelompok yang berjumlah nol: {A, E} dan {B, C, D}.

## 5. Utang asli

Untuk setiap pengeluaran, selisih (dibayar - bagian) tiap orang diselesaikan di dalam pengeluaran itu saja. Hasil dari semua pengeluaran dan pelunasan dijumlahkan per pasangan, lalu utang dua arah saling dikurangkan. Tampilan ini menjawab "kenapa saya berutang ke dia?".

Ringkas dan utang asli selalu menghasilkan saldo akhir yang sama untuk setiap orang.

## Yang dijamin uji

- Jumlah hasil `allocate` = total, untuk masukan acak.
- Jumlah saldo = 0.
- Menjalankan semua transfer membuat semua saldo nol.
- Jumlah transfer tidak pernah melebihi `n - 1` dan sama dengan hasil pencarian menyeluruh pada kasus kecil.
