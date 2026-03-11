import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { QUICK_MODE_DAILY_LIMIT } from "@/lib/constants";
import { dailyUsage } from "@/lib/db/schema";
import type { DailyUsageSnapshot } from "@/types";

type UsageRow = {
  id: string;
  userId: string;
  date: string;
  quickCount: number;
  accurateCount: number;
};

function getDateKey(now: Date = new Date()): string {
  return now.toISOString().split("T")[0] ?? "";
}

export async function getOrCreateDailyUsage(userId: string, date = getDateKey()) {
  const existing = await db.query.dailyUsage.findFirst({
    where: and(eq(dailyUsage.userId, userId), eq(dailyUsage.date, date)),
  });

  if (existing) {
    return existing;
  }

  const newRow: UsageRow = {
    id: crypto.randomUUID(),
    userId,
    date,
    quickCount: 0,
    accurateCount: 0,
  };

  await db.insert(dailyUsage).values(newRow);

  return newRow;
}

export async function hasRemainingDailyQuota(userId: string) {
  const usage = await getOrCreateDailyUsage(userId);
  return usage.quickCount < QUICK_MODE_DAILY_LIMIT;
}

export async function incrementDailyUsage(userId: string) {
  const date = getDateKey();

  await getOrCreateDailyUsage(userId, date);

  await db
    .update(dailyUsage)
    .set({ quickCount: sql`${dailyUsage.quickCount} + 1` })
    .where(and(eq(dailyUsage.userId, userId), eq(dailyUsage.date, date)));

  return getOrCreateDailyUsage(userId, date);
}

export async function getDailyUsageSnapshot(userId: string): Promise<DailyUsageSnapshot> {
  const usage = await getOrCreateDailyUsage(userId);

  return {
    used: usage.quickCount,
    limit: QUICK_MODE_DAILY_LIMIT,
  };
}
