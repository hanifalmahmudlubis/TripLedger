import { and, eq } from "drizzle-orm";
import type { Db } from "@/db";
import { participants, trips } from "@/db/schema";
import { AppError, NotFoundError } from "./errors";
import { isUuid } from "./validation";

/** Pintu masuk setiap layanan trip. Bukan anggota diperlakukan seolah trip tidak ada. */
export async function requireMember(db: Db, userId: string, tripId: string) {
  if (!isUuid(tripId)) throw new NotFoundError();
  const [row] = await db
    .select({ trip: trips, participant: participants })
    .from(participants)
    .innerJoin(trips, eq(trips.id, participants.tripId))
    .where(and(eq(participants.tripId, tripId), eq(participants.userId, userId)));
  if (!row) throw new NotFoundError();
  return { ...row, isOwner: row.trip.ownerId === userId };
}

export async function requireOwner(db: Db, userId: string, tripId: string) {
  const member = await requireMember(db, userId, tripId);
  if (!member.isOwner) throw new AppError("Hanya penyelenggara yang dapat melakukan ini.");
  return member;
}

/** Mengunci baris trip supaya perubahan yang saling memengaruhi berjalan bergantian. */
export async function lockTrip(db: Db, tripId: string) {
  const [trip] = await db.select().from(trips).where(eq(trips.id, tripId)).for("update");
  if (!trip) throw new NotFoundError();
  return trip;
}

export async function requireParticipants(db: Db, tripId: string, ids: string[]) {
  const rows = await db.select({ id: participants.id }).from(participants).where(eq(participants.tripId, tripId));
  const known = new Set(rows.map((r) => r.id));
  if (!ids.every((id) => known.has(id))) throw new AppError("Ada orang yang bukan peserta trip ini. Muat ulang halaman lalu coba lagi.");
}
