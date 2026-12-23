import { beforeAll, describe, expect, test } from "vitest";
import { NotFoundError } from "@/server/errors";
import { saveBudgets } from "@/server/budgets";
import { deleteExpense, saveExpense } from "@/server/expenses";
import { getTrip } from "@/server/overview";
import { addGuest, getInvite, joinTrip, removeParticipant, renameParticipant, rotateInvite } from "@/server/participants";
import { saveDestination, saveItem } from "@/server/plan";
import { saveReservation } from "@/server/reservations";
import { deleteSettlement, recordSettlement } from "@/server/settlements";
import { createTrip, deleteTrip, listTrips, updateTrip } from "@/server/trips";
import { addUser, expense, inviteToken, setup } from "./helpers";

type Ctx = Awaited<ReturnType<typeof setup>>;
let c: Ctx;
beforeAll(async () => {
  c = await setup();
});

const tripInput = { name: "Lombok", startDate: "2027-01-12", endDate: "2027-01-16", baseCurrency: "IDR" };

describe("bukan anggota", () => {
  const attempts: [string, (c: Ctx) => Promise<unknown>][] = [
    ["melihat trip", (c) => getTrip(c.db, "joko", c.tripId)],
    ["mengubah trip", (c) => updateTrip(c.db, "joko", c.tripId, tripInput)],
    ["menghapus trip", (c) => deleteTrip(c.db, "joko", c.tripId, "Lombok")],
    ["menambah peserta", (c) => addGuest(c.db, "joko", c.tripId, { name: "X" })],
    ["menghapus peserta", (c) => removeParticipant(c.db, "joko", c.tripId, c.ids.oma)],
    ["mengganti link", (c) => rotateInvite(c.db, "joko", c.tripId)],
    ["menambah destinasi", (c) => saveDestination(c.db, "joko", c.tripId, { name: "X", arriveOn: null, leaveOn: null })],
    ["menambah kegiatan", (c) => saveItem(c.db, "joko", c.tripId, { day: "2027-01-12", title: "X", startTime: null, endTime: null, location: null, notes: null })],
    ["mengubah anggaran", (c) => saveBudgets(c.db, "joko", c.tripId, { food: 1 })],
    ["mencatat pengeluaran", (c) => saveExpense(c.db, "joko", c.tripId, expense(c.ids.sari, 1000, [c.ids.sari]))],
    ["mencatat pelunasan", (c) => recordSettlement(c.db, "joko", c.tripId, { fromId: c.ids.sari, toId: c.ids.bimo, amount: 1, paidOn: "2027-01-12" })],
  ];
  test.each(attempts)("%s mendapat tidak ditemukan", async (_name, run) => {
    await expect(run(c)).rejects.toBeInstanceOf(NotFoundError);
  });
  test("alamat trip yang bukan UUID juga tidak ditemukan", async () => {
    await expect(getTrip(c.db, "sari", "abc")).rejects.toBeInstanceOf(NotFoundError);
  });
  test("tidak melihat trip di daftarnya", async () => {
    expect(await listTrips(c.db, "joko")).toEqual([]);
    expect(await listTrips(c.db, "bimo")).toHaveLength(1);
  });
});

describe("khusus penyelenggara", () => {
  test.each<[string, (c: Ctx) => Promise<unknown>]>([
    ["mengubah trip", (c) => updateTrip(c.db, "bimo", c.tripId, tripInput)],
    ["menghapus trip", (c) => deleteTrip(c.db, "bimo", c.tripId, "Lombok")],
    ["menghapus peserta", (c) => removeParticipant(c.db, "bimo", c.tripId, c.ids.oma)],
    ["mengganti link", (c) => rotateInvite(c.db, "bimo", c.tripId)],
  ])("peserta biasa gagal %s", async (_name, run) => {
    await expect(run(c)).rejects.toThrow(/Hanya penyelenggara/);
  });
});

describe("pengeluaran dan pelunasan", () => {
  test("hanya pencatat atau penyelenggara yang mengubah dan menghapus pengeluaran", async () => {
    const milikSari = await saveExpense(c.db, "sari", c.tripId, expense(c.ids.sari, 1000, [c.ids.sari]));
    const milikBimo = await saveExpense(c.db, "bimo", c.tripId, expense(c.ids.bimo, 1000, [c.ids.bimo]));
    await expect(deleteExpense(c.db, "bimo", c.tripId, milikSari)).rejects.toThrow(/Hanya pencatat/);
    await expect(saveExpense(c.db, "bimo", c.tripId, { id: milikSari, ...expense(c.ids.bimo, 1, [c.ids.bimo]) })).rejects.toThrow(/Hanya pencatat/);
    await deleteExpense(c.db, "sari", c.tripId, milikBimo);
    await deleteExpense(c.db, "sari", c.tripId, milikSari);
    expect((await getTrip(c.db, "sari", c.tripId)).expenses).toEqual([]);
  });

  test("peserta tidak bisa mencatat pelunasan orang lain", async () => {
    const input = { fromId: c.ids.oma, toId: c.ids.sari, amount: 500, paidOn: "2027-01-12" };
    await expect(recordSettlement(c.db, "bimo", c.tripId, input)).rejects.toThrow(/pembayar, penerima/);
    const id = await recordSettlement(c.db, "sari", c.tripId, input);
    await expect(deleteSettlement(c.db, "bimo", c.tripId, id)).rejects.toThrow(/pembayar, penerima/);
    await deleteSettlement(c.db, "sari", c.tripId, id);
  });

  test("ID dari trip lain ditolak", async () => {
    const other = await createTrip(c.db, c.joko, { ...tripInput, name: "Trip Joko" });
    const asing = (await getTrip(c.db, "joko", other)).me.id;
    await expect(saveExpense(c.db, "sari", c.tripId, expense(asing, 1000, [c.ids.sari]))).rejects.toThrow(/bukan peserta/);
    await expect(saveExpense(c.db, "sari", c.tripId, expense(c.ids.sari, 1000, [asing]))).rejects.toThrow(/bukan peserta/);
    await expect(recordSettlement(c.db, "sari", c.tripId, { fromId: c.ids.sari, toId: asing, amount: 5, paidOn: "2027-01-12" })).rejects.toThrow(/bukan peserta/);
    const milikJoko = await saveExpense(c.db, "joko", other, expense(asing, 1000, [asing]));
    await expect(deleteExpense(c.db, "sari", c.tripId, milikJoko)).rejects.toBeInstanceOf(NotFoundError);
    const kamar = await saveReservation(c.db, "joko", other, { kind: "hotel", name: "Hotel", startDay: "2027-01-12", cost: 1000, status: "booked" });
    await expect(saveExpense(c.db, "sari", c.tripId, expense(c.ids.sari, 1000, [c.ids.sari], { reservationId: kamar }))).rejects.toThrow(/Reservasi/);
  });
});

describe("undangan", () => {
  test("halaman undangan tidak membocorkan isi trip", () => {
    expect(c.invite).toEqual({ tripId: c.tripId, tripName: "Lombok", startDate: "2027-01-12", endDate: "2027-01-16", guests: [{ id: c.ids.oma, name: "Oma" }] });
  });

  test("dua orang mengklaim nama yang sama: hanya satu berhasil", async () => {
    const t = await createTrip(c.db, c.sari, tripInput);
    const guest = await addGuest(c.db, "sari", t, { name: "Rani" });
    const token = await inviteToken(c.db, t);
    const results = await Promise.allSettled([joinTrip(c.db, c.bimo, token, guest), joinTrip(c.db, c.joko, token, guest)]);
    expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect((await getTrip(c.db, "sari", t)).participants).toHaveLength(2);
  });

  test("bergabung dua kali tidak menggandakan peserta", async () => {
    const t = await createTrip(c.db, c.sari, tripInput);
    const token = await inviteToken(c.db, t);
    await joinTrip(c.db, c.bimo, token, null);
    expect(await joinTrip(c.db, c.bimo, token, null)).toBe(t);
    expect((await getTrip(c.db, "sari", t)).participants).toHaveLength(2);
  });

  test("link lama mati setelah diganti", async () => {
    const t = await createTrip(c.db, c.sari, tripInput);
    const old = await inviteToken(c.db, t);
    expect(old).toMatch(/^[A-Za-z0-9_-]{32}$/);
    await rotateInvite(c.db, "sari", t);
    expect(await getInvite(c.db, old)).toBeNull();
    await expect(joinTrip(c.db, c.joko, old, null)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("peserta", () => {
  test("yang punya catatan uang tidak dapat dihapus, yang bersih dapat", async () => {
    const t = await createTrip(c.db, c.sari, tripInput);
    const me = (await getTrip(c.db, "sari", t)).me.id;
    const oma = await addGuest(c.db, "sari", t, { name: "Oma" });
    const opa = await addGuest(c.db, "sari", t, { name: "Opa" });
    await saveExpense(c.db, "sari", t, expense(me, 1000, [me, oma]));
    await expect(removeParticipant(c.db, "sari", t, oma)).rejects.toThrow(/punya catatan uang/);
    await removeParticipant(c.db, "sari", t, opa);
    await expect(removeParticipant(c.db, "sari", t, me)).rejects.toThrow(/Penyelenggara tidak dapat/);
    expect((await getTrip(c.db, "sari", t)).participants.map((p) => p.name)).toEqual(["Sari", "Oma"]);
  });

  test("nama kembar ditolak supaya utang tidak tertukar", async () => {
    await expect(addGuest(c.db, "sari", c.tripId, { name: " oma " })).rejects.toThrow(/sudah dipakai/);
  });

  test("orang baru bernama sama tetap bisa bergabung dengan nama pembeda", async () => {
    const lain = await addUser(c.db, "SariB");
    const token = await inviteToken(c.db, c.tripId);
    await joinTrip(c.db, { ...lain, name: "Sari" }, token, null);
    const names = (await getTrip(c.db, "sari", c.tripId)).participants.map((p) => p.name);
    expect(names).toContain("Sari (2)");
  });

  test("hanya bisa mengganti nama sendiri atau nama peserta tanpa akun", async () => {
    await renameParticipant(c.db, "bimo", c.tripId, c.ids.oma, { name: "Oma Tuti" });
    await expect(renameParticipant(c.db, "bimo", c.tripId, c.ids.sari, { name: "X" })).rejects.toThrow(/nama sendiri/);
  });
});
