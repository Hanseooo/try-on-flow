import { auth, clerkClient } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { createAvatar, getDefaultAvatar, updateAvatar } from "@/lib/db/queries/avatars";
import { resolveUserByClerkId } from "@/lib/auth/resolve-user";
import { setDefaultAvatarId, setOnboardingComplete } from "@/lib/db/queries/users";
import { uploadImageToBlob } from "@/lib/blob";
import type { BodyType, HeightUnit, WeightUnit } from "@/types";
import { validateImageWithGemini } from "@/lib/gemini";
import { ImagePreflightError, preflightImageFile } from "@/lib/images/preflight";

function parseNumber(value: FormDataEntryValue | null): number | null {
  if (typeof value !== "string" || value.trim().length === 0) {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export async function POST(request: Request) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();

  const heightUnit = (formData.get("heightUnit") as HeightUnit) ?? "cm";
  const weightUnit = (formData.get("weightUnit") as WeightUnit) ?? "kg";
  const bodyType = (formData.get("bodyType") as BodyType) ?? "average";

  const height = parseNumber(formData.get("height"));
  const weight = parseNumber(formData.get("weight"));
  const chest = parseNumber(formData.get("chest"));
  const waist = parseNumber(formData.get("waist"));
  const hips = parseNumber(formData.get("hips"));

  const user = await resolveUserByClerkId(userId);

  const avatarFile = formData.get("avatar");
  let avatarUrl: string | null = null;
  let avatarValidation = {
    isValidated: false,
    validationReason: "No avatar uploaded.",
    validatedAt: null as string | null,
  };

  if (avatarFile instanceof File && avatarFile.size > 0) {
    try {
      await preflightImageFile(avatarFile);
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "Invalid avatar image" },
        { status: error instanceof ImagePreflightError ? error.status : 400 }
      );
    }

    avatarUrl = await uploadImageToBlob(avatarFile, {
      folder: `avatars/${user.id}`,
    });

    const validation = await validateImageWithGemini(avatarUrl, "person");

    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.reason, code: validation.code ?? "avatar_validation_failed" },
        { status: validation.retryable ? 503 : 400 }
      );
    }

    avatarValidation = {
      isValidated: validation.valid,
      validationReason: validation.reason,
      validatedAt: new Date().toISOString(),
    };
  }

  const existingAvatar = await getDefaultAvatar(user.id);

  const avatar = existingAvatar
    ? await updateAvatar(existingAvatar.id, {
        imageUrl: avatarUrl ?? existingAvatar.imageUrl,
        height,
        weight,
        heightUnit,
        weightUnit,
        bodyType,
        chest,
        waist,
        hips,
        isValidated: avatarUrl ? avatarValidation.isValidated : existingAvatar.isValidated,
        validationReason: avatarUrl
          ? avatarValidation.validationReason
          : existingAvatar.validationReason,
        validatedAt: avatarUrl ? avatarValidation.validatedAt : existingAvatar.validatedAt,
      })
    : await createAvatar({
        userId: user.id,
        name: "Me",
        imageUrl: avatarUrl,
        height,
        weight,
        heightUnit,
        weightUnit,
        bodyType,
        chest,
        waist,
        hips,
        isValidated: avatarValidation.isValidated,
        validationReason: avatarValidation.validationReason,
        validatedAt: avatarValidation.validatedAt,
        isDefault: true,
      });

  if (!avatar) {
    return NextResponse.json({ error: "Failed to save avatar" }, { status: 500 });
  }

  await setDefaultAvatarId(userId, avatar.id);
  await setOnboardingComplete(userId, true);

  const client = await clerkClient();
  await client.users.updateUserMetadata(userId, {
    publicMetadata: {
      onboardingComplete: true,
      onboarding_complete: true,
    },
  });

  return NextResponse.json({ success: true, avatarId: avatar.id });
}
