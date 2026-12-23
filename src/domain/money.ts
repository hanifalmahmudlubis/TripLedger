/** Uang selalu bilangan bulat dalam satuan terkecil mata uangnya. */

type Currency = { symbol: string; digits: number; label: string };

export const CURRENCIES: Record<string, Currency> = {
  IDR: { symbol: "Rp", digits: 0, label: "Rupiah" },
  SGD: { symbol: "S$", digits: 2, label: "Dolar Singapura" },
  MYR: { symbol: "RM", digits: 2, label: "Ringgit Malaysia" },
  THB: { symbol: "฿", digits: 2, label: "Baht Thailand" },
  VND: { symbol: "₫", digits: 0, label: "Dong Vietnam" },
  JPY: { symbol: "¥", digits: 0, label: "Yen Jepang" },
  KRW: { symbol: "₩", digits: 0, label: "Won Korea" },
  CNY: { symbol: "CN¥", digits: 2, label: "Yuan Tiongkok" },
  SAR: { symbol: "SR", digits: 2, label: "Riyal Saudi" },
  USD: { symbol: "US$", digits: 2, label: "Dolar Amerika" },
  EUR: { symbol: "€", digits: 2, label: "Euro" },
  GBP: { symbol: "£", digits: 2, label: "Pound Inggris" },
  AUD: { symbol: "A$", digits: 2, label: "Dolar Australia" },
};

/** Batas satu catatan, supaya penjumlahan ribuan catatan tetap aman sebagai bilangan bulat. */
export const MAX_AMOUNT = 10_000_000_000_000;

export function currencyDigits(code: string): number {
  const currency = CURRENCIES[code];
  if (!currency) throw new Error(`Mata uang ${code} tidak dikenal.`);
  return currency.digits;
}

const PLAIN = /^\d+$/;
const GROUPED = /^\d{1,3}(?:\.\d{3})+$|^\d{1,3}(?:,\d{3})+$/;

/** Membaca nominal yang diketik orang. Titik dan koma sama-sama diterima sebagai pemisah ribuan atau desimal. */
export function parseMoney(text: string, currency: string): number | null {
  const digits = currencyDigits(currency);
  const clean = text.replace(/^\s*(?:Rp|[^\d\s.,-]+)\.?/i, "").replace(/\s/g, "");

  let whole = clean;
  let fraction = "";
  const decimal = digits > 0 ? /^(.*)([.,])(\d{1,2})$/.exec(clean) : null;
  if (decimal && !decimal[1]!.includes(decimal[2]!)) {
    whole = decimal[1]!;
    fraction = decimal[3]!;
  }
  if (!PLAIN.test(whole) && !GROUPED.test(whole)) return null;

  const value = Number(whole.replace(/[.,]/g, "") + fraction.padEnd(digits, "0"));
  return value <= MAX_AMOUNT ? value : null;
}

/** Angka tanpa simbol, cocok sebagai isi awal kolom nominal. */
export function formatAmount(minor: number, currency: string): string {
  const digits = currencyDigits(currency);
  const text = String(Math.abs(minor)).padStart(digits + 1, "0");
  const whole = text.slice(0, text.length - digits).replace(/\B(?=(\d{3})+$)/g, ".");
  return digits ? `${whole},${text.slice(-digits)}` : whole;
}

export function formatMoney(minor: number, currency: string): string {
  return `${minor < 0 ? "-" : ""}${CURRENCIES[currency]?.symbol ?? currency}${formatAmount(minor, currency)}`;
}

/** Nominal asing ke mata uang dasar. Kurs: 1 unit `from` = `rate` unit `to`. */
export function convert(amount: number, from: string, to: string, rate: string): number {
  if (from === to) return amount;
  const match = /^(\d{1,9})(?:\.(\d{1,10}))?$/.exec(rate.trim());
  const decimals = match?.[2] ?? "";
  const scaled = match ? BigInt(match[1]! + decimals) : 0n;
  if (scaled === 0n) throw new Error("Kurs harus berupa angka lebih dari nol, maksimum 10 angka desimal.");
  const numerator = BigInt(amount) * scaled * 10n ** BigInt(currencyDigits(to));
  const denominator = 10n ** BigInt(decimals.length + currencyDigits(from));
  return Number((numerator * 2n + denominator) / (denominator * 2n));
}

/** Membaca kurs yang diketik, mis. "16.250" atau "104,35", menjadi teks berdesimal titik. */
export function parseRate(text: string): string | null {
  const clean = text.replace(/\s/g, "");
  // "16.250" adalah enam belas ribu; "0.615" jelas pecahan.
  if (/^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(clean)) return clean.replace(/\./g, "").replace(",", ".");
  if (/^[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(clean)) return clean.replace(/,/g, "");
  if (/^\d+([.,]\d+)?$/.test(clean)) return clean.replace(",", ".");
  return null;
}

/** "33,33" menjadi 3333, supaya jumlah 100% bisa diperiksa tanpa pecahan. */
export function parsePercent(text: string): number | null {
  const match = /^(\d{1,3})(?:[.,](\d{1,2}))?%?$/.exec(text.replace(/\s/g, ""));
  return match ? Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0")) : null;
}
