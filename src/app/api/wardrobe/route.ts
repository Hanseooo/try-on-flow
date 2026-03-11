import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { resolveUserByClerkId } from "@/lib/auth/resolve-user";
import {
  createWardrobeItem,
  findWardrobeItemByImageUrl,
  listWardrobeItems,
} from "@/lib/db/queries/wardrobe";
import type { ClothingCategory } from "@/types";

export async function GET() {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await resolveUserByClerkId(userId);
  const items = await listWardrobeItems(user.id);

  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await resolveUserByClerkId(userId);
  const body = (await request.json()) as {
    name?: string;
    imageUrl?: string;
    sourceUrl?: string;
    category?: ClothingCategory;
    size?: string;
    dimensions?: string;
    tags?: string;
  };

  if (!body.imageUrl) {
    return NextResponse.json({ error: "imageUrl is required" }, { status: 400 });
  }

  const duplicate = await findWardrobeItemByImageUrl(user.id, body.imageUrl);

  let created;
  try {
    created = await createWardrobeItem({
      userId: user.id,
      name: body.name ?? null,
      imageUrl: body.imageUrl,
      sourceUrl: body.sourceUrl ?? null,
      category: body.category ?? null,
      size: body.size ?? null,
      dimensions: body.dimensions ?? null,
      tags: body.tags ?? null,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "wardrobe_full") {
      return NextResponse.json({ error: "wardrobe_full" }, { status: 409 });
    }

    return NextResponse.json({ error: "Failed to create wardrobe item" }, { status: 500 });
  }

  return NextResponse.json({
    item: created,
    duplicate: Boolean(duplicate),
  });
}
