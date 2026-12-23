import { openLocalDb, type Db } from "@/db";
import { user } from "@/db/schema";
import { addGuest, getInvite, joinTrip } from "@/server/participants";
import { createTrip } from "@/server/trips";

export async function addUser(db: Db, name: string) {
  const id = name.toLowerCase();
  await db.insert(user).values({ id, name, email: `${id}@contoh.test` }).onConflictDoNothing();
  return { id, name };
}

let shared: Promise<Db> | undefined;

/** Satu database per berkas uji; tiap panggilan membuat trip baru sehingga uji tetap terpisah.
 * Trip milik Sari; Bimo bergabung lewat undangan; Oma peserta tanpa akun; Joko bukan peserta. */
export async function setup() {
  const db = await (shared ??= openLocalDb());
  const sari = await addUser(db, "Sari");
  const bimo = await addUser(db, "Bimo");
  const joko = await addUser(db, "Joko");
  const tripId = await createTrip(db, sari, { name: "Lombok", startDate: "2027-01-12", endDate: "2027-01-16", baseCurrency: "IDR" });
  const token = await inviteToken(db, tripId);
  await joinTrip(db, bimo, token, null);
  await addGuest(db, sari.id, tripId, { name: "Oma" });
  const invite = await getInvite(db, token);
  const all = await db.query.participants.findMany({ where: (t, { eq }) => eq(t.tripId, tripId) });
  const pid = (name: string) => all.find((p) => p.name === name)!.id;
  return { db, sari, bimo, joko, tripId, token, invite, ids: { sari: pid("Sari"), bimo: pid("Bimo"), oma: pid("Oma") } };
}

export async function inviteToken(db: Db, tripId: string) {
  const trip = await db.query.trips.findFirst({ where: (t, { eq }) => eq(t.id, tripId) });
  return trip!.inviteToken;
}

export function expense(paidBy: string, amount: number, among: string[], patch: object = {}) {
  return {
    title: "Makan siang",
    category: "food" as const,
    spentOn: "2027-01-12",
    amount,
    currency: "IDR",
    rate: "1",
    method: "equal" as const,
    payers: [{ participantId: paidBy, amount }],
    splits: among.map((participantId) => ({ participantId, weight: 1 })),
    ...patch,
  };
}
