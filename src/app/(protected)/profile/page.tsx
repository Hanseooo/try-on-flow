import { auth } from "@clerk/nextjs/server";
import { ProfileEditor } from "@/components/profile/ProfileEditor";
import { getDefaultAvatar } from "@/lib/db/queries/avatars";
import { getUserByClerkId } from "@/lib/db/queries/users";

export default async function ProfilePage() {
  const { userId } = await auth();

  if (!userId) {
    return <p className="text-sm text-[var(--muted-foreground)]">Sign in to view your profile.</p>;
  }

  const user = await getUserByClerkId(userId);

  if (!user) {
    return <p className="text-sm text-[var(--muted-foreground)]">User profile not found.</p>;
  }

  const avatar = await getDefaultAvatar(user.id);

  return (
    <section className="space-y-4">
      <h1 className="text-4xl">Profile</h1>
      <p className="text-sm text-[var(--muted-foreground)]">
        Update your avatar, measurements, and units.
      </p>
      <ProfileEditor
        initial={{
          name: avatar?.name ?? "Me",
          imageUrl: avatar?.imageUrl ?? null,
          height: avatar?.height ?? null,
          weight: avatar?.weight ?? null,
          heightUnit: avatar?.heightUnit ?? "cm",
          weightUnit: avatar?.weightUnit ?? "kg",
          bodyType: avatar?.bodyType ?? null,
          chest: avatar?.chest ?? null,
          waist: avatar?.waist ?? null,
          hips: avatar?.hips ?? null,
        }}
      />
    </section>
  );
}
