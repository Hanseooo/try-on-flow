import { put } from "@vercel/blob";

type UploadOptions = {
  folder: string;
};

function sanitizeFileName(fileName: string): string {
  return fileName.toLowerCase().replace(/[^a-z0-9.-]/g, "-");
}

export async function uploadImageToBlob(file: File, options: UploadOptions): Promise<string> {
  if (!process.env.BLOB_READ_WRITE_TOKEN && process.env.NODE_ENV !== "production") {
    throw new Error("Missing BLOB_READ_WRITE_TOKEN for local upload");
  }

  const safeName = sanitizeFileName(file.name || "image");
  const path = `${options.folder}/${crypto.randomUUID()}-${safeName}`;

  const { url } = await put(path, file, {
    access: "public",
    addRandomSuffix: false,
  });

  return url;
}

export async function uploadBufferToBlob(
  buffer: Uint8Array,
  options: UploadOptions & { extension?: "png" | "jpg" | "webp" }
): Promise<string> {
  if (!process.env.BLOB_READ_WRITE_TOKEN && process.env.NODE_ENV !== "production") {
    throw new Error("Missing BLOB_READ_WRITE_TOKEN for local upload");
  }

  const extension = options.extension ?? "png";
  const path = `${options.folder}/${crypto.randomUUID()}.${extension}`;
  const mimeType =
    extension === "jpg"
      ? "image/jpeg"
      : extension === "webp"
        ? "image/webp"
        : "image/png";

  const { url } = await put(path, Buffer.from(buffer), {
    access: "public",
    addRandomSuffix: false,
    contentType: mimeType,
  });

  return url;
}
