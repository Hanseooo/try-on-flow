import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { uploadBufferToBlob, uploadImageToBlob } from "@/lib/blob";
import { hasRemainingDailyQuota, incrementDailyUsage } from "@/lib/db/queries/daily-usage";
import { resolveUserByClerkId } from "@/lib/auth/resolve-user";
import {
  createTryOnJob,
  reclaimFailedTryOnCapacity,
  updateTryOnJob,
} from "@/lib/db/queries/tryon";
import { getDefaultAvatar } from "@/lib/db/queries/avatars";
import { GeminiServiceError, generateTryOnWithGemini } from "@/lib/gemini";
import {
  ImagePreflightError,
  preflightImageFile,
  preflightImageUrl,
} from "@/lib/images/preflight";

type NumericMaybe = number | null;

function parseNumber(input: FormDataEntryValue | null): NumericMaybe {
  if (typeof input !== "string" || input.trim().length === 0) {
    return null;
  }

  const parsed = Number(input);
  return Number.isFinite(parsed) ? parsed : null;
}

async function resolveImageUrl(
  entry: FormDataEntryValue | null,
  userId: string,
  folder: "person" | "clothing"
) {
  if (!(entry instanceof File)) {
    throw new Error(`Missing ${folder} image`);
  }

  await preflightImageFile(entry);

  return uploadImageToBlob(entry, {
    folder: `tryon/${userId}/${folder}`,
  });
}

async function resolveInputImageUrl(
  canonicalImageUrl: FormDataEntryValue | null,
  fileEntry: FormDataEntryValue | null,
  imageUrlEntry: FormDataEntryValue | null,
  userId: string,
  folder: "person" | "clothing"
) {
  const canonicalUrl =
    typeof canonicalImageUrl === "string" ? canonicalImageUrl.trim() : "";

  if (canonicalUrl.length > 0) {
    await preflightImageUrl(canonicalUrl);
    return canonicalUrl;
  }

  if (fileEntry instanceof File) {
    return resolveImageUrl(fileEntry, userId, folder);
  }

  const imageUrl = typeof imageUrlEntry === "string" ? imageUrlEntry.trim() : "";

  if (imageUrl.length === 0) {
    throw new Error(`Please provide a ${folder} image or URL.`);
  }

  await preflightImageUrl(imageUrl);
  return imageUrl;
}

export async function POST(request: Request) {
  const { userId: clerkId } = await auth();

  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await resolveUserByClerkId(clerkId);
  const hasQuota = await hasRemainingDailyQuota(user.id);

  if (!hasQuota) {
    return NextResponse.json({ error: "daily_limit_reached" }, { status: 429 });
  }

  const formData = await request.formData();

  let jobId: string | null = null;

  try {
    const personImageUrl = await resolveInputImageUrl(
      formData.get("personImageUrl"),
      formData.get("personImage"),
      formData.get("personImageUrl"),
      user.id,
      "person"
    );
    const clothingImageUrl = await resolveInputImageUrl(
      formData.get("clothingImageUrl"),
      formData.get("clothingImage"),
      formData.get("clothingImageUrl"),
      user.id,
      "clothing"
    );

    const avatar = await getDefaultAvatar(user.id);
    let cleanupApplied = false;
    let job = null;

    try {
      job = await createTryOnJob({
        userId: user.id,
        avatarId: avatar?.id ?? null,
        personImageUrl,
        clothingImageUrl,
        mode: "quick",
        status: "processing",
      });
    } catch (error) {
      if (error instanceof Error && error.message === "tryon_history_full") {
        const reclaimed = await reclaimFailedTryOnCapacity(user.id);
        cleanupApplied = reclaimed > 0;

        if (reclaimed > 0) {
          job = await createTryOnJob({
            userId: user.id,
            avatarId: avatar?.id ?? null,
            personImageUrl,
            clothingImageUrl,
            mode: "quick",
            status: "processing",
          });
        }
      }
    }

    if (!job) {
      return NextResponse.json(
        {
          error: "Your history is full (50/50). Delete old try-ons from your dashboard to continue.",
          code: "tryon_history_full",
          retryable: false,
        },
        { status: 409 }
      );
    }

    jobId = job.id;

    const generation = await generateTryOnWithGemini({
      personImageUrl,
      clothingImageUrl,
      measurements: {
        height: parseNumber(formData.get("height")),
        weight: parseNumber(formData.get("weight")),
        chest: parseNumber(formData.get("chest")),
        waist: parseNumber(formData.get("waist")),
        hips: parseNumber(formData.get("hips")),
        bodyType: (formData.get("bodyType") as string) ?? null,
        heightUnit: (formData.get("heightUnit") as string) ?? null,
        weightUnit: (formData.get("weightUnit") as string) ?? null,
      },
    });

    const resultImageUrl = await uploadBufferToBlob(generation.imageBytes, {
      folder: `tryon/${user.id}/result`,
      extension: "png",
    });

    await updateTryOnJob(job.id, {
      status: "done",
      resultImageUrl,
      fitAnalysis: generation.fitAnalysis,
      errorMessage: null,
    });

    await incrementDailyUsage(user.id);

    return NextResponse.json({
      jobId: job.id,
      resultImageUrl,
      fitAnalysis: generation.fitAnalysis,
      warning: cleanupApplied ? "Older failed try-ons were removed to make space." : null,
    });
  } catch (error) {
    if (jobId) {
      await updateTryOnJob(jobId, {
        status: "failed",
        errorMessage: error instanceof Error ? error.message : "Generation failed",
      });
    }

    if (error instanceof ImagePreflightError) {
      return NextResponse.json(
        {
          error: error.message,
          code: "image_preflight_failed",
          retryable: false,
        },
        { status: error.status }
      );
    }

    if (error instanceof GeminiServiceError) {
      return NextResponse.json(
        {
          error: error.message,
          code: error.code,
          retryable: error.retryable,
        },
        { status: error.retryable ? 503 : 400 }
      );
    }

    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to generate try-on. Please try again.",
        code: "tryon_generation_failed",
        retryable: true,
      },
      { status: 400 }
    );
  }
}
