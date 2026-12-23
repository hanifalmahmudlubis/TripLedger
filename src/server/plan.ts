import { and, asc, eq, max } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db";
import { destinations, itineraryItems } from "@/db/schema";
import { lockTrip, requireMember } from "./access";
import { NotFoundError } from "./errors";
import { day, id, isUuid, name, optionalDay, optionalText, optionalTime, parse } from "./validation";

const destinationInput = z
  .object({ id: id.optional(), name: name("Nama destinasi"), arriveOn: optionalDay("Tanggal tiba"), leaveOn: optionalDay("Tanggal pergi") })
  .refine((v) => !v.arriveOn || !v.leaveOn || v.leaveOn >= v.arriveOn, "Tanggal pergi tidak boleh sebelum tanggal tiba.");

export async function saveDestination(db: Db, userId: string, tripId: string, input: z.input<typeof destinationInput>): Promise<string> {
  await requireMember(db, userId, tripId);
  const { id: existing, ...data } = parse(destinationInput, input);
  if (existing) {
    const rows = await db.update(destinations).set(data).where(and(eq(destinations.id, existing), eq(destinations.tripId, tripId))).returning({ id: destinations.id });
    if (!rows.length) throw new NotFoundError("Destinasi");
    return existing;
  }
  return db.transaction(async (tx) => {
    await lockTrip(tx, tripId);
    const [last] = await tx.select({ position: max(destinations.position) }).from(destinations).where(eq(destinations.tripId, tripId));
    const [row] = await tx.insert(destinations).values({ ...data, tripId, position: (last?.position ?? -1) + 1 }).returning({ id: destinations.id });
    return row!.id;
  });
}

export async function moveDestination(db: Db, userId: string, tripId: string, destinationId: string, direction: "up" | "down"): Promise<void> {
  await requireMember(db, userId, tripId);
  await db.transaction(async (tx) => {
    await lockTrip(tx, tripId);
    const rows = await tx.select().from(destinations).where(eq(destinations.tripId, tripId)).orderBy(asc(destinations.position));
    const from = rows.findIndex((r) => r.id === destinationId);
    if (from < 0) throw new NotFoundError("Destinasi");
    const other = rows[from + (direction === "up" ? -1 : 1)];
    if (!other) return;
    await tx.update(destinations).set({ position: other.position }).where(eq(destinations.id, rows[from]!.id));
    await tx.update(destinations).set({ position: rows[from]!.position }).where(eq(destinations.id, other.id));
  });
}

export async function deleteDestination(db: Db, userId: string, tripId: string, destinationId: string): Promise<void> {
  await requireMember(db, userId, tripId);
  if (!isUuid(destinationId)) throw new NotFoundError("Destinasi");
  await db.delete(destinations).where(and(eq(destinations.id, destinationId), eq(destinations.tripId, tripId)));
}

const itemInput = z
  .object({
    id: id.optional(),
    day: day("Tanggal kegiatan"),
    title: name("Nama kegiatan", 120),
    startTime: optionalTime("Jam mulai"),
    endTime: optionalTime("Jam selesai"),
    location: optionalText("Lokasi"),
    notes: optionalText("Catatan", 1000),
  })
  .refine((v) => !v.startTime || !v.endTime || v.endTime >= v.startTime, "Jam selesai tidak boleh sebelum jam mulai.");

export async function saveItem(db: Db, userId: string, tripId: string, input: z.input<typeof itemInput>): Promise<string> {
  await requireMember(db, userId, tripId);
  const { id: existing, ...data } = parse(itemInput, input);
  const rows = existing
    ? await db.update(itineraryItems).set(data).where(and(eq(itineraryItems.id, existing), eq(itineraryItems.tripId, tripId))).returning({ id: itineraryItems.id })
    : await db.insert(itineraryItems).values({ ...data, tripId }).returning({ id: itineraryItems.id });
  if (!rows.length) throw new NotFoundError("Kegiatan");
  return rows[0]!.id;
}

export async function deleteItem(db: Db, userId: string, tripId: string, itemId: string): Promise<void> {
  await requireMember(db, userId, tripId);
  if (!isUuid(itemId)) throw new NotFoundError("Kegiatan");
  await db.delete(itineraryItems).where(and(eq(itineraryItems.id, itemId), eq(itineraryItems.tripId, tripId)));
}
