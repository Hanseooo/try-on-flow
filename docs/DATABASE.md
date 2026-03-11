# DATABASE.md — TryOnFlow Schema & Migrations

## Overview

- **Database:** Turso (SQLite at the edge)
- **ORM:** Drizzle ORM
- **Schema file:** `src/lib/db/schema.ts`
- **Migrations:** `drizzle/migrations/`
- **Config:** `drizzle.config.ts`

---

## Setup

### drizzle.config.ts

```ts
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle/migrations",
  dialect: "turso",
  dbCredentials: {
    url: process.env.TURSO_DATABASE_URL!,
    authToken: process.env.TURSO_AUTH_TOKEN!,
  },
});
```

### src/lib/db/index.ts

```ts
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

const client = createClient({
  url: process.env.TURSO_DATABASE_URL!,
  authToken: process.env.TURSO_AUTH_TOKEN!,
});

export const db = drizzle(client, { schema });
```

---

## Schema

### src/lib/db/schema.ts

```ts
import { sql } from "drizzle-orm";
import {
  text,
  integer,
  sqliteTable,
  real,
} from "drizzle-orm/sqlite-core";

// ─────────────────────────────────────────────
// USERS
// Synced from Clerk via webhook on user.created
// ─────────────────────────────────────────────
export const users = sqliteTable("users", {
  id:                  text("id").primaryKey(),         // internal UUID
  clerkId:             text("clerk_id").notNull().unique(),
  email:               text("email").notNull(),
  defaultAvatarId:     text("default_avatar_id"),       // FK → avatars.id (set after onboarding)
  onboardingComplete:  integer("onboarding_complete", { mode: "boolean" })
                         .notNull().default(false),
  createdAt:           text("created_at")
                         .notNull()
                         .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
});

// ─────────────────────────────────────────────
// AVATARS
// v1: one avatar per user (name = "Me")
// Schema supports multiple avatars for future
// ─────────────────────────────────────────────
export const avatars = sqliteTable("avatars", {
  id:          text("id").primaryKey(),
  userId:      text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name:        text("name").notNull().default("Me"),
  imageUrl:    text("image_url"),                       // Vercel Blob URL, nullable if skipped

  // Measurements
  height:      real("height"),                          // stored in user's preferred unit
  weight:      real("weight"),
  heightUnit:  text("height_unit", { enum: ["cm", "ft", "in"] }).default("cm"),
  weightUnit:  text("weight_unit", { enum: ["kg", "lbs"] }).default("kg"),
  bodyType:    text("body_type", {
                 enum: ["slim", "athletic", "average", "plus"]
               }),
  chest:       real("chest"),                           // always stored in cm internally
  waist:       real("waist"),
  hips:        real("hips"),

  isDefault:   integer("is_default", { mode: "boolean" }).notNull().default(true),
  createdAt:   text("created_at")
                 .notNull()
                 .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
});

// ─────────────────────────────────────────────
// CLOTHING_ITEMS
// Saved wardrobe items, max 20 per user
// ─────────────────────────────────────────────
export const clothingItems = sqliteTable("clothing_items", {
  id:          text("id").primaryKey(),
  userId:      text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name:        text("name"),
  imageUrl:    text("image_url").notNull(),              // Vercel Blob URL
  sourceUrl:   text("source_url"),                      // original pasted URL if any
  category:    text("category", {
                 enum: ["top", "bottom", "dress", "outerwear"]
               }),
  size:        text("size"),                            // free text: "M", "32", "10"
  dimensions:  text("dimensions"),                      // JSON: { chest, length, sleeve }
  tags:        text("tags"),                            // JSON array: ["casual", "summer"]
  createdAt:   text("created_at")
                 .notNull()
                 .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
});

// ─────────────────────────────────────────────
// TRY_ON_JOBS
// Every try-on attempt, max 50 per user
// ─────────────────────────────────────────────
export const tryOnJobs = sqliteTable("try_on_jobs", {
  id:                text("id").primaryKey(),
  userId:            text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  avatarId:          text("avatar_id").references(() => avatars.id, { onDelete: "set null" }),
  personImageUrl:    text("person_image_url").notNull(),
  clothingItemId:    text("clothing_item_id").references(() => clothingItems.id, { onDelete: "set null" }),
  clothingImageUrl:  text("clothing_image_url").notNull(),
  mode:              text("mode", { enum: ["quick"] }).notNull(),
  status:            text("status", {
                       enum: ["pending", "processing", "done", "failed"]
                     }).notNull().default("pending"),
  resultImageUrl:    text("result_image_url"),
  fitAnalysis:       text("fit_analysis"),              // JSON: { fit, length, suggestion, styleTip }
  errorMessage:      text("error_message"),
  deletedAt:         text("deleted_at"),                // soft delete, null = active
  createdAt:         text("created_at")
                       .notNull()
                       .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
});

// ─────────────────────────────────────────────
// DAILY_USAGE
// Tracks per-user daily try-on counts
// One row per user per calendar date
// ─────────────────────────────────────────────
export const dailyUsage = sqliteTable("daily_usage", {
  id:             text("id").primaryKey(),
  userId:         text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  date:           text("date").notNull(),               // YYYY-MM-DD
  quickCount:     integer("quick_count").notNull().default(0),
  accurateCount:  integer("accurate_count").notNull().default(0), // reserved for future multi-engine support
});
```

---

## Relationships

```
users
  └── avatars (one-to-many, cascade delete)
        └── try_on_jobs.avatar_id (set null on delete)
  └── clothing_items (one-to-many, cascade delete)
        └── try_on_jobs.clothing_item_id (set null on delete)
  └── try_on_jobs (one-to-many, cascade delete)
  └── daily_usage (one-to-many, cascade delete)
```

---

## Key Query Patterns

### Get current user with default avatar
```ts
const user = await db.query.users.findFirst({
  where: eq(users.clerkId, clerkId),
  with: {
    defaultAvatar: true,
  },
});
```

### Check and increment daily usage
```ts
// Get or create today's usage row
const today = new Date().toISOString().split("T")[0];

const usage = await db.query.dailyUsage.findFirst({
  where: and(
    eq(dailyUsage.userId, userId),
    eq(dailyUsage.date, today)
  ),
});

if (!usage) {
  await db.insert(dailyUsage).values({
    id: crypto.randomUUID(),
    userId,
    date: today,
    quickCount: 0,
    accurateCount: 0,
  });
}

// Check limit before job creation
if (usage.quickCount >= 10) {
  return { error: "daily_limit_reached" };
}

// Increment after job fires
await db
  .update(dailyUsage)
  .set({ quickCount: sql`${dailyUsage.quickCount} + 1` })
  .where(and(eq(dailyUsage.userId, userId), eq(dailyUsage.date, today)));
```

### Get try-on history (excluding soft-deleted)
```ts
const jobs = await db.query.tryOnJobs.findMany({
  where: and(
    eq(tryOnJobs.userId, userId),
    isNull(tryOnJobs.deletedAt)
  ),
  orderBy: desc(tryOnJobs.createdAt),
  limit: 50,
  with: { clothingItem: true },
});
```

### Wardrobe count guard
```ts
const count = await db
  .select({ count: sql<number>`count(*)` })
  .from(clothingItems)
  .where(eq(clothingItems.userId, userId));

if (count[0].count >= 20) {
  return { error: "wardrobe_full" };
}
```

### Soft-delete jobs older than 30 days
```ts
const thirtyDaysAgo = new Date();
thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

await db
  .update(tryOnJobs)
  .set({ deletedAt: new Date().toISOString() })
  .where(
    and(
      lt(tryOnJobs.createdAt, thirtyDaysAgo.toISOString()),
      isNull(tryOnJobs.deletedAt)
    )
  );
```

---

## Migrations

Generate a migration after schema changes:
```bash
npx drizzle-kit generate
```

Apply migrations:
```bash
npx drizzle-kit migrate
```

Push schema directly to Turso (development only):
```bash
npx drizzle-kit push
```

---

## Limits Reference

| Table | Limit | Enforced in |
|---|---|---|
| clothing_items per user | 20 | API route before insert |
| try_on_jobs per user | 50 active | API route, oldest failed auto-deleted |
| daily_usage.quick_count | 10 | API route before job creation |
| daily_usage.accurate_count | reserved | kept for future multi-engine support |
