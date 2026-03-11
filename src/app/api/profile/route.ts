import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import {
  createAvatar,
  getDefaultAvatar,
  updateAvatar,
} from "@/lib/db/queries/avatars";
import {
  setDefaultAvatarId,
} from "@/lib/db/queries/users";
import { uploadImageToBlob } from "@/lib/blob";
import { resolveUserByClerkId } from "@/lib/auth/resolve-user";
import { validateImageWithGemini } from "@/lib/gemini";
import { ImagePreflightError, preflightImageFile } from "@/lib/images/preflight";
import type { BodyType, HeightUnit, WeightUnit } from "@/types";

function parseNumber(value: FormDataEntryValue | null): number | null {
  if (typeof value !== "string" || value.trim().length === 0) {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export async function GET() {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await resolveUserByClerkId(userId);

  const avatar = await getDefaultAvatar(user.id);

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      onboardingComplete: user.onboardingComplete,
    },
    avatar,
  });
}

export async function PATCH(request: Request) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await resolveUserByClerkId(userId);

  const formData = await request.formData();

  const name = (formData.get("name") as string) || "Me";
  const heightUnit = ((formData.get("heightUnit") as string) || "cm") as HeightUnit;
  const weightUnit = ((formData.get("weightUnit") as string) || "kg") as WeightUnit;
  const bodyType = ((formData.get("bodyType") as string) || "average") as BodyType;

  const height = parseNumber(formData.get("height"));
  const weight = parseNumber(formData.get("weight"));
  const chest = parseNumber(formData.get("chest"));
  const waist = parseNumber(formData.get("waist"));
  const hips = parseNumber(formData.get("hips"));

  const avatarFile = formData.get("avatar");
  let uploadedAvatarUrl: string | null = null;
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

    uploadedAvatarUrl = await uploadImageToBlob(avatarFile, {
      folder: `avatars/${user.id}`,
    });

    const validation = await validateImageWithGemini(uploadedAvatarUrl, "person");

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
        name,
        imageUrl: uploadedAvatarUrl ?? existingAvatar.imageUrl,
        height,
        weight,
        heightUnit,
        weightUnit,
        bodyType,
        chest,
        waist,
        hips,
        isValidated: uploadedAvatarUrl ? avatarValidation.isValidated : existingAvatar.isValidated,
        validationReason: uploadedAvatarUrl
          ? avatarValidation.validationReason
          : existingAvatar.validationReason,
        validatedAt: uploadedAvatarUrl ? avatarValidation.validatedAt : existingAvatar.validatedAt,
      })
    : await createAvatar({
        userId: user.id,
        name,
        imageUrl: uploadedAvatarUrl,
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

  return NextResponse.json({ success: true, avatar });
}
