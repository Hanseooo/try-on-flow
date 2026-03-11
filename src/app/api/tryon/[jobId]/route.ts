import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { resolveUserByClerkId } from "@/lib/auth/resolve-user";
import { softDeleteTryOnJob } from "@/lib/db/queries/tryon";

type RouteContext = {
  params: Promise<{ jobId: string }>;
};

export async function DELETE(_request: Request, context: RouteContext) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await resolveUserByClerkId(userId);
  const { jobId } = await context.params;
  const deleted = await softDeleteTryOnJob(jobId, user.id);

  if (!deleted) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
