import { z } from "zod";
import { isDay } from "@/domain/dates";
import { CURRENCIES, MAX_AMOUNT } from "@/domain/money";
import { AppError } from "./errors";

export function parse<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (!result.success) throw new AppError(result.error.issues[0]?.message ?? "Isian tidak valid.");
  return result.data;
}

export const isUuid = (value: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);

export const id = z.string().refine(isUuid, "Data yang dipilih tidak dikenal.");
export const name = (label: string, max = 80) =>
  z.string(`${label} wajib diisi.`).trim().min(1, `${label} wajib diisi.`).max(max, `${label} maksimum ${max} karakter.`);
export const optionalText = (label: string, max = 200) =>
  z.string().trim().max(max, `${label} maksimum ${max} karakter.`).nullish().transform((v) => v || null);
export const day = (label: string) => z.string(`${label} wajib diisi.`).refine(isDay, `${label} wajib diisi.`);
export const optionalDay = (label: string) =>
  z.string().refine((v) => v === "" || isDay(v), `${label} tidak valid.`).nullish().transform((v) => v || null);
export const optionalTime = (label: string) =>
  z.string().refine((v) => v === "" || /^([01]\d|2[0-3]):[0-5]\d$/.test(v), `${label} tidak valid.`).nullish().transform((v) => v || null);
export const currency = z.string().refine((v) => Object.hasOwn(CURRENCIES, v), "Pilih mata uang.");
export const amount = z.number("Isi nominal lebih dari nol.").int().min(1, "Isi nominal lebih dari nol.").max(MAX_AMOUNT, "Nominal terlalu besar.");
