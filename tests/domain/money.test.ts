import { describe, expect, test } from "vitest";
import { convert, formatMoney, parseMoney, parsePercent, parseRate } from "@/domain/money";

describe("parseMoney", () => {
  test.each([
    ["1250000", "IDR", 1250000],
    ["1.250.000", "IDR", 1250000],
    ["Rp 1.250.000", "IDR", 1250000],
    ["1,250,000", "IDR", 1250000],
    ["12,50", "USD", 1250],
    ["12.50", "USD", 1250],
    ["12.5", "USD", 1250],
    ["1.234,56", "USD", 123456],
    ["1,234.56", "USD", 123456],
    ["1.500", "USD", 150000],
    ["0", "IDR", 0],
  ])("%s (%s) menjadi %i", (text, currency, expected) => {
    expect(parseMoney(text, currency)).toBe(expected);
  });

  test.each([["", "IDR"], ["abc", "IDR"], ["-5000", "IDR"], ["12,50", "IDR"], ["1.2.3", "IDR"], ["99999999999999999", "IDR"]])(
    "menolak %j (%s)",
    (text, currency) => {
      expect(parseMoney(text, currency)).toBeNull();
    },
  );
});

describe("formatMoney", () => {
  test("rupiah tanpa desimal", () => expect(formatMoney(1250000, "IDR")).toBe("Rp1.250.000"));
  test("negatif", () => expect(formatMoney(-5000, "IDR")).toBe("-Rp5.000"));
  test("dolar dua desimal", () => expect(formatMoney(123456, "USD")).toBe("US$1.234,56"));
});

describe("convert", () => {
  test("dolar ke rupiah", () => expect(convert(1250, "USD", "IDR", "16250")).toBe(203125));
  test("kurs berdesimal dibulatkan ke terdekat", () => expect(convert(1000, "JPY", "IDR", "104.3456")).toBe(104346));
  test("rupiah ke dolar", () => expect(convert(1000000, "IDR", "USD", "0.0000615")).toBe(6150));
  test("mata uang sama tidak berubah", () => expect(convert(999, "IDR", "IDR", "1")).toBe(999));
  test.each(["0", "", "abc", "-1", "1.12345678901"])("menolak kurs %j", (rate) => {
    expect(() => convert(100, "USD", "IDR", rate)).toThrow(/Kurs/);
  });
});

describe("parseRate", () => {
  test.each([
    ["16250", "16250"],
    ["16.250", "16250"],
    ["16.250,75", "16250.75"],
    ["16,250.75", "16250.75"],
    ["104,35", "104.35"],
    ["104.35", "104.35"],
    ["0.615", "0.615"],
    ["0,0000615", "0.0000615"],
  ])("%s menjadi %s", (text, rate) => expect(parseRate(text)).toBe(rate));
  test.each(["", "abc", "1.2.3", "-5"])("menolak %j", (text) => expect(parseRate(text)).toBeNull());
});

test("parsePercent menyimpan dua angka desimal sebagai bilangan bulat", () => {
  expect(["50", "33,33", "33.3", " 100% "].map(parsePercent)).toEqual([5000, 3333, 3330, 10000]);
  expect(["", "abc", "1,234"].map(parsePercent)).toEqual([null, null, null]);
});
