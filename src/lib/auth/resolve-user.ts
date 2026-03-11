import { currentUser } from "@clerk/nextjs/server";
import { getUserByClerkId, upsertUserFromClerk } from "@/lib/db/queries/users";

export async function resolveUserByClerkId(clerkId: string) {
  const existing = await getUserByClerkId(clerkId);

  if (existing) {
    return existing;
  }

  const user = await currentUser();
  const email = user?.emailAddresses[0]?.emailAddress;

  if (!email) {
    throw new Error("Could not resolve signed-in user email.");
  }

  return upsertUserFromClerk({ clerkId, email });
}
