import { and, asc, desc, eq, isNull, lt, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { TRY_ON_HISTORY_LIMIT } from "@/lib/constants";
import { tryOnJobs } from "@/lib/db/schema";
import type { FitAnalysis, TryOnJobStatus, TryOnMode } from "@/types";

type TryOnJobCreateInput = {
  userId: string;
  avatarId?: string | null;
  personImageUrl: string;
  clothingItemId?: string | null;
  clothingImageUrl: string;
  mode: TryOnMode;
  status?: TryOnJobStatus;
};

type TryOnJobUpdateInput = {
  status?: TryOnJobStatus;
  resultImageUrl?: string | null;
  fitAnalysis?: FitAnalysis | null;
  errorMessage?: string | null;
};

export async function getActiveTryOnCount(userId: string) {
  const result = await db
    .select({ count: sql<number>`count(*)` })
    .from(tryOnJobs)
    .where(and(eq(tryOnJobs.userId, userId), isNull(tryOnJobs.deletedAt)));

  return result[0]?.count ?? 0;
}

export async function createTryOnJob(input: TryOnJobCreateInput) {
  const count = await getActiveTryOnCount(input.userId);

  if (count >= TRY_ON_HISTORY_LIMIT) {
    throw new Error("tryon_history_full");
  }

  const id = crypto.randomUUID();
  await db.insert(tryOnJobs).values({
    id,
    userId: input.userId,
    avatarId: input.avatarId ?? null,
    personImageUrl: input.personImageUrl,
    clothingItemId: input.clothingItemId ?? null,
    clothingImageUrl: input.clothingImageUrl,
    mode: input.mode,
    status: input.status ?? "pending",
  });

  return db.query.tryOnJobs.findFirst({ where: eq(tryOnJobs.id, id) });
}

export async function reclaimFailedTryOnCapacity(userId: string) {
  const count = await getActiveTryOnCount(userId);

  if (count < TRY_ON_HISTORY_LIMIT) {
    return 0;
  }

  const overage = count - TRY_ON_HISTORY_LIMIT + 1;

  const failedJobs = await db.query.tryOnJobs.findMany({
    where: and(
      eq(tryOnJobs.userId, userId),
      eq(tryOnJobs.status, "failed"),
      isNull(tryOnJobs.deletedAt)
    ),
    orderBy: [asc(tryOnJobs.createdAt)],
    limit: overage,
  });

  if (failedJobs.length === 0) {
    return 0;
  }

  let reclaimed = 0;

  for (const job of failedJobs) {
    const rows = await softDeleteTryOnJob(job.id, userId);
    if (rows) {
      reclaimed += 1;
    }
  }

  return reclaimed;
}

export async function updateTryOnJob(jobId: string, patch: TryOnJobUpdateInput) {
  await db
    .update(tryOnJobs)
    .set({
      status: patch.status,
      resultImageUrl: patch.resultImageUrl,
      fitAnalysis: patch.fitAnalysis ? JSON.stringify(patch.fitAnalysis) : patch.fitAnalysis,
      errorMessage: patch.errorMessage,
    })
    .where(eq(tryOnJobs.id, jobId));

  return db.query.tryOnJobs.findFirst({ where: eq(tryOnJobs.id, jobId) });
}

export async function listRecentTryOnJobs(userId: string) {
  return db.query.tryOnJobs.findMany({
    where: and(eq(tryOnJobs.userId, userId), isNull(tryOnJobs.deletedAt)),
    orderBy: [desc(tryOnJobs.createdAt)],
    limit: TRY_ON_HISTORY_LIMIT,
  });
}

export async function getTryOnJobById(jobId: string) {
  return (await db.query.tryOnJobs.findFirst({ where: eq(tryOnJobs.id, jobId) })) ?? null;
}

export async function getTryOnJobForUser(jobId: string, userId: string) {
  return (
    (await db.query.tryOnJobs.findFirst({
      where: and(eq(tryOnJobs.id, jobId), eq(tryOnJobs.userId, userId)),
    })) ?? null
  );
}

export async function softDeleteTryOnJob(jobId: string, userId: string) {
  const result = await db
    .update(tryOnJobs)
    .set({ deletedAt: new Date().toISOString() })
    .where(and(eq(tryOnJobs.id, jobId), eq(tryOnJobs.userId, userId), isNull(tryOnJobs.deletedAt)));

  return result.rowsAffected > 0;
}

export async function softDeleteTryOnJobsOlderThan(userId: string, beforeDateISO: string) {
  const result = await db
    .update(tryOnJobs)
    .set({ deletedAt: new Date().toISOString() })
    .where(
      and(
        eq(tryOnJobs.userId, userId),
        lt(tryOnJobs.createdAt, beforeDateISO),
        isNull(tryOnJobs.deletedAt)
      )
    );

  return result.rowsAffected;
}
