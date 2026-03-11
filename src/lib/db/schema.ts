import { sql } from "drizzle-orm";
import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  clerkId: text("clerk_id").notNull().unique(),
  email: text("email").notNull(),
  defaultAvatarId: text("default_avatar_id"),
  onboardingComplete: integer("onboarding_complete", { mode: "boolean" })
    .notNull()
    .default(false),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
});

export const avatars = sqliteTable("avatars", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull().default("Me"),
  imageUrl: text("image_url"),
  height: real("height"),
  weight: real("weight"),
  heightUnit: text("height_unit", { enum: ["cm", "ft+in", "in"] }).default("cm"),
  weightUnit: text("weight_unit", { enum: ["kg", "lbs"] }).default("kg"),
  bodyType: text("body_type", { enum: ["slim", "athletic", "average", "plus"] }),
  chest: real("chest"),
  waist: real("waist"),
  hips: real("hips"),
  isValidated: integer("is_validated", { mode: "boolean" }).notNull().default(false),
  validationReason: text("validation_reason"),
  validatedAt: text("validated_at"),
  isDefault: integer("is_default", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
});

export const clothingItems = sqliteTable("clothing_items", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name"),
  imageUrl: text("image_url").notNull(),
  sourceUrl: text("source_url"),
  category: text("category", { enum: ["top", "bottom", "dress", "outerwear"] }),
  size: text("size"),
  dimensions: text("dimensions"),
  tags: text("tags"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
});

export const tryOnJobs = sqliteTable("try_on_jobs", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  avatarId: text("avatar_id").references(() => avatars.id, { onDelete: "set null" }),
  personImageUrl: text("person_image_url").notNull(),
  clothingItemId: text("clothing_item_id").references(() => clothingItems.id, {
    onDelete: "set null",
  }),
  clothingImageUrl: text("clothing_image_url").notNull(),
  mode: text("mode", { enum: ["quick", "accurate"] }).notNull(),
  status: text("status", { enum: ["pending", "processing", "done", "failed"] })
    .notNull()
    .default("pending"),
  resultImageUrl: text("result_image_url"),
  fitAnalysis: text("fit_analysis"),
  errorMessage: text("error_message"),
  deletedAt: text("deleted_at"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
});

export const dailyUsage = sqliteTable("daily_usage", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  date: text("date").notNull(),
  quickCount: integer("quick_count").notNull().default(0),
  accurateCount: integer("accurate_count").notNull().default(0),
});
