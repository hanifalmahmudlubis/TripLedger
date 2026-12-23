import { and, eq } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db";
import { reservations } from "@/db/schema";
import { RESERVATION_KINDS, RESERVATION_STATUSES } from "@/domain/constants";
import { lockTrip, requireMember } from "./access";
import { NotFoundError } from "./errors";
import { amount, day, id, isUuid, name, optionalDay, optionalText, optionalTime, parse } from "./validation";

const reservationInput = z
  .object({
    id: id.optional(),
    kind: z.enum(RESERVATION_KINDS, "Pilih jenis reservasi."),
    name: name("Nama reservasi", 120),
    provider: optionalText("Penyedia"),
    code: optionalText("Kode booking", 60),
    startDay: day("Tanggal mulai"),
    startTime: optionalTime("Jam mulai"),
    endDay: optionalDay("Tanggal selesai"),
    endTime: optionalTime("Jam selesai"),
    origin: optionalText("Asal"),
    destination: optionalText("Tujuan"),
    cost: amount.nullish().transform((v) => v ?? null),
    status: z.enum(RESERVATION_STATUSES, "Pilih status reservasi."),
    notes: optionalText("Catatan", 1000),
  })
  .refine(
    (v) => !v.endDay || `${v.endDay} ${v.endTime ?? "99"}` >= `${v.startDay} ${v.startTime ?? ""}`,
    "Waktu selesai tidak boleh sebelum waktu mulai.",
  );

export async function saveReservation(db: Db, userId: string, tripId: string, input: z.input<typeof reservationInput>): Promise<string> {
  await requireMember(db, userId, tripId);
  const { id: existing, ...data } = parse(reservationInput, input);
  return db.transaction(async (tx) => {
    // Kunci ini mencegah mata uang dasar berganti saat biaya sedang disimpan.
    await lockTrip(tx, tripId);
    const rows = existing
      ? await tx.update(reservations).set(data).where(and(eq(reservations.id, existing), eq(reservations.tripId, tripId))).returning({ id: reservations.id })
      : await tx.insert(reservations).values({ ...data, tripId }).returning({ id: reservations.id });
    if (!rows.length) throw new NotFoundError("Reservasi");
    return rows[0]!.id;
  });
}

/** Pengeluaran yang tertaut tetap ada; hanya tautannya yang lepas. */
export async function deleteReservation(db: Db, userId: string, tripId: string, reservationId: string): Promise<void> {
  await requireMember(db, userId, tripId);
  if (!isUuid(reservationId)) throw new NotFoundError("Reservasi");
  await db.delete(reservations).where(and(eq(reservations.id, reservationId), eq(reservations.tripId, tripId)));
}
