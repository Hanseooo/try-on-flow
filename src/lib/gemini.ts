import { env } from "@/lib/env";
import type { FitAnalysis } from "@/types";

type ValidationKind = "person" | "clothing";

type ValidationResult = {
  valid: boolean;
  reason: string;
  code?: string;
  retryable?: boolean;
};

type GenerateTryOnInput = {
  personImageUrl: string;
  clothingImageUrl: string;
  measurements: {
    height?: number | null;
    weight?: number | null;
    chest?: number | null;
    waist?: number | null;
    hips?: number | null;
    bodyType?: string | null;
    heightUnit?: string | null;
    weightUnit?: string | null;
  };
};

type GenerateTryOnResult = {
  imageBytes: Uint8Array;
  fitAnalysis: FitAnalysis;
};

const DEFAULT_VALIDATION_MODEL = "gemini-2.5-flash";
const DEFAULT_TRYON_MODEL = "gemini-2.0-flash-preview-image-generation";
const GEMINI_REQUEST_TIMEOUT_MS = 30000;
const IMAGE_FETCH_TIMEOUT_MS = 20000;

export class GeminiServiceError extends Error {
  code: string;
  retryable: boolean;
  status?: number;

  constructor(message: string, code: string, retryable: boolean, status?: number) {
    super(message);
    this.name = "GeminiServiceError";
    this.code = code;
    this.retryable = retryable;
    this.status = status;
  }
}

function getGeminiApiKey(): string {
  if (!env.GOOGLE_AI_API_KEY) {
    throw new Error("Missing GOOGLE_AI_API_KEY");
  }

  return env.GOOGLE_AI_API_KEY;
}

function getEndpoint(model: string): string {
  const apiKey = getGeminiApiKey();
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
}

function safeJsonParse<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function extractJsonObject(text: string): string | null {
  const fencedMatch = text.match(/```json\s*([\s\S]*?)\s*```/i);

  if (fencedMatch?.[1]) {
    return fencedMatch[1].trim();
  }

  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");

  if (start >= 0 && end > start) {
    return text.slice(start, end + 1).trim();
  }

  return null;
}

function normalizeValidationResult(parsed: unknown): ValidationResult {
  if (!parsed || typeof parsed !== "object") {
    return {
      valid: false,
      reason: "Could not validate image.",
    };
  }

  const maybe = parsed as {
    valid?: unknown;
    reason?: unknown;
    message?: unknown;
  };

  return {
    valid:
      typeof maybe.valid === "boolean"
        ? maybe.valid
        : typeof maybe.valid === "string"
          ? maybe.valid.toLowerCase() === "true"
          : false,
    reason:
      typeof maybe.reason === "string"
        ? maybe.reason
        : typeof maybe.message === "string"
          ? maybe.message
          : "Could not validate image.",
  };
}

type GeminiErrorPayload = {
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
};

async function parseGeminiError(response: Response): Promise<string> {
  const fallback = `Gemini request failed (${response.status})`;

  let payload: GeminiErrorPayload | null = null;
  try {
    payload = (await response.json()) as GeminiErrorPayload;
  } catch {
    return fallback;
  }

  const message = payload?.error?.message;
  const status = payload?.error?.status;

  if (response.status === 429 || response.status === 503) {
    return "AI is busy right now. Please try again in a moment.";
  }

  if (response.status === 401 || response.status === 403) {
    return "Gemini API key is missing or unauthorized.";
  }

  if (response.status === 404) {
    return `Gemini model not found or unavailable (${status ?? "NOT_FOUND"}).`;
  }

  return message ?? fallback;
}

async function parseGeminiErrorDetails(response: Response): Promise<GeminiServiceError> {
  const message = await parseGeminiError(response);

  if (response.status === 429 || response.status === 503) {
    return new GeminiServiceError(message, "gemini_rate_limited", true, response.status);
  }

  if (response.status >= 500) {
    return new GeminiServiceError("Something went wrong with AI validation. Please try again.", "gemini_server_error", true, response.status);
  }

  if (response.status === 401 || response.status === 403) {
    return new GeminiServiceError(message, "gemini_unauthorized", false, response.status);
  }

  if (response.status === 404) {
    return new GeminiServiceError(message, "gemini_model_unavailable", false, response.status);
  }

  return new GeminiServiceError(message, "gemini_bad_request", false, response.status);
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new GeminiServiceError("AI request timed out. Please try again.", "gemini_timeout", true);
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

async function callGeminiWithSingleRetry(
  model: string,
  requestBody: unknown
): Promise<Response> {
  const endpoint = getEndpoint(model);

  let response = await fetchWithTimeout(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(requestBody),
  }, GEMINI_REQUEST_TIMEOUT_MS);

  if (response.status !== 429) {
    return response;
  }

  await new Promise((resolve) => setTimeout(resolve, 2000));

  response = await fetchWithTimeout(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(requestBody),
  }, GEMINI_REQUEST_TIMEOUT_MS);

  return response;
}

async function fetchImageAsBase64(imageUrl: string): Promise<string> {
  const response = await fetchWithTimeout(imageUrl, {}, IMAGE_FETCH_TIMEOUT_MS);

  if (!response.ok) {
    throw new GeminiServiceError("Failed to fetch source image", "source_image_fetch_failed", true, response.status);
  }

  const bytes = new Uint8Array(await response.arrayBuffer());
  return Buffer.from(bytes).toString("base64");
}

export async function validateImageWithGemini(
  imageUrl: string,
  kind: ValidationKind
): Promise<ValidationResult> {
  const validationModel = env.GEMINI_VALIDATION_MODEL ?? DEFAULT_VALIDATION_MODEL;
  const base64 = await fetchImageAsBase64(imageUrl);
  const prompt =
    kind === "person"
      ? "Validate this person photo for virtual try-on. Return ONLY JSON with keys valid (boolean) and reason (string). Rules: visible human, upper/full body, clear lighting, no explicit content."
      : "Validate this clothing image for virtual try-on. Return ONLY JSON with keys valid (boolean) and reason (string). Rules: single clothing item, not worn by person, clear and unobstructed, no explicit content.";

  const requestBody = {
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inline_data: {
              mime_type: "image/jpeg",
              data: base64,
            },
          },
        ],
      },
    ],
  };

  const response = await callGeminiWithSingleRetry(validationModel, requestBody);

  if (!response.ok) {
    const geminiError = await parseGeminiErrorDetails(response);
    console.error("Gemini validation request failed", {
      model: validationModel,
      status: response.status,
      reason: geminiError.message,
      code: geminiError.code,
      retryable: geminiError.retryable,
    });

    return {
      valid: false,
      reason: geminiError.message,
      code: geminiError.code,
      retryable: geminiError.retryable,
    };
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };

  const text = data.candidates?.[0]?.content?.parts?.find((part) => part.text)?.text ?? "";
  const extractedJson = extractJsonObject(text);

  if (!extractedJson) {
    return {
      valid: false,
      reason: text.trim().length > 0 ? text.trim() : "Could not validate image.",
      code: "validation_unparseable",
      retryable: false,
    };
  }

  const parsed = safeJsonParse<unknown>(extractedJson, null);
  return normalizeValidationResult(parsed);
}

function defaultFitAnalysis(): FitAnalysis {
  return {
    fit: "Standard fit",
    length: "Looks true to size",
    suggestion: "Use your regular size as a baseline",
    styleTip: "Pair with neutral bottoms for balance",
  };
}

export async function generateTryOnWithGemini(
  input: GenerateTryOnInput
): Promise<GenerateTryOnResult> {
  const tryOnModel = env.GEMINI_TRYON_MODEL ?? DEFAULT_TRYON_MODEL;
  const personBase64 = await fetchImageAsBase64(input.personImageUrl);
  const clothingBase64 = await fetchImageAsBase64(input.clothingImageUrl);

  const generationPrompt = [
    "Create a realistic virtual try-on image.",
    "Use the first image as the person and apply the garment from the second image.",
    "Preserve body proportions and pose.",
    "Then provide fit analysis JSON with keys fit, length, suggestion, styleTip.",
    `Measurements context: ${JSON.stringify(input.measurements)}`,
  ].join(" ");

  const requestBody = {
    generationConfig: {
      responseModalities: ["TEXT", "IMAGE"],
    },
    contents: [
      {
        parts: [
          { text: generationPrompt },
          {
            inline_data: {
              mime_type: "image/jpeg",
              data: personBase64,
            },
          },
          {
            inline_data: {
              mime_type: "image/jpeg",
              data: clothingBase64,
            },
          },
        ],
      },
    ],
  };

  const response = await callGeminiWithSingleRetry(tryOnModel, requestBody);

  if (!response.ok) {
    const geminiError = await parseGeminiErrorDetails(response);
    console.error("Gemini generation request failed", {
      model: tryOnModel,
      status: response.status,
      reason: geminiError.message,
      code: geminiError.code,
      retryable: geminiError.retryable,
    });
    throw geminiError;
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{
          text?: string;
          inline_data?: {
            data?: string;
            mime_type?: string;
          };
          inlineData?: {
            data?: string;
            mimeType?: string;
          };
        }>;
      };
    }>;
    promptFeedback?: {
      blockReason?: string;
      blockReasonMessage?: string;
    };
  };

  const parts = data.candidates?.[0]?.content?.parts ?? [];
  const imagePart = parts.find((part) => part.inline_data?.data || part.inlineData?.data);
  const encodedImage = imagePart?.inline_data?.data ?? imagePart?.inlineData?.data;

  const textPayload = parts
    .map((part) => part.text)
    .filter((value): value is string => typeof value === "string" && value.length > 0)
    .join("\n");

  const fitAnalysisJson = extractJsonObject(textPayload);

  const fitAnalysis = fitAnalysisJson
    ? safeJsonParse<FitAnalysis>(fitAnalysisJson, defaultFitAnalysis())
    : defaultFitAnalysis();

  if (encodedImage) {
    return {
      imageBytes: new Uint8Array(Buffer.from(encodedImage, "base64")),
      fitAnalysis,
    };
  }

  const blockReason = data.promptFeedback?.blockReasonMessage ?? data.promptFeedback?.blockReason;

  if (blockReason) {
    throw new GeminiServiceError(`Gemini did not return an image: ${blockReason}`, "generation_blocked", false);
  }

  throw new GeminiServiceError("Gemini did not return a generated image.", "generation_missing_image", true);
}
