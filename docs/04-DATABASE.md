# Database

Uang disimpan sebagai bilangan bulat dalam satuan terkecil mata uangnya (rupiah: 1, dolar: sen). Tanggal kalender disimpan sebagai `date` tanpa zona waktu.

| Tabel | Isi penting |
|---|---|
| `user`, `session`, `account`, `verification` | Dikelola Better Auth |
| `trips` | nama, `start_date`, `end_date`, `base_currency`, `owner_id`, `invite_token` (unik) |
| `participants` | `trip_id`, `user_id` (boleh kosong), nama. Unik: (`trip_id`, `user_id`) |
| `destinations` | `trip_id`, nama, `arrive_on`, `leave_on`, `position` |
| `itinerary_items` | `trip_id`, `day`, `start_time`, `end_time`, judul, lokasi, catatan |
| `reservations` | `trip_id`, jenis, nama, penyedia, kode, `start_day`, `start_time`, `end_day`, `end_time` (jam setempat), asal, tujuan, `cost` (mata uang dasar), status |
| `budgets` | `trip_id`, kategori, `amount`. Kunci utama: (`trip_id`, kategori) |
| `expenses` | `trip_id`, judul, kategori, `spent_on`, `amount`, `currency`, `rate`, `amount_base`, `split_method`, `reservation_id` (unik, boleh kosong), `created_by` |
| `expense_payers` | `expense_id`, `participant_id`, `amount`, `amount_base` |
| `expense_splits` | `expense_id`, `participant_id`, `weight`, `amount_base` |
| `settlements` | `trip_id`, `from_id`, `to_id`, `amount`, `paid_on`, `created_by` |

## Penjaga konsistensi

- Menghapus trip menghapus seluruh isinya (`cascade`).
- `expense_payers`, `expense_splits`, dan `settlements` memakai `no action` ke peserta: peserta bercatatan uang tidak dapat terhapus sendiri, tetapi ikut terhapus bersama tripnya.
- `CHECK`: nominal lebih dari nol, `from_id` berbeda dari `to_id`, tanggal selesai tidak mendahului tanggal mulai.
- Untuk setiap pengeluaran: jumlah `expense_payers.amount_base` = jumlah `expense_splits.amount_base` = `expenses.amount_base`.
