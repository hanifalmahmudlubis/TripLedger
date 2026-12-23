# Pengujian

`npm test` menjalankan 127 uji: mesin hitung (`tests/domain`) dan layanan dengan izinnya di atas PGlite (`tests/server`).

Penyederhanaan utang dibandingkan dengan pencarian menyeluruh pada 300 kasus acak. Seluruh baris tabel "bukan anggota" dan "khusus penyelenggara" diuji.

Belum otomatis: uji antarmuka di browser dan uji di atas server PostgreSQL sungguhan.
