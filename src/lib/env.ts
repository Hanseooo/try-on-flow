export function getRequiredEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

export const env = {
  TURSO_DATABASE_URL: process.env.TURSO_DATABASE_URL,
  TURSO_AUTH_TOKEN: process.env.TURSO_AUTH_TOKEN,
  CLERK_WEBHOOK_SECRET: process.env.CLERK_WEBHOOK_SECRET,
  GOOGLE_AI_API_KEY: process.env.GOOGLE_AI_API_KEY,
  GEMINI_VALIDATION_MODEL: process.env.GEMINI_VALIDATION_MODEL,
  GEMINI_TRYON_MODEL: process.env.GEMINI_TRYON_MODEL,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
} as const;

export const hasTursoConfig =
  Boolean(env.TURSO_DATABASE_URL) && Boolean(env.TURSO_AUTH_TOKEN);
