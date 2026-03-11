import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { avatars } from "@/lib/db/schema";
import type { BodyType, HeightUnit, WeightUnit } from "@/types";

type AvatarInput = {
  userId: string;
  name?: string;
  imageUrl?: string | null;
  height?: number | null;
  weight?: number | null;
  heightUnit?: HeightUnit;
  weightUnit?: WeightUnit;
  bodyType?: BodyType | null;
  chest?: number | null;
  waist?: number | null;
  hips?: number | null;
  isValidated?: boolean;
  validationReason?: string | null;
  validatedAt?: string | null;
  isDefault?: boolean;
};

export async function getDefaultAvatar(userId: string) {
  return (
    (await db.query.avatars.findFirst({
      where: and(eq(avatars.userId, userId), eq(avatars.isDefault, true)),
    })) ?? null
  );
}

export async function getAvatarById(avatarId: string) {
  return (await db.query.avatars.findFirst({ where: eq(avatars.id, avatarId) })) ?? null;
}

export async function createAvatar(input: AvatarInput) {
  const id = crypto.randomUUID();

  await db.insert(avatars).values({
    id,
    userId: input.userId,
    name: input.name ?? "Me",
    imageUrl: input.imageUrl ?? null,
    height: input.height ?? null,
    weight: input.weight ?? null,
    heightUnit: input.heightUnit ?? "cm",
    weightUnit: input.weightUnit ?? "kg",
    bodyType: input.bodyType ?? null,
    chest: input.chest ?? null,
    waist: input.waist ?? null,
    hips: input.hips ?? null,
    isValidated: input.isValidated ?? false,
    validationReason: input.validationReason ?? null,
    validatedAt: input.validatedAt ?? null,
    isDefault: input.isDefault ?? true,
  });

  return db.query.avatars.findFirst({ where: eq(avatars.id, id) });
}

export async function updateAvatar(avatarId: string, input: Omit<AvatarInput, "userId">) {
  await db
    .update(avatars)
    .set({
      name: input.name,
      imageUrl: input.imageUrl,
      height: input.height,
      weight: input.weight,
      heightUnit: input.heightUnit,
      weightUnit: input.weightUnit,
      bodyType: input.bodyType,
      chest: input.chest,
      waist: input.waist,
      hips: input.hips,
      isValidated: input.isValidated,
      validationReason: input.validationReason,
      validatedAt: input.validatedAt,
      isDefault: input.isDefault,
    })
    .where(eq(avatars.id, avatarId));

  return db.query.avatars.findFirst({ where: eq(avatars.id, avatarId) });
}
