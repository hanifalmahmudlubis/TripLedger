import { beforeEach, describe, expect, test } from "vitest";
import { sql } from "drizzle-orm";
import { saveBudgets } from "@/server/budgets";
import { saveExpense } from "@/server/expenses";
import { getTrip } from "@/server/overview";
import { deleteDestination, moveDestination, saveDestination, saveItem } from "@/server/plan";
import { deleteReservation, saveReservation } from "@/server/reservations";
import { deleteSettlement, recordSettlement } from "@/server/settlements";
import { deleteTrip, updateTrip } from "@/server/trips";
import { expense, setup } from "./helpers";

type Ctx = Awaited<ReturnType<typeof setup>>;
let c: Ctx;
beforeEach(async () => {
  c = await setup();
});

const view = () => getTrip(c.db, "sari", c.tripId);
const hotel = { kind: "hotel" as const, name: "Hotel Senggigi", startDay: "2027-01-12", endDay: "2027-01-14", cost: 900_000, status: "confirmed" as const };

test("alur utuh: empat pengeluaran, pelunasan, lalu semua nol", async () => {
  const { sari, bimo, oma } = c.ids;
  await saveExpense(c.db, "sari", c.tripId, expense(sari, 900_000, [sari, bimo, oma]));
  await saveExpense(c.db, "bimo", c.tripId, expense(bimo, 100_000, [sari, bimo, oma]));
  await saveExpense(c.db, "bimo", c.tripId, expense(bimo, 60_000, [], { method: "exact", splits: [{ participantId: oma, weight: 60_000 }] }));
  await saveExpense(c.db, "sari", c.tripId, expense(sari, 1000, [sari, bimo], { currency: "USD", rate: "16250", payers: [{ participantId: sari, amount: 400 }, { participantId: bimo, amount: 600 }] }));

  const trip = await view();
  expect(trip.balances.reduce((s, b) => s + b.net, 0)).toBe(0);
  expect(trip.transfers.length).toBeLessThanOrEqual(2);
  expect(trip.totalSpent).toBe(900_000 + 100_000 + 60_000 + 162_500);

  for (const t of trip.transfers) await recordSettlement(c.db, "sari", c.tripId, { fromId: t.from, toId: t.to, amount: t.amount, paidOn: "2027-01-17" });
  const done = await view();
  expect(done.transfers).toEqual([]);
  expect(done.balances.every((b) => b.net === 0)).toBe(true);

  await deleteSettlement(c.db, "sari", c.tripId, done.settlements[0]!.id);
  expect((await view()).transfers).toHaveLength(1);
});

test("mengubah pengeluaran mengganti pembagian lama, bukan menambah", async () => {
  const { sari, bimo, oma } = c.ids;
  const id = await saveExpense(c.db, "sari", c.tripId, expense(sari, 90_000, [sari, bimo, oma]));
  await saveExpense(c.db, "sari", c.tripId, { id, ...expense(bimo, 50_000, [sari, bimo]) });
  const trip = await view();
  expect(trip.expenses).toHaveLength(1);
  expect(trip.transfers).toEqual([{ from: sari, to: bimo, amount: 25_000 }]);
});

test("server menolak pembagian yang tidak pas dan tidak menyimpan apa pun", async () => {
  const { sari, bimo } = c.ids;
  const bad = expense(sari, 50_000, [], { method: "exact", splits: [{ participantId: bimo, weight: 10_000 }] });
  await expect(saveExpense(c.db, "sari", c.tripId, bad)).rejects.toThrow("Total bagian masih kurang Rp40.000 dari nominal.");
  expect((await view()).expenses).toEqual([]);
});

describe("reservasi dan anggaran", () => {
  test("biaya berpindah dari komitmen ke terpakai, dan tidak bisa dicatat dua kali", async () => {
    const { sari, bimo } = c.ids;
    await saveBudgets(c.db, "sari", c.tripId, { lodging: 1_000_000 });
    const id = await saveReservation(c.db, "sari", c.tripId, hotel);
    const lodging = async () => (await view()).budget.find((r) => r.category === "lodging")!;
    expect(await lodging()).toMatchObject({ spent: 0, committed: 900_000, remaining: 100_000 });

    const input = expense(sari, 900_000, [sari, bimo], { category: "lodging", reservationId: id });
    await saveExpense(c.db, "sari", c.tripId, input);
    expect(await lodging()).toMatchObject({ spent: 900_000, committed: 0, remaining: 100_000 });
    await expect(saveExpense(c.db, "sari", c.tripId, input)).rejects.toThrow(/sudah dicatat/);
  });

  test("menghapus reservasi tidak menghapus pengeluarannya", async () => {
    const id = await saveReservation(c.db, "sari", c.tripId, hotel);
    await saveExpense(c.db, "sari", c.tripId, expense(c.ids.sari, 900_000, [c.ids.sari], { reservationId: id }));
    await deleteReservation(c.db, "sari", c.tripId, id);
    const trip = await view();
    expect(trip.reservations).toEqual([]);
    expect(trip.expenses).toHaveLength(1);
  });

  test("mengosongkan batas menghapus anggarannya", async () => {
    await saveBudgets(c.db, "sari", c.tripId, { food: 5000 });
    await saveBudgets(c.db, "sari", c.tripId, { food: null });
    expect((await view()).budget.find((r) => r.category === "food")?.limit).toBeNull();
  });

  test("selesai sebelum mulai ditolak", async () => {
    await expect(saveReservation(c.db, "sari", c.tripId, { ...hotel, endDay: "2027-01-11" })).rejects.toThrow(/tidak boleh sebelum/);
  });
});

describe("rencana", () => {
  test("urutan destinasi dapat diubah dan tetap rapat setelah dihapus", async () => {
    const add = (name: string) => saveDestination(c.db, "bimo", c.tripId, { name, arriveOn: null, leaveOn: null });
    const [a, b, d] = [await add("Mataram"), await add("Senggigi"), await add("Gili")];
    await moveDestination(c.db, "bimo", c.tripId, d!, "up");
    const names = async () => (await view()).destinations.map((x) => x.name);
    expect(await names()).toEqual(["Mataram", "Gili", "Senggigi"]);
    await deleteDestination(c.db, "bimo", c.tripId, a!);
    await moveDestination(c.db, "bimo", c.tripId, b!, "up");
    expect(await names()).toEqual(["Senggigi", "Gili"]);
  });

  test("jam selesai tidak boleh mendahului jam mulai", async () => {
    const item = { day: "2027-01-12", title: "Snorkeling", startTime: "10:00", endTime: "09:00", location: null, notes: null };
    await expect(saveItem(c.db, "bimo", c.tripId, item)).rejects.toThrow(/Jam selesai/);
  });
});

describe("trip", () => {
  const input = { name: "Lombok", startDate: "2027-01-12", endDate: "2027-01-16", baseCurrency: "USD" };

  test("mata uang dasar terkunci setelah ada pengeluaran", async () => {
    await saveExpense(c.db, "sari", c.tripId, expense(c.ids.sari, 1000, [c.ids.sari]));
    await expect(updateTrip(c.db, "sari", c.tripId, input)).rejects.toThrow(/Mata uang/);
    await updateTrip(c.db, "sari", c.tripId, { ...input, baseCurrency: "IDR", name: "Lombok 2027" });
    expect((await view()).trip.name).toBe("Lombok 2027");
  });

  test("tanggal terbalik ditolak dengan pesan jelas", async () => {
    await expect(updateTrip(c.db, "sari", c.tripId, { ...input, endDate: "2027-01-01" })).rejects.toThrow(/Tanggal selesai/);
  });

  test("hapus butuh nama yang tepat dan membersihkan semua isinya", async () => {
    const { sari, bimo } = c.ids;
    await saveExpense(c.db, "sari", c.tripId, expense(sari, 1000, [sari, bimo]));
    await recordSettlement(c.db, "bimo", c.tripId, { fromId: bimo, toId: sari, amount: 500, paidOn: "2027-01-12" });
    await expect(deleteTrip(c.db, "sari", c.tripId, "lombo")).rejects.toThrow(/Nama trip/);
    await deleteTrip(c.db, "sari", c.tripId, "Lombok");
    const left = await c.db.execute(sql`select (select count(*) from expenses where trip_id = ${c.tripId}) + (select count(*) from participants where trip_id = ${c.tripId}) + (select count(*) from settlements where trip_id = ${c.tripId}) as n`);
    expect(Number((left.rows as { n: unknown }[])[0]!.n)).toBe(0);
  });
});

test("database sendiri menolak nominal nol", async () => {
  await expect(
    c.db.execute(sql`insert into settlements (trip_id, from_id, to_id, amount, paid_on, created_by) values (${c.tripId}, ${c.ids.bimo}, ${c.ids.sari}, 0, '2027-01-12', 'sari')`),
  ).rejects.toThrow();
});
