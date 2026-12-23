import { sql } from "drizzle-orm";
import { bigint, boolean, check, date, index, integer, pgEnum, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { CATEGORIES, RESERVATION_KINDS, RESERVATION_STATUSES, SPLIT_METHODS } from "@/domain/constants";

const money = (name: string) => bigint(name, { mode: "number" });
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

/* Tabel Better Auth. Nama kolom mengikuti kebutuhannya. */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: createdAt(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: createdAt(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/* Tabel TripLedger */

export const categoryEnum = pgEnum("category", CATEGORIES);
export const reservationKindEnum = pgEnum("reservation_kind", RESERVATION_KINDS);
export const reservationStatusEnum = pgEnum("reservation_status", RESERVATION_STATUSES);
export const splitMethodEnum = pgEnum("split_method", SPLIT_METHODS);

export const trips = pgTable(
  "trips",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    startDate: date("start_date", { mode: "string" }).notNull(),
    endDate: date("end_date", { mode: "string" }).notNull(),
    baseCurrency: text("base_currency").notNull(),
    ownerId: text("owner_id").notNull().references(() => user.id),
    inviteToken: text("invite_token").notNull().unique(),
    createdAt: createdAt(),
  },
  (t) => [check("trips_dates_ordered", sql`${t.endDate} >= ${t.startDate}`)],
);

const tripId = () => uuid("trip_id").notNull().references(() => trips.id, { onDelete: "cascade" });

export const participants = pgTable(
  "participants",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tripId: tripId(),
    userId: text("user_id").references(() => user.id),
    name: text("name").notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("participants_trip_user_unique").on(t.tripId, t.userId), index("participants_user_idx").on(t.userId)],
);

export const destinations = pgTable(
  "destinations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tripId: tripId(),
    name: text("name").notNull(),
    arriveOn: date("arrive_on", { mode: "string" }),
    leaveOn: date("leave_on", { mode: "string" }),
    position: integer("position").notNull(),
  },
  (t) => [index("destinations_trip_idx").on(t.tripId)],
);

export const itineraryItems = pgTable(
  "itinerary_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tripId: tripId(),
    day: date("day", { mode: "string" }).notNull(),
    startTime: text("start_time"),
    endTime: text("end_time"),
    title: text("title").notNull(),
    location: text("location"),
    notes: text("notes"),
    createdAt: createdAt(),
  },
  (t) => [index("itinerary_trip_idx").on(t.tripId)],
);

export const reservations = pgTable(
  "reservations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tripId: tripId(),
    kind: reservationKindEnum("kind").notNull(),
    name: text("name").notNull(),
    provider: text("provider"),
    code: text("code"),
    startDay: date("start_day", { mode: "string" }).notNull(),
    startTime: text("start_time"),
    endDay: date("end_day", { mode: "string" }),
    endTime: text("end_time"),
    origin: text("origin"),
    destination: text("destination"),
    cost: money("cost"),
    status: reservationStatusEnum("status").notNull().default("booked"),
    notes: text("notes"),
    createdAt: createdAt(),
  },
  (t) => [index("reservations_trip_idx").on(t.tripId), check("reservations_cost_positive", sql`${t.cost} > 0`)],
);

export const budgets = pgTable(
  "budgets",
  { tripId: tripId(), category: categoryEnum("category").notNull(), amount: money("amount").notNull() },
  (t) => [primaryKey({ columns: [t.tripId, t.category] }), check("budgets_amount_positive", sql`${t.amount} > 0`)],
);

export const expenses = pgTable(
  "expenses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tripId: tripId(),
    title: text("title").notNull(),
    category: categoryEnum("category").notNull(),
    spentOn: date("spent_on", { mode: "string" }).notNull(),
    amount: money("amount").notNull(),
    currency: text("currency").notNull(),
    rate: text("rate").notNull(),
    amountBase: money("amount_base").notNull(),
    splitMethod: splitMethodEnum("split_method").notNull(),
    reservationId: uuid("reservation_id").unique().references(() => reservations.id, { onDelete: "set null" }),
    createdBy: text("created_by").notNull().references(() => user.id),
    createdAt: createdAt(),
  },
  (t) => [index("expenses_trip_idx").on(t.tripId), check("expenses_amount_positive", sql`${t.amount} > 0 and ${t.amountBase} > 0`)],
);

/* Peserta memakai "no action", bukan "restrict": menghapus peserta bercatatan uang tetap gagal,
   tetapi menghapus seluruh trip berhasil karena diperiksa di akhir perintah. */

const expenseId = () => uuid("expense_id").notNull().references(() => expenses.id, { onDelete: "cascade" });
const participantId = (name: string) => uuid(name).notNull().references(() => participants.id, { onDelete: "no action" });

export const expensePayers = pgTable(
  "expense_payers",
  { expenseId: expenseId(), participantId: participantId("participant_id"), amount: money("amount").notNull(), amountBase: money("amount_base").notNull() },
  (t) => [primaryKey({ columns: [t.expenseId, t.participantId] }), index("expense_payers_participant_idx").on(t.participantId)],
);

export const expenseSplits = pgTable(
  "expense_splits",
  { expenseId: expenseId(), participantId: participantId("participant_id"), weight: money("weight").notNull(), amountBase: money("amount_base").notNull() },
  (t) => [primaryKey({ columns: [t.expenseId, t.participantId] }), index("expense_splits_participant_idx").on(t.participantId)],
);

export const settlements = pgTable(
  "settlements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tripId: tripId(),
    fromId: participantId("from_id"),
    toId: participantId("to_id"),
    amount: money("amount").notNull(),
    paidOn: date("paid_on", { mode: "string" }).notNull(),
    createdBy: text("created_by").notNull().references(() => user.id),
    createdAt: createdAt(),
  },
  (t) => [
    index("settlements_trip_idx").on(t.tripId),
    check("settlements_amount_positive", sql`${t.amount} > 0`),
    check("settlements_two_people", sql`${t.fromId} <> ${t.toId}`),
  ],
);
