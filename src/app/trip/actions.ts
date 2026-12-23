"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionResult } from "@/components/action-form";
import { getDb, type Db } from "@/db";
import { CATEGORIES, type Category } from "@/domain/constants";
import { parseMoney } from "@/domain/money";
import { requireMember } from "@/server/access";
import { requireUser } from "@/server/auth";
import { saveBudgets } from "@/server/budgets";
import { AppError } from "@/server/errors";
import { deleteExpense, saveExpense, type ExpenseInput } from "@/server/expenses";
import { addGuest, joinTrip, removeParticipant, renameParticipant, rotateInvite } from "@/server/participants";
import { deleteDestination, deleteItem, moveDestination, saveDestination, saveItem } from "@/server/plan";
import { deleteReservation, saveReservation } from "@/server/reservations";
import { deleteSettlement, recordSettlement } from "@/server/settlements";
import { createTrip, deleteTrip, updateTrip } from "@/server/trips";

type User = { id: string; name: string };

/** Menjalankan layanan dan mengubah kesalahan yang dikenal menjadi pesan di formulir. */
async function attempt<T>(work: (db: Db, user: User) => Promise<T>): Promise<{ value: T; error?: undefined } | { error: string }> {
  const user = await requireUser("/trip");
  try {
    return { value: await work(await getDb(), user) };
  } catch (error) {
    if (error instanceof AppError) return { error: error.message };
    console.error(error);
    return { error: "Perubahan belum tersimpan karena gangguan di server. Coba lagi sebentar lagi." };
  }
}

async function change(tripId: string, work: (db: Db, user: User) => Promise<unknown>): Promise<ActionResult> {
  const result = await attempt(work);
  if (result.error !== undefined) return { error: result.error };
  revalidatePath(`/trip/${tripId}`, "layout");
}

const text = (data: FormData, key: string) => String(data.get(key) ?? "");
const optionalId = (data: FormData) => text(data, "id") || undefined;

function money(raw: string, currency: string): number | null {
  if (!raw.trim()) return null;
  const value = parseMoney(raw, currency);
  if (value === null) throw new AppError(`Nominal "${raw.slice(0, 30)}" tidak terbaca. Tulis angka saja, misalnya 150.000.`);
  return value;
}

async function baseCurrency(db: Db, user: User, tripId: string) {
  return (await requireMember(db, user.id, tripId)).trip.baseCurrency;
}

const tripFields = (data: FormData) => ({
  name: text(data, "name"),
  startDate: text(data, "startDate"),
  endDate: text(data, "endDate"),
  baseCurrency: text(data, "baseCurrency"),
});

export async function createTripAction(data: FormData): Promise<ActionResult> {
  const result = await attempt((db, user) => createTrip(db, user, tripFields(data)));
  if (result.error !== undefined) return { error: result.error };
  redirect(`/trip/${result.value}`);
}

export async function updateTripAction(tripId: string, data: FormData) {
  return change(tripId, (db, user) => updateTrip(db, user.id, tripId, tripFields(data)));
}

export async function deleteTripAction(tripId: string, data: FormData): Promise<ActionResult> {
  const result = await attempt((db, user) => deleteTrip(db, user.id, tripId, text(data, "confirm")));
  if (result.error !== undefined) return { error: result.error };
  redirect("/trip");
}

export async function joinTripAction(token: string, data: FormData): Promise<ActionResult> {
  const choice = text(data, "guest");
  const result = await attempt((db, user) => joinTrip(db, user, token, choice === "baru" || !choice ? null : choice));
  if (result.error !== undefined) return { error: result.error };
  redirect(`/trip/${result.value}`);
}

export async function addGuestAction(tripId: string, data: FormData) {
  return change(tripId, (db, user) => addGuest(db, user.id, tripId, { name: text(data, "name") }));
}

export async function renameParticipantAction(tripId: string, data: FormData) {
  return change(tripId, (db, user) => renameParticipant(db, user.id, tripId, text(data, "id"), { name: text(data, "name") }));
}

export async function removeParticipantAction(tripId: string, data: FormData) {
  return change(tripId, (db, user) => removeParticipant(db, user.id, tripId, text(data, "id")));
}

export async function rotateInviteAction(tripId: string) {
  return change(tripId, (db, user) => rotateInvite(db, user.id, tripId));
}

export async function saveDestinationAction(tripId: string, data: FormData) {
  return change(tripId, (db, user) =>
    saveDestination(db, user.id, tripId, { id: optionalId(data), name: text(data, "name"), arriveOn: text(data, "arriveOn"), leaveOn: text(data, "leaveOn") }),
  );
}

export async function moveDestinationAction(tripId: string, data: FormData) {
  return change(tripId, (db, user) => moveDestination(db, user.id, tripId, text(data, "id"), text(data, "direction") === "up" ? "up" : "down"));
}

export async function deleteDestinationAction(tripId: string, data: FormData) {
  return change(tripId, (db, user) => deleteDestination(db, user.id, tripId, text(data, "id")));
}

export async function saveItemAction(tripId: string, data: FormData) {
  return change(tripId, (db, user) =>
    saveItem(db, user.id, tripId, {
      id: optionalId(data),
      day: text(data, "day"),
      title: text(data, "title"),
      startTime: text(data, "startTime"),
      endTime: text(data, "endTime"),
      location: text(data, "location"),
      notes: text(data, "notes"),
    }),
  );
}

export async function deleteItemAction(tripId: string, data: FormData) {
  return change(tripId, (db, user) => deleteItem(db, user.id, tripId, text(data, "id")));
}

export async function saveReservationAction(tripId: string, data: FormData) {
  return change(tripId, async (db, user) => {
    const cost = money(text(data, "cost"), await baseCurrency(db, user, tripId));
    await saveReservation(db, user.id, tripId, {
      id: optionalId(data),
      kind: text(data, "kind") as never,
      name: text(data, "name"),
      provider: text(data, "provider"),
      code: text(data, "code"),
      startDay: text(data, "startDay"),
      startTime: text(data, "startTime"),
      endDay: text(data, "endDay"),
      endTime: text(data, "endTime"),
      origin: text(data, "origin"),
      destination: text(data, "destination"),
      cost: cost || null,
      status: text(data, "status") as never,
      notes: text(data, "notes"),
    });
  });
}

export async function deleteReservationAction(tripId: string, data: FormData) {
  return change(tripId, (db, user) => deleteReservation(db, user.id, tripId, text(data, "id")));
}

export async function saveBudgetsAction(tripId: string, data: FormData) {
  return change(tripId, async (db, user) => {
    const currency = await baseCurrency(db, user, tripId);
    const limits: Partial<Record<Category, number | null>> = {};
    for (const category of CATEGORIES) limits[category] = money(text(data, category), currency) || null;
    await saveBudgets(db, user.id, tripId, limits);
  });
}

export async function saveExpenseAction(tripId: string, input: ExpenseInput): Promise<ActionResult> {
  const failed = await change(tripId, (db, user) => saveExpense(db, user.id, tripId, input));
  if (failed) return failed;
  redirect(`/trip/${tripId}/pengeluaran`);
}

export async function deleteExpenseAction(tripId: string, data: FormData): Promise<ActionResult> {
  const failed = await change(tripId, (db, user) => deleteExpense(db, user.id, tripId, text(data, "id")));
  if (failed) return failed;
  redirect(`/trip/${tripId}/pengeluaran`);
}

export async function recordSettlementAction(tripId: string, data: FormData) {
  return change(tripId, async (db, user) => {
    const amount = money(text(data, "amount"), await baseCurrency(db, user, tripId)) ?? 0;
    await recordSettlement(db, user.id, tripId, { fromId: text(data, "fromId"), toId: text(data, "toId"), amount, paidOn: text(data, "paidOn") });
  });
}

export async function deleteSettlementAction(tripId: string, data: FormData) {
  return change(tripId, (db, user) => deleteSettlement(db, user.id, tripId, text(data, "id")));
}
