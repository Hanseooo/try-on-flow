import { auth } from "@clerk/nextjs/server";
import { WardrobeGrid } from "@/components/wardrobe/WardrobeGrid";
import { resolveUserByClerkId } from "@/lib/auth/resolve-user";
import { listWardrobeItems } from "@/lib/db/queries/wardrobe";

export default async function WardrobePage() {
  const { userId } = await auth();

  if (!userId) {
    return <p className="text-sm text-[var(--muted-foreground)]">Sign in to view your wardrobe.</p>;
  }

  const user = await resolveUserByClerkId(userId);
  const items = await listWardrobeItems(user.id);

  return (
    <section className="space-y-4">
      <h1 className="text-4xl">Wardrobe</h1>
      <p className="text-sm text-[var(--muted-foreground)]">
        Save and reuse clothing items from your try-on results.
      </p>
      <WardrobeGrid
        initialItems={items.map((item) => ({
          id: item.id,
          name: item.name,
          imageUrl: item.imageUrl,
          category: item.category,
          size: item.size,
          tags: item.tags,
        }))}
      />
    </section>
  );
}
