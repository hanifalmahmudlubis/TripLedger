/** Kesalahan yang pesannya boleh ditampilkan ke pengguna. */
export class AppError extends Error {}

/** Dipakai juga untuk trip milik orang lain, supaya keberadaannya tidak bocor. */
export class NotFoundError extends AppError {
  constructor(what = "Trip") {
    super(`${what} tidak ditemukan.`);
  }
}
