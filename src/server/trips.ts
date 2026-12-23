import { randomBytes } from "node:crypto";
import { count, desc, eq } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db";
import { expenses, participants, reservations, budgets, settlements, trips } from "@/db/schema";
import { dayCount } from "@/domain/dates";
import { lockTrip, requireOwner } from "./access";
import { AppError } from "./errors";
import { currency, day, name, parse } from "./validation";

export const newInviteToken = () => randomBytes(24).toString("base64url");

const tripInput = z
  .object({ name: name("Nama trip"), startDate: day("Tanggal mulai"), endDate: day("Tanggal selesai"), baseCurrency: currency })
  .refine((v) => v.endDate >= v.startDate, "Tanggal selesai tidak boleh sebelum tanggal mulai.")
  .refine((v) => dayCount(v.startDate, v.endDate) <= 366, "Trip maksimum 366 hari.");
export type TripInput = z.input<typeof tripInput>;

export async function createTrip(db: Db, owner: { id: string; name: string }, input: TripInput): Promise<string> {
  const data = parse(tripInput, input);
  return db.transaction(async (tx) => {
    const [trip] = await tx.insert(trips).values({ ...data, ownerId: owner.id, inviteToken: newInviteToken() }).returning({ id: trips.id });
    await tx.insert(participants).values({ tripId: trip!.id, userId: owner.id, name: owner.name.trim().slice(0, 40) || "Peserta" });
    return trip!.id;
  });
}

export async function updateTrip(db: Db, userId: string, tripId: string, input: TripInput): Promise<void> {
  await requireOwner(db, userId, tripId);
  const data = parse(tripInput, input);
  await db.transaction(async (tx) => {
    const trip = await lockTrip(tx, tripId);
    if (trip.baseCurrency !== data.baseCurrency && (await hasMoney(tx, tripId))) {
      throw new AppError("Mata uang tidak dapat diganti karena trip ini sudah punya catatan uang.");
    }
    await tx.update(trips).set(data).where(eq(trips.id, tripId));
  });
}

/** Semua nominal yang tersimpan dalam mata uang dasar, termasuk biaya reservasi dan anggaran. */
async function hasMoney(db: Db, tripId: string): Promise<boolean> {
  for (const table of [expenses, settlements, budgets, reservations]) {
    const [row] = await db.select({ n: count() }).from(table).where(eq(table.tripId, tripId));
    if (row!.n > 0) return true;
  }
  return false;
}

export async function deleteTrip(db: Db, userId: string, tripId: string, confirmName: string): Promise<void> {
  const { trip } = await requireOwner(db, userId, tripId);
  if (confirmName.trim() !== trip.name) throw new AppError("Nama trip yang diketik belum sama.");
  await db.delete(trips).where(eq(trips.id, tripId));
}

export async function listTrips(db: Db, userId: string) {
  return db
    .select({ id: trips.id, name: trips.name, startDate: trips.startDate, endDate: trips.endDate, people: db.$count(participants, eq(participants.tripId, trips.id)) })
    .from(trips)
    .innerJoin(participants, eq(participants.tripId, trips.id))
    .where(eq(participants.userId, userId))
    .orderBy(desc(trips.startDate));
}
