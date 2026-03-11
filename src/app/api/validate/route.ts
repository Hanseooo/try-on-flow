import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { uploadImageToBlob } from "@/lib/blob";
import { validateImageWithGemini } from "@/lib/gemini";
import {
  ImagePreflightError,
  preflightImageFile,
  preflightImageUrl,
} from "@/lib/images/preflight";

export async function POST(request: Request) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const kind = formData.get("kind");
  const imageFile = formData.get("image");
  const imageUrl = formData.get("imageUrl");

  if (kind !== "person" && kind !== "clothing") {
    return NextResponse.json(
      { error: "kind must be either 'person' or 'clothing'" },
      { status: 400 }
    );
  }

  let sourceImageUrl: string;

  if (typeof imageUrl === "string" && imageUrl.trim().length > 0) {
    try {
      await preflightImageUrl(imageUrl);
      sourceImageUrl = imageUrl;
    } catch (error) {
      return NextResponse.json(
        {
          valid: false,
          reason: error instanceof Error ? error.message : "Invalid image URL",
          code: "image_preflight_failed",
          retryable: false,
        },
        { status: error instanceof ImagePreflightError ? error.status : 400 }
      );
    }
  } else if (imageFile instanceof File) {
    try {
      await preflightImageFile(imageFile);
    } catch (error) {
      return NextResponse.json(
        {
          valid: false,
          reason: error instanceof Error ? error.message : "Invalid image file",
          code: "image_preflight_failed",
          retryable: false,
        },
        { status: error instanceof ImagePreflightError ? error.status : 400 }
      );
    }

    sourceImageUrl = await uploadImageToBlob(imageFile, {
      folder: `validation/${userId}`,
    });
  } else {
    return NextResponse.json(
      { error: "Provide either image file or imageUrl" },
      { status: 400 }
    );
  }

  const result = await validateImageWithGemini(sourceImageUrl, kind);

  return NextResponse.json({
    ...result,
    imageUrl: sourceImageUrl,
    code: result.code ?? (result.valid ? "ok" : "validation_failed"),
    retryable: result.retryable ?? false,
  });
}
