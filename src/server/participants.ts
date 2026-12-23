import { and, asc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db";
import { expensePayers, expenseSplits, participants, settlements, trips } from "@/db/schema";
import { lockTrip, requireMember, requireOwner } from "./access";
import { AppError, NotFoundError } from "./errors";
import { newInviteToken } from "./trips";
import { id as idSchema, isUuid, name, parse } from "./validation";

const nameInput = z.object({ name: name("Nama peserta", 40) });
const sameName = (a: string, b: string) => a.localeCompare(b, "id", { sensitivity: "accent" }) === 0;

async function assertNameFree(db: Db, tripId: string, wanted: string, exceptId?: string) {
  const rows = await db.select().from(participants).where(eq(participants.tripId, tripId));
  if (rows.some((p) => p.id !== exceptId && sameName(p.name, wanted))) {
    throw new AppError(`Nama "${wanted}" sudah dipakai. Tambahkan pembeda supaya utangnya tidak tertukar.`);
  }
}

async function findParticipant(db: Db, tripId: string, participantId: string) {
  if (!isUuid(participantId)) throw new NotFoundError("Peserta");
  const [row] = await db.select().from(participants).where(and(eq(participants.id, participantId), eq(participants.tripId, tripId)));
  if (!row) throw new NotFoundError("Peserta");
  return row;
}

export async function addGuest(db: Db, userId: string, tripId: string, input: { name: string }): Promise<string> {
  await requireMember(db, userId, tripId);
  const data = parse(nameInput, input);
  return db.transaction(async (tx) => {
    await lockTrip(tx, tripId);
    await assertNameFree(tx, tripId, data.name);
    const [row] = await tx.insert(participants).values({ tripId, name: data.name }).returning({ id: participants.id });
    return row!.id;
  });
}

export async function renameParticipant(db: Db, userId: string, tripId: string, participantId: string, input: { name: string }): Promise<void> {
  const { isOwner } = await requireMember(db, userId, tripId);
  const data = parse(nameInput, input);
  await db.transaction(async (tx) => {
    await lockTrip(tx, tripId);
    const target = await findParticipant(tx, tripId, participantId);
    if (!isOwner && target.userId && target.userId !== userId) {
      throw new AppError("Kamu hanya dapat mengganti nama sendiri atau nama peserta tanpa akun.");
    }
    await assertNameFree(tx, tripId, data.name, target.id);
    await tx.update(participants).set({ name: data.name }).where(eq(participants.id, target.id));
  });
}

export async function removeParticipant(db: Db, userId: string, tripId: string, participantId: string): Promise<void> {
  await requireOwner(db, userId, tripId);
  await db.transaction(async (tx) => {
    const trip = await lockTrip(tx, tripId);
    const target = await findParticipant(tx, tripId, participantId);
    if (target.userId === trip.ownerId) throw new AppError("Penyelenggara tidak dapat dihapus dari tripnya sendiri.");
    const used =
      (await tx.$count(expensePayers, eq(expensePayers.participantId, target.id))) +
      (await tx.$count(expenseSplits, eq(expenseSplits.participantId, target.id))) +
      (await tx.$count(settlements, eq(settlements.fromId, target.id))) +
      (await tx.$count(settlements, eq(settlements.toId, target.id)));
    if (used) throw new AppError(`${target.name} punya catatan uang di trip ini. Keluarkan dulu dari pengeluaran dan pelunasannya.`);
    await tx.delete(participants).where(eq(participants.id, target.id));
  });
}

export async function rotateInvite(db: Db, userId: string, tripId: string): Promise<void> {
  await requireOwner(db, userId, tripId);
  await db.update(trips).set({ inviteToken: newInviteToken() }).where(eq(trips.id, tripId));
}

export async function getInvite(db: Db, token: string) {
  const [trip] = await db.select().from(trips).where(eq(trips.inviteToken, token));
  if (!trip) return null;
  const guests = await db
    .select({ id: participants.id, name: participants.name })
    .from(participants)
    .where(and(eq(participants.tripId, trip.id), isNull(participants.userId)))
    .orderBy(asc(participants.createdAt));
  return { tripId: trip.id, tripName: trip.name, startDate: trip.startDate, endDate: trip.endDate, guests };
}

/** Bergabung lewat undangan. `guestId` berarti "saya adalah peserta tanpa akun ini". */
export async function joinTrip(db: Db, user: { id: string; name: string }, token: string, guestId: string | null): Promise<string> {
  const guest = guestId === null ? null : parse(idSchema, guestId);
  return db.transaction(async (tx) => {
    const [trip] = await tx.select().from(trips).where(eq(trips.inviteToken, token)).for("update");
    if (!trip) throw new NotFoundError("Undangan");
    const people = await tx.select().from(participants).where(eq(participants.tripId, trip.id));
    if (people.some((p) => p.userId === user.id)) return trip.id;

    if (guest) {
      const claimed = await tx
        .update(participants)
        .set({ userId: user.id })
        .where(and(eq(participants.id, guest), eq(participants.tripId, trip.id), isNull(participants.userId)))
        .returning({ id: participants.id });
      if (!claimed.length) throw new AppError("Nama itu sudah diambil orang lain. Pilih nama lain atau bergabung sebagai peserta baru.");
      return trip.id;
    }

    const base = user.name.trim().slice(0, 36) || "Peserta";
    let label = base;
    for (let n = 2; people.some((p) => sameName(p.name, label)); n++) label = `${base} (${n})`;
    await tx.insert(participants).values({ tripId: trip.id, userId: user.id, name: label });
    return trip.id;
  });
}
