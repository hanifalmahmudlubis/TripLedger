import { mkdirSync } from "node:fs";
import path from "node:path";
import { drizzle, type PgliteDatabase } from "drizzle-orm/pglite";
import * as schema from "./schema";

/** Kedua driver berbagi antarmuka kueri yang sama; tipe PGlite dipakai sebagai acuan. */
export type Db = PgliteDatabase<typeof schema>;

const migrationsFolder = () => path.join(process.cwd(), "drizzle");

/** PostgreSQL di dalam proses Node. Tanpa folder berarti hanya di memori. */
export async function openLocalDb(dir?: string): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  if (dir) mkdirSync(path.dirname(path.resolve(dir)), { recursive: true });
  const db = drizzle(await PGlite.create(dir), { schema });
  await migrate(db, { migrationsFolder: migrationsFolder() });
  return db;
}

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { default: postgres } = await import("postgres");
    const { drizzle: drizzlePostgres } = await import("drizzle-orm/postgres-js");
    // prepare: false supaya aman di belakang pooler mode transaksi.
    return drizzlePostgres(postgres(url, { max: 5, prepare: false }), { schema }) as unknown as Db;
  }
  if (process.env.NODE_ENV === "production" && !process.env.PGLITE_DIR) {
    throw new Error("DATABASE_URL wajib diisi pada produksi. Lihat docs/09-PEMASANGAN.md.");
  }
  return openLocalDb(process.env.PGLITE_DIR ?? ".data/pglite");
}

// Disimpan di globalThis agar muat ulang modul saat pengembangan tidak membuka database dua kali.
const store = globalThis as typeof globalThis & { tripledgerDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  store.tripledgerDb ??= connect().catch((error) => {
    store.tripledgerDb = undefined;
    throw error;
  });
  return store.tripledgerDb;
}
