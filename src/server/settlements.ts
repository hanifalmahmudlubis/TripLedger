import { and, eq } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db";
import { settlements } from "@/db/schema";
import { lockTrip, requireMember, requireParticipants } from "./access";
import { AppError, NotFoundError } from "./errors";
import { amount, day, id, isUuid, parse } from "./validation";

const settlementInput = z
  .object({ fromId: id, toId: id, amount, paidOn: day("Tanggal bayar") })
  .refine((v) => v.fromId !== v.toId, "Pembayar dan penerima harus berbeda.");

export async function recordSettlement(db: Db, userId: string, tripId: string, input: z.input<typeof settlementInput>): Promise<string> {
  const { participant, isOwner } = await requireMember(db, userId, tripId);
  const data = parse(settlementInput, input);
  if (!isOwner && participant.id !== data.fromId && participant.id !== data.toId) {
    throw new AppError("Hanya pembayar, penerima, atau penyelenggara yang dapat mencatat pelunasan ini.");
  }
  return db.transaction(async (tx) => {
    await lockTrip(tx, tripId);
    await requireParticipants(tx, tripId, [data.fromId, data.toId]);
    const [row] = await tx.insert(settlements).values({ ...data, tripId, createdBy: userId }).returning({ id: settlements.id });
    return row!.id;
  });
}

export async function deleteSettlement(db: Db, userId: string, tripId: string, settlementId: string): Promise<void> {
  const { participant, isOwner } = await requireMember(db, userId, tripId);
  if (!isUuid(settlementId)) throw new NotFoundError("Pelunasan");
  const [row] = await db.select().from(settlements).where(and(eq(settlements.id, settlementId), eq(settlements.tripId, tripId)));
  if (!row) throw new NotFoundError("Pelunasan");
  if (!isOwner && row.createdBy !== userId && ![row.fromId, row.toId].includes(participant.id)) {
    throw new AppError("Hanya pembayar, penerima, pencatat, atau penyelenggara yang dapat membatalkan pelunasan ini.");
  }
  await db.delete(settlements).where(eq(settlements.id, row.id));
}
