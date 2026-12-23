/** Data contoh untuk komputer sendiri. Hentikan `npm run dev` dulu karena PGlite hanya melayani satu proses. */
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { account, trips, user } from "@/db/schema";
import { saveBudgets } from "@/server/budgets";
import { saveExpense } from "@/server/expenses";
import { addGuest, joinTrip } from "@/server/participants";
import { saveDestination, saveItem } from "@/server/plan";
import { saveReservation } from "@/server/reservations";
import { createTrip } from "@/server/trips";

if (process.env.NODE_ENV === "production" || process.env.DATABASE_URL) {
  console.error("Seed hanya untuk database lokal PGlite. Kosongkan DATABASE_URL terlebih dahulu.");
  process.exit(1);
}

const PASSWORD = "liburan-lombok";
const db = await getDb();

async function person(name: string) {
  const email = `${name.toLowerCase()}@contoh.test`;
  const [known] = await db.select().from(user).where(eq(user.email, email));
  if (known) return known;
  const [created] = await db.insert(user).values({ id: randomUUID(), name, email }).returning();
  await db.insert(account).values({ id: randomUUID(), userId: created!.id, accountId: created!.id, providerId: "credential", password: await hashPassword(PASSWORD) });
  return created!;
}

const [sari, bimo] = [await person("Sari"), await person("Bimo")];
const trip = await createTrip(db, sari, { name: "Liburan Lombok", startDate: "2027-01-12", endDate: "2027-01-16", baseCurrency: "IDR" });
const [row] = await db.select().from(trips).where(eq(trips.id, trip));
await joinTrip(db, bimo, row!.inviteToken, null);
const rani = await addGuest(db, sari.id, trip, { name: "Rani" });
const dewa = await addGuest(db, sari.id, trip, { name: "Dewa" });
const people = await db.query.participants.findMany({ where: (t, { eq: is }) => is(t.tripId, trip) });
const s = people.find((p) => p.userId === sari.id)!.id;
const b = people.find((p) => p.userId === bimo.id)!.id;
const all = [s, b, rani, dewa];

for (const [name, arriveOn, leaveOn] of [["Mataram", "2027-01-12", "2027-01-13"], ["Senggigi", "2027-01-13", "2027-01-14"], ["Gili Trawangan", "2027-01-14", "2027-01-16"]] as const) {
  await saveDestination(db, sari.id, trip, { name, arriveOn, leaveOn });
}
for (const item of [
  { day: "2027-01-12", title: "Makan siang ayam taliwang", startTime: "12:30", endTime: "14:00", location: "Cakranegara, Mataram" },
  { day: "2027-01-13", title: "Pantai Senggigi dan Pura Batu Bolong", startTime: "15:30", endTime: "18:30", location: "Senggigi" },
  { day: "2027-01-14", title: "Snorkeling tiga gili", startTime: "09:00", endTime: "13:00", location: "Pelabuhan Gili Trawangan", notes: "Bawa sepatu air dan tabir surya." },
  { day: "2027-01-15", title: "Bersepeda keliling pulau" },
]) {
  await saveItem(db, sari.id, trip, item);
}
await saveReservation(db, bimo.id, trip, { kind: "flight", name: "GA 430 Jakarta ke Lombok", provider: "Garuda Indonesia", code: "K7QX2M", startDay: "2027-01-12", startTime: "07:10", endDay: "2027-01-12", endTime: "10:15", origin: "Jakarta", destination: "Lombok", cost: 5_200_000, status: "confirmed" });
const villa = await saveReservation(db, sari.id, trip, { kind: "hotel", name: "Vila Gili Teduh", provider: "Traveloka", code: "TVL-88213", startDay: "2027-01-14", startTime: "14:00", endDay: "2027-01-16", endTime: "11:00", cost: 1_600_000, status: "booked" });
await saveBudgets(db, sari.id, trip, { transport: 6_500_000, lodging: 2_500_000, food: 1_500_000, activity: 1_000_000 });

const even = all.map((participantId) => ({ participantId, weight: 1 }));
const common = { currency: "IDR", rate: "1" };
await saveExpense(db, sari.id, trip, { ...common, title: "Vila Gili Teduh", category: "lodging", spentOn: "2026-12-20", amount: 1_600_000, method: "equal", payers: [{ participantId: s, amount: 1_600_000 }], splits: even, reservationId: villa });
await saveExpense(db, bimo.id, trip, { ...common, title: "Sewa mobil dua hari", category: "transport", spentOn: "2027-01-12", amount: 700_000, method: "equal", payers: [{ participantId: b, amount: 700_000 }], splits: even });
await saveExpense(db, bimo.id, trip, { ...common, title: "Ayam taliwang", category: "food", spentOn: "2027-01-12", amount: 385_000, method: "shares", payers: [{ participantId: b, amount: 200_000 }, { participantId: rani, amount: 185_000 }], splits: [{ participantId: s, weight: 1 }, { participantId: b, weight: 2 }, { participantId: rani, weight: 1 }, { participantId: dewa, weight: 1 }] });
await saveExpense(db, sari.id, trip, { title: "Snorkeling", category: "activity", spentOn: "2027-01-14", amount: 6_000, currency: "USD", rate: "16250", method: "equal", payers: [{ participantId: rani, amount: 6_000 }], splits: [s, rani, dewa].map((participantId) => ({ participantId, weight: 1 })) });

console.log(`Data contoh siap. Masuk sebagai sari@contoh.test atau bimo@contoh.test dengan kata sandi "${PASSWORD}".`);
process.exit(0);
