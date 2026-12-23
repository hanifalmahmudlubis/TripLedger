import { asc, desc, eq, inArray } from "drizzle-orm";
import type { Db } from "@/db";
import { budgets, destinations, expensePayers, expenses, expenseSplits, itineraryItems, participants, reservations, settlements } from "@/db/schema";
import { computeBalances, directDebts } from "@/domain/balance";
import { summarizeBudget } from "@/domain/budget";
import { minimizeTransfers } from "@/domain/settle";
import { requireMember } from "./access";

/** Satu bacaan untuk semua layar trip. Saldo dihitung di sini, tidak pernah disimpan. */
export function getTrip(db: Db, userId: string, tripId: string) {
  // Satu potret database: tanpa ini, perubahan di tengah pembacaan bisa membuat jumlah saldo tidak nol.
  return db.transaction((tx) => readTrip(tx, userId, tripId), { isolationLevel: "repeatable read", accessMode: "read only" });
}

async function readTrip(db: Db, userId: string, tripId: string) {
  const { trip, participant: me, isOwner } = await requireMember(db, userId, tripId);
  const ofTrip = eq(expenses.tripId, tripId);
  const expenseIds = db.select({ id: expenses.id }).from(expenses).where(ofTrip);

  const [people, stops, items, bookings, limits, spent, payers, splits, paid] = await Promise.all([
    db.select().from(participants).where(eq(participants.tripId, tripId)).orderBy(asc(participants.createdAt), asc(participants.id)),
    db.select().from(destinations).where(eq(destinations.tripId, tripId)).orderBy(asc(destinations.position)),
    db.select().from(itineraryItems).where(eq(itineraryItems.tripId, tripId)).orderBy(asc(itineraryItems.createdAt)),
    db.select().from(reservations).where(eq(reservations.tripId, tripId)).orderBy(asc(reservations.startDay), asc(reservations.startTime)),
    db.select().from(budgets).where(eq(budgets.tripId, tripId)),
    db.select().from(expenses).where(ofTrip).orderBy(desc(expenses.spentOn), desc(expenses.createdAt)),
    db.select().from(expensePayers).where(inArray(expensePayers.expenseId, expenseIds)),
    db.select().from(expenseSplits).where(inArray(expenseSplits.expenseId, expenseIds)),
    db.select().from(settlements).where(eq(settlements.tripId, tripId)).orderBy(desc(settlements.paidOn), desc(settlements.createdAt)),
  ]);

  const payersOf = Map.groupBy(payers, (p) => p.expenseId);
  const splitsOf = Map.groupBy(splits, (s) => s.expenseId);
  const ledger = spent.map((e) => ({
    ...e,
    payers: payersOf.get(e.id) ?? [],
    splits: splitsOf.get(e.id) ?? [],
    canEdit: isOwner || e.createdBy === userId,
  }));
  const settled = paid.map((s) => ({
    id: s.id,
    from: s.fromId,
    to: s.toId,
    amount: s.amount,
    paidOn: s.paidOn,
    canUndo: isOwner || s.createdBy === userId || s.fromId === me.id || s.toId === me.id,
  }));
  const expenseOf = new Map(spent.filter((e) => e.reservationId).map((e) => [e.reservationId, e.id]));
  const booked = bookings.map((r) => ({ ...r, expenseId: expenseOf.get(r.id) ?? null }));
  const balances = computeBalances(people.map((p) => p.id), ledger, settled);

  return {
    trip,
    isOwner,
    me: { id: me.id, name: me.name },
    participants: people.map((p) => ({ id: p.id, name: p.name, hasAccount: p.userId !== null, isOwner: p.userId === trip.ownerId, isMe: p.id === me.id })),
    destinations: stops,
    items,
    reservations: booked,
    expenses: ledger,
    settlements: settled,
    balances,
    transfers: minimizeTransfers(balances),
    direct: directDebts(ledger, settled),
    budget: summarizeBudget(limits, spent, booked.map((r) => ({ ...r, expensed: r.expenseId !== null }))),
    totalSpent: spent.reduce((sum, e) => sum + e.amountBase, 0),
  };
}

export type TripView = Awaited<ReturnType<typeof getTrip>>;
