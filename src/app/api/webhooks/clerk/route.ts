import { Webhook } from "svix";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import {
  deleteUserByClerkId,
  upsertUserFromClerk,
} from "@/lib/db/queries/users";

type ClerkUserPayload = {
  id?: string;
  email_addresses?: Array<{
    email_address?: string;
  }>;
};

type ClerkWebhookEvent = {
  type: string;
  data: ClerkUserPayload;
};

function getPrimaryEmail(data: ClerkUserPayload): string | null {
  const firstEmail = data.email_addresses?.[0]?.email_address;
  return firstEmail ?? null;
}

export async function POST(req: Request) {
  const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;

  if (!webhookSecret) {
    return NextResponse.json(
      { error: "Missing CLERK_WEBHOOK_SECRET" },
      { status: 500 }
    );
  }

  const requestHeaders = await headers();
  const svixId = requestHeaders.get("svix-id");
  const svixTimestamp = requestHeaders.get("svix-timestamp");
  const svixSignature = requestHeaders.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    return NextResponse.json(
      { error: "Missing Svix webhook headers" },
      { status: 400 }
    );
  }

  const payload = await req.text();
  const webhook = new Webhook(webhookSecret);

  let event: ClerkWebhookEvent;
  try {
    event = webhook.verify(payload, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    }) as ClerkWebhookEvent;
  } catch {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
  }

  if (event.type === "user.created") {
    const clerkId = event.data.id;
    const email = getPrimaryEmail(event.data);

    if (!clerkId || !email) {
      return NextResponse.json(
        { error: "Invalid user.created payload" },
        { status: 400 }
      );
    }

    await upsertUserFromClerk({ clerkId, email });
  }

  if (event.type === "user.deleted") {
    const clerkId = event.data.id;

    if (clerkId) {
      await deleteUserByClerkId(clerkId);
    }
  }

  return NextResponse.json({ received: true });
}
