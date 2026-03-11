import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { resolveUserByClerkId } from "@/lib/auth/resolve-user";
import {
  deleteWardrobeItem,
  getWardrobeItemById,
  updateWardrobeItem,
} from "@/lib/db/queries/wardrobe";
import type { ClothingCategory } from "@/types";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await resolveUserByClerkId(userId);
  const { id } = await context.params;
  const body = (await request.json()) as {
    name?: string;
    category?: ClothingCategory;
    size?: string;
    dimensions?: string;
    tags?: string;
  };

  const existing = await getWardrobeItemById(user.id, id);

  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updated = await updateWardrobeItem(user.id, id, {
    name: body.name,
    category: body.category,
    size: body.size,
    dimensions: body.dimensions,
    tags: body.tags,
  });

  return NextResponse.json({ item: updated });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await resolveUserByClerkId(userId);
  const { id } = await context.params;

  const deleted = await deleteWardrobeItem(user.id, id);

  if (!deleted) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
