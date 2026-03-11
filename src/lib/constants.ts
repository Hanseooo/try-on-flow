import type {
  BodyType,
  ClothingCategory,
  HeightUnit,
  TryOnJobStatus,
  TryOnMode,
  WeightUnit,
} from "@/types";

export const QUICK_MODE_DAILY_LIMIT = 10;
export const WARDROBE_ITEM_LIMIT = 20;
export const TRY_ON_HISTORY_LIMIT = 50;
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

export const HEIGHT_UNITS: readonly HeightUnit[] = ["cm", "ft+in", "in"];
export const WEIGHT_UNITS: readonly WeightUnit[] = ["kg", "lbs"];
export const BODY_TYPES: readonly BodyType[] = ["slim", "athletic", "average", "plus"];
export const CLOTHING_CATEGORIES: readonly ClothingCategory[] = [
  "top",
  "bottom",
  "dress",
  "outerwear",
];
export const TRY_ON_MODES: readonly TryOnMode[] = ["quick"];
export const TRY_ON_JOB_STATUSES: readonly TryOnJobStatus[] = [
  "pending",
  "processing",
  "done",
  "failed",
];
