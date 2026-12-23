import { and, eq } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db";
import { budgets } from "@/db/schema";
import { CATEGORIES } from "@/domain/constants";
import { lockTrip, requireMember } from "./access";
import { amount, parse } from "./validation";

const budgetInput = z.partialRecord(z.enum(CATEGORIES), amount.nullable());

/** Kategori yang tidak disebut dibiarkan; `null` menghapus batasnya. */
export async function saveBudgets(db: Db, userId: string, tripId: string, input: z.input<typeof budgetInput>): Promise<void> {
  await requireMember(db, userId, tripId);
  const data = parse(budgetInput, input);
  await db.transaction(async (tx) => {
    await lockTrip(tx, tripId);
    for (const category of CATEGORIES) {
      const value = data[category];
      if (value === undefined) continue;
      if (value === null) await tx.delete(budgets).where(and(eq(budgets.tripId, tripId), eq(budgets.category, category)));
      else await tx.insert(budgets).values({ tripId, category, amount: value }).onConflictDoUpdate({ target: [budgets.tripId, budgets.category], set: { amount: value } });
    }
  });
}
