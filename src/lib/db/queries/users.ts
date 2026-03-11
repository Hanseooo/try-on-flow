import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";

type UpsertUserInput = {
  clerkId: string;
  email: string;
};

export async function getUserByClerkId(clerkId: string) {
  const user = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkId),
  });

  return user ?? null;
}

export async function upsertUserFromClerk(input: UpsertUserInput) {
  const existing = await getUserByClerkId(input.clerkId);

  if (existing) {
    await db
      .update(users)
      .set({ email: input.email })
      .where(eq(users.clerkId, input.clerkId));

    return {
      ...existing,
      email: input.email,
    };
  }

  const created = {
    id: crypto.randomUUID(),
    clerkId: input.clerkId,
    email: input.email,
  };

  await db.insert(users).values(created);

  return {
    ...created,
    defaultAvatarId: null,
    onboardingComplete: false,
    createdAt: new Date().toISOString(),
  };
}

export async function setOnboardingComplete(clerkId: string, onboardingComplete: boolean) {
  await db
    .update(users)
    .set({ onboardingComplete })
    .where(eq(users.clerkId, clerkId));

  return getUserByClerkId(clerkId);
}

export async function setDefaultAvatarId(clerkId: string, defaultAvatarId: string) {
  await db
    .update(users)
    .set({ defaultAvatarId })
    .where(eq(users.clerkId, clerkId));

  return getUserByClerkId(clerkId);
}

export async function deleteUserByClerkId(clerkId: string) {
  const result = await db.delete(users).where(eq(users.clerkId, clerkId));
  return result.rowsAffected > 0;
}
