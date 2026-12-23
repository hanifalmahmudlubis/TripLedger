import { and, eq } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db";
import { expensePayers, expenses, expenseSplits, reservations } from "@/db/schema";
import { CATEGORIES, SPLIT_METHODS } from "@/domain/constants";
import { SplitError, splitExpense } from "@/domain/split";
import { lockTrip, requireMember, requireParticipants } from "./access";
import { AppError, NotFoundError } from "./errors";
import { amount, currency, day, id, isUuid, name, parse } from "./validation";

const share = z.number().int().min(0, "Nominal dan bagian tidak boleh negatif.").max(Number.MAX_SAFE_INTEGER);

const expenseInput = z.object({
  id: id.optional(),
  title: name("Nama pengeluaran", 120),
  category: z.enum(CATEGORIES, "Pilih kategori."),
  spentOn: day("Tanggal"),
  amount,
  currency,
  rate: z.string().max(24),
  method: z.enum(SPLIT_METHODS, "Pilih cara bagi."),
  payers: z.array(z.object({ participantId: id, amount: share })).max(200),
  splits: z.array(z.object({ participantId: id, weight: share })).max(200),
  reservationId: id.nullish().transform((v) => v ?? null),
});
export type ExpenseInput = z.input<typeof expenseInput>;

async function requireEditable(db: Db, userId: string, tripId: string, isOwner: boolean, expenseId: string) {
  if (!isUuid(expenseId)) throw new NotFoundError("Pengeluaran");
  const [row] = await db.select().from(expenses).where(and(eq(expenses.id, expenseId), eq(expenses.tripId, tripId)));
  if (!row) throw new NotFoundError("Pengeluaran");
  if (!isOwner && row.createdBy !== userId) throw new AppError("Hanya pencatat atau penyelenggara yang dapat mengubah pengeluaran ini.");
}

export async function saveExpense(db: Db, userId: string, tripId: string, input: ExpenseInput): Promise<string> {
  const { isOwner } = await requireMember(db, userId, tripId);
  const data = parse(expenseInput, input);

  return db.transaction(async (tx) => {
    const trip = await lockTrip(tx, tripId);
    if (data.id) await requireEditable(tx, userId, tripId, isOwner, data.id);
    await requireParticipants(tx, tripId, [...data.payers, ...data.splits].map((p) => p.participantId));
    if (data.reservationId) await requireFreeReservation(tx, tripId, data.reservationId, data.id);

    // Hasil hitungan dari browser tidak pernah dipercaya; semuanya dihitung ulang di sini.
    const rate = data.currency === trip.baseCurrency ? "1" : data.rate;
    let result;
    try {
      result = splitExpense({ ...data, rate, baseCurrency: trip.baseCurrency });
    } catch (error) {
      if (error instanceof SplitError) throw new AppError(error.message);
      throw error;
    }

    const values = {
      title: data.title,
      category: data.category,
      spentOn: data.spentOn,
      amount: data.amount,
      currency: data.currency,
      rate,
      amountBase: result.amountBase,
      splitMethod: data.method,
      reservationId: data.reservationId,
    };
    let expenseId = data.id;
    if (expenseId) {
      await tx.update(expenses).set(values).where(eq(expenses.id, expenseId));
      await tx.delete(expensePayers).where(eq(expensePayers.expenseId, expenseId));
      await tx.delete(expenseSplits).where(eq(expenseSplits.expenseId, expenseId));
    } else {
      const [row] = await tx.insert(expenses).values({ ...values, tripId, createdBy: userId }).returning({ id: expenses.id });
      expenseId = row!.id;
    }
    await tx.insert(expensePayers).values(result.payers.map((p) => ({ ...p, expenseId })));
    await tx.insert(expenseSplits).values(result.splits.map((s) => ({ ...s, expenseId })));
    return expenseId;
  });
}

async function requireFreeReservation(db: Db, tripId: string, reservationId: string, expenseId?: string) {
  const [reservation] = await db.select().from(reservations).where(and(eq(reservations.id, reservationId), eq(reservations.tripId, tripId)));
  if (!reservation) throw new NotFoundError("Reservasi");
  const [linked] = await db.select({ id: expenses.id }).from(expenses).where(eq(expenses.reservationId, reservationId));
  if (linked && linked.id !== expenseId) throw new AppError("Biaya reservasi ini sudah dicatat sebagai pengeluaran.");
}

export async function deleteExpense(db: Db, userId: string, tripId: string, expenseId: string): Promise<void> {
  const { isOwner } = await requireMember(db, userId, tripId);
  await requireEditable(db, userId, tripId, isOwner, expenseId);
  await db.delete(expenses).where(eq(expenses.id, expenseId));
}
