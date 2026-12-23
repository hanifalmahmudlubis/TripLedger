/** Hanya alamat di dalam aplikasi ini; mencegah halaman masuk dipakai untuk mengalihkan ke situs lain. */
export function safePath(value: unknown, fallback = "/trip"): string {
  if (typeof value !== "string" || !/^\/(?![/\\])/.test(value) || /[\u0000-\u001f\\]/.test(value)) return fallback;
  return value;
}
