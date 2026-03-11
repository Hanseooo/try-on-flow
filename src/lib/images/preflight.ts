import { MAX_IMAGE_SIZE_BYTES } from "@/lib/constants";

const ACCEPTED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MIN_IMAGE_DIMENSION = 300;
const URL_TIMEOUT_MS = 10000;

export class ImagePreflightError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "ImagePreflightError";
    this.status = status;
  }
}

export type PreflightResult = {
  mimeType: string;
  width: number;
  height: number;
  size: number;
};

function normalizeMime(contentType: string | null): string {
  if (!contentType) {
    return "";
  }

  return contentType.split(";")[0]?.trim().toLowerCase() ?? "";
}

function parsePngDimensions(bytes: Uint8Array): { width: number; height: number } | null {
  if (
    bytes.length < 24 ||
    bytes[0] !== 0x89 ||
    bytes[1] !== 0x50 ||
    bytes[2] !== 0x4e ||
    bytes[3] !== 0x47
  ) {
    return null;
  }

  const width = (bytes[16] << 24) | (bytes[17] << 16) | (bytes[18] << 8) | bytes[19];
  const height = (bytes[20] << 24) | (bytes[21] << 16) | (bytes[22] << 8) | bytes[23];

  return { width, height };
}

function parseJpegDimensions(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return null;
  }

  let offset = 2;
  while (offset + 9 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset += 1;
      continue;
    }

    const marker = bytes[offset + 1];
    if (marker === 0xd9 || marker === 0xda) {
      break;
    }

    const blockLength = (bytes[offset + 2] << 8) | bytes[offset + 3];
    if (blockLength < 2 || offset + blockLength + 2 > bytes.length) {
      break;
    }

    const isSofMarker =
      marker >= 0xc0 &&
      marker <= 0xcf &&
      marker !== 0xc4 &&
      marker !== 0xc8 &&
      marker !== 0xcc;

    if (isSofMarker) {
      const height = (bytes[offset + 5] << 8) | bytes[offset + 6];
      const width = (bytes[offset + 7] << 8) | bytes[offset + 8];
      return { width, height };
    }

    offset += blockLength + 2;
  }

  return null;
}

function parseWebpDimensions(bytes: Uint8Array): { width: number; height: number } | null {
  if (
    bytes.length < 30 ||
    String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) !== "RIFF" ||
    String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]) !== "WEBP"
  ) {
    return null;
  }

  const chunkType = String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15]);

  if (chunkType === "VP8 ") {
    const width = bytes[26] | ((bytes[27] & 0x3f) << 8);
    const height = bytes[28] | ((bytes[29] & 0x3f) << 8);
    return { width, height };
  }

  if (chunkType === "VP8L") {
    const b0 = bytes[21];
    const b1 = bytes[22];
    const b2 = bytes[23];
    const b3 = bytes[24];
    const width = 1 + (b0 | ((b1 & 0x3f) << 8));
    const height = 1 + (((b1 & 0xc0) >> 6) | (b2 << 2) | ((b3 & 0x0f) << 10));
    return { width, height };
  }

  if (chunkType === "VP8X") {
    const width = 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16));
    const height = 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16));
    return { width, height };
  }

  return null;
}

function parseImageDimensions(mimeType: string, bytes: Uint8Array): { width: number; height: number } {
  const dimensions =
    mimeType === "image/png"
      ? parsePngDimensions(bytes)
      : mimeType === "image/webp"
        ? parseWebpDimensions(bytes)
        : parseJpegDimensions(bytes);

  if (!dimensions || dimensions.width <= 0 || dimensions.height <= 0) {
    throw new ImagePreflightError("We couldn't read this image. Please upload a valid JPG, PNG, or WebP.");
  }

  return dimensions;
}

function ensureMimeType(mimeType: string) {
  if (!ACCEPTED_IMAGE_TYPES.has(mimeType)) {
    throw new ImagePreflightError("Please upload a JPG, PNG, or WebP image.");
  }
}

function ensureSize(size: number) {
  if (size > MAX_IMAGE_SIZE_BYTES) {
    throw new ImagePreflightError("Image must be under 5MB.");
  }
}

function ensureMinDimensions(width: number, height: number) {
  if (width < MIN_IMAGE_DIMENSION || height < MIN_IMAGE_DIMENSION) {
    throw new ImagePreflightError("Image is too small. Use a clearer, larger photo.");
  }
}

export async function preflightImageFile(file: File): Promise<PreflightResult> {
  const mimeType = normalizeMime(file.type);
  ensureMimeType(mimeType);
  ensureSize(file.size);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const { width, height } = parseImageDimensions(mimeType, bytes);
  ensureMinDimensions(width, height);

  return {
    mimeType,
    width,
    height,
    size: file.size,
  };
}

async function fetchWithTimeout(input: string, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), URL_TIMEOUT_MS);

  try {
    return await fetch(input, {
      ...init,
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new ImagePreflightError("This URL took too long to respond. Please try another image link.");
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function mapUrlFailure() {
  return new ImagePreflightError("This URL couldn't be reached. Check the link and try again.");
}

export async function preflightImageUrl(url: string): Promise<PreflightResult> {
  const trimmed = url.trim();
  if (trimmed.length === 0) {
    throw new ImagePreflightError("Enter an image URL first.");
  }

  let headResponse: Response | null = null;
  try {
    headResponse = await fetchWithTimeout(trimmed, { method: "HEAD" });
  } catch {
    headResponse = null;
  }

  if (headResponse && headResponse.ok) {
    const mimeType = normalizeMime(headResponse.headers.get("content-type"));
    if (!mimeType.startsWith("image/")) {
      throw new ImagePreflightError(
        "This link doesn't point to an image. Paste a direct image URL ending in .jpg, .png, or .webp."
      );
    }

    ensureMimeType(mimeType);

    const contentLength = Number(headResponse.headers.get("content-length") ?? "0");
    if (contentLength > 0) {
      ensureSize(contentLength);
    }
  }

  let response: Response;
  try {
    response = await fetchWithTimeout(trimmed);
  } catch {
    throw mapUrlFailure();
  }

  if (!response.ok) {
    throw mapUrlFailure();
  }

  const mimeType = normalizeMime(response.headers.get("content-type"));
  if (!mimeType.startsWith("image/")) {
    throw new ImagePreflightError(
      "This link doesn't point to an image. Paste a direct image URL ending in .jpg, .png, or .webp."
    );
  }

  ensureMimeType(mimeType);

  const bytes = new Uint8Array(await response.arrayBuffer());
  ensureSize(bytes.byteLength);
  const { width, height } = parseImageDimensions(mimeType, bytes);
  ensureMinDimensions(width, height);

  return {
    mimeType,
    width,
    height,
    size: bytes.byteLength,
  };
}
