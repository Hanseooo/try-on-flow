import { auth } from "@clerk/nextjs/server";
import { TryOnWizard } from "@/components/tryon/TryOnWizard";
import { resolveUserByClerkId } from "@/lib/auth/resolve-user";
import { getDefaultAvatar } from "@/lib/db/queries/avatars";
import { getDailyUsageSnapshot } from "@/lib/db/queries/daily-usage";
import { listWardrobeItems } from "@/lib/db/queries/wardrobe";

export default async function TryOnPage() {
  const { userId } = await auth();

  if (!userId) {
    return <p className="text-sm text-[var(--muted-foreground)]">Sign in to start a try-on.</p>;
  }

  const user = await resolveUserByClerkId(userId);
  const avatar = await getDefaultAvatar(user.id);
  const usage = await getDailyUsageSnapshot(user.id);
  const wardrobeItems = await listWardrobeItems(user.id);

  return (
    <section className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-4xl">Try On</h1>
      <p className="text-sm text-[var(--muted-foreground)]">
        Upload a person photo and a clothing image, then generate your try-on.
      </p>

      <TryOnWizard
        avatar={
          avatar?.imageUrl
            ? {
                imageUrl: avatar.imageUrl,
                isValidated: avatar.isValidated,
                validationReason: avatar.validationReason,
              }
            : null
        }
        wardrobeItems={wardrobeItems.map((item) => ({
          id: item.id,
          name: item.name,
          imageUrl: item.imageUrl,
          category: item.category,
        }))}
        usage={usage}
        measurements={{
          height: avatar?.height ?? null,
          weight: avatar?.weight ?? null,
          chest: avatar?.chest ?? null,
          waist: avatar?.waist ?? null,
          hips: avatar?.hips ?? null,
          bodyType: avatar?.bodyType ?? null,
          heightUnit: avatar?.heightUnit ?? null,
          weightUnit: avatar?.weightUnit ?? null,
        }}
      />
    </section>
  );
}
