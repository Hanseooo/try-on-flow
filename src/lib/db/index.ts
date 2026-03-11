import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { env, hasTursoConfig } from "@/lib/env";
import * as schema from "./schema";

const client = hasTursoConfig
  ? createClient({
      url: env.TURSO_DATABASE_URL!,
      authToken: env.TURSO_AUTH_TOKEN!,
    })
  : createClient({
      url: "file:./tryonflow.local.db",
    });

export const db = drizzle(client, { schema });

export type Database = typeof db;
