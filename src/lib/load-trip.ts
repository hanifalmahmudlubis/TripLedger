import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/db";
import { requireUser } from "@/server/auth";
import { NotFoundError } from "@/server/errors";
import { getTrip } from "@/server/overview";

/** Dibaca sekali per permintaan walau dipanggil layout dan halaman. */
export const loadTrip = cache(async (id: string) => {
  const user = await requireUser(`/trip/${id}`);
  try {
    return await getTrip(await getDb(), user.id, id);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
});
