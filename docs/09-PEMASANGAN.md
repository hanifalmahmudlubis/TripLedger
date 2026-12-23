# Pemasangan

## Produksi

1. Siapkan PostgreSQL (mis. Neon atau Supabase).
2. Isi variabel sesuai `.env.example`: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`.
3. Jalankan `npm ci`, `npm run db:migrate`, `npm run build`, lalu `npm start`.

Pembatas percobaan login disimpan di memori tiap proses. Pada hosting tanpa server tetap, batas itu tidak berlaku antarproses.

## Lokal

Tanpa `DATABASE_URL`, data tersimpan di `.data/pglite`. PGlite hanya melayani satu proses, jadi hentikan `npm run dev` sebelum `npm run seed`.
