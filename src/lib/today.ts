/** Tanggal hari ini di Indonesia (WIB), berbentuk "YYYY-MM-DD". */
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
