export type HeightUnit = "cm" | "ft+in" | "in";

export type WeightUnit = "kg" | "lbs";

export type BodyType = "slim" | "athletic" | "average" | "plus";

export type ClothingCategory = "top" | "bottom" | "dress" | "outerwear";

export type TryOnMode = "quick";

export type TryOnJobStatus = "pending" | "processing" | "done" | "failed";

export type FitAnalysis = {
  fit: string;
  length: string;
  suggestion: string;
  styleTip: string;
};

export type DailyUsageSnapshot = {
  used: number;
  limit: number;
};
