import { defineConfig } from "drizzle-kit";
import { config as loadEnv } from "dotenv";

loadEnv({ path: ".env.local" });

const tursoUrl = process.env.TURSO_DATABASE_URL;
const tursoAuthToken = process.env.TURSO_AUTH_TOKEN;
const hasTursoCredentials = Boolean(tursoUrl && tursoAuthToken);

const shared = {
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle/migrations",
} as const;

export default hasTursoCredentials
  ? defineConfig({
      ...shared,
      dialect: "turso",
      dbCredentials: {
        url: tursoUrl!,
        authToken: tursoAuthToken!,
      },
    })
  : defineConfig({
      ...shared,
      dialect: "sqlite",
      dbCredentials: {
        url: "file:./tryonflow.local.db",
      },
    });
