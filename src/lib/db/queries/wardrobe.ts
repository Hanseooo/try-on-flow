import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { clothingItems } from "@/lib/db/schema";
import { WARDROBE_ITEM_LIMIT } from "@/lib/constants";
import type { ClothingCategory } from "@/types";

type ClothingItemInput = {
  userId: string;
  name?: string | null;
  imageUrl: string;
  sourceUrl?: string | null;
  category?: ClothingCategory | null;
  size?: string | null;
  dimensions?: string | null;
  tags?: string | null;
};

export async function getWardrobeCount(userId: string) {
  const result = await db
    .select({ count: sql<number>`count(*)` })
    .from(clothingItems)
    .where(eq(clothingItems.userId, userId));

  return result[0]?.count ?? 0;
}

export async function listWardrobeItems(userId: string) {
  return db.query.clothingItems.findMany({
    where: eq(clothingItems.userId, userId),
    orderBy: [desc(clothingItems.createdAt)],
  });
}

export async function getWardrobeItemById(userId: string, itemId: string) {
  return (
    (await db.query.clothingItems.findFirst({
      where: and(eq(clothingItems.userId, userId), eq(clothingItems.id, itemId)),
    })) ?? null
  );
}

export async function findWardrobeItemByImageUrl(userId: string, imageUrl: string) {
  return (
    (await db.query.clothingItems.findFirst({
      where: and(eq(clothingItems.userId, userId), eq(clothingItems.imageUrl, imageUrl)),
    })) ?? null
  );
}

export async function createWardrobeItem(input: ClothingItemInput) {
  const count = await getWardrobeCount(input.userId);

  if (count >= WARDROBE_ITEM_LIMIT) {
    throw new Error("wardrobe_full");
  }

  const id = crypto.randomUUID();
  await db.insert(clothingItems).values({
    id,
    userId: input.userId,
    name: input.name ?? null,
    imageUrl: input.imageUrl,
    sourceUrl: input.sourceUrl ?? null,
    category: input.category ?? null,
    size: input.size ?? null,
    dimensions: input.dimensions ?? null,
    tags: input.tags ?? null,
  });

  return db.query.clothingItems.findFirst({ where: eq(clothingItems.id, id) });
}

export async function updateWardrobeItem(
  userId: string,
  itemId: string,
  patch: Partial<Pick<ClothingItemInput, "name" | "category" | "size" | "dimensions" | "tags">>
) {
  await db
    .update(clothingItems)
    .set({
      name: patch.name,
      category: patch.category,
      size: patch.size,
      dimensions: patch.dimensions,
      tags: patch.tags,
    })
    .where(and(eq(clothingItems.id, itemId), eq(clothingItems.userId, userId)));

  return db.query.clothingItems.findFirst({ where: eq(clothingItems.id, itemId) });
}

export async function deleteWardrobeItem(userId: string, itemId: string) {
  const result = await db
    .delete(clothingItems)
    .where(and(eq(clothingItems.id, itemId), eq(clothingItems.userId, userId)));

  return result.rowsAffected > 0;
}
