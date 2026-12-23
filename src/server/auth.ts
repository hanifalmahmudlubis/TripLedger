import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/db";
import * as schema from "@/db/schema";

async function createAuth() {
  const production = process.env.NODE_ENV === "production";
  if (production && !process.env.BETTER_AUTH_SECRET) throw new Error("BETTER_AUTH_SECRET wajib diisi pada produksi.");
  return betterAuth({
    appName: "TripLedger",
    baseURL: process.env.BETTER_AUTH_URL,
    secret: process.env.BETTER_AUTH_SECRET ?? "hanya-untuk-pengembangan-di-komputer-sendiri",
    database: drizzleAdapter(await getDb(), { provider: "pg", schema }),
    emailAndPassword: { enabled: true, minPasswordLength: 8 },
    telemetry: { enabled: false },
  });
}

let auth: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  auth ??= createAuth().catch((error) => {
    auth = undefined;
    throw error;
  });
  return auth;
}

export const currentUser = cache(async () => {
  // headers() lebih dulu, supaya Next.js tidak mencoba merender halaman ini saat build.
  const requestHeaders = await headers();
  const session = await (await getAuth()).api.getSession({ headers: requestHeaders });
  return session ? { id: session.user.id, name: session.user.name } : null;
});

/** `returnTo` adalah halaman yang dibuka lagi setelah masuk. */
export async function requireUser(returnTo: string) {
  const user = await currentUser();
  if (!user) redirect(`/masuk?ke=${encodeURIComponent(returnTo)}`);
  return user;
}
