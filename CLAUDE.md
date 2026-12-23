# TripLedger

Baca `docs/03-ARSITEKTUR.md` sebelum mengubah struktur dan `docs/06-PEMBAGIAN-BIAYA.md` sebelum mengubah hitungan. Bila aturan hitung berubah, ubah dokumen dan ujinya dalam commit yang sama.

- `src/domain` tetap murni: tanpa database, jaringan, atau jam.
- Setiap layanan trip dimulai dengan `requireMember`; bukan anggota mendapat "tidak ditemukan".
- Uang selalu bilangan bulat satuan terkecil. Saldo dihitung, tidak disimpan.
- Teks antarmuka Bahasa Indonesia, nama kode Bahasa Inggris. Hijau dan merah khusus saldo dan galat.
- Pesan commit berupa kalimat biasa, tanpa awalan `feat:` atau `fix:`.
- Sebelum selesai: `npm run typecheck && npm test && npm run build`.
