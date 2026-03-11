"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { ImageUploadZone } from "@/components/tryon/ImageUploadZone";
import { Input } from "@/components/ui/input";
import { WardrobePicker } from "@/components/tryon/WardrobePicker";
import { useObjectUrl } from "@/hooks/useObjectUrl";

type ValidationState = {
  valid: boolean;
  reason: string;
  imageUrl?: string;
};

type WizardStep2ClothingProps = {
  clothingFile: File | null;
  clothingUrl: string;
  wardrobeItems: Array<{
    id: string;
    name: string | null;
    imageUrl: string;
    category: "top" | "bottom" | "dress" | "outerwear" | null;
  }>;
  onClothingFileChange: (file: File | null) => void;
  onClothingUrlChange: (url: string) => void;
  onWardrobeSelect: (imageUrl: string) => void;
  validation: ValidationState;
  onValidationChange: (validation: ValidationState) => void;
  onValidateFile: (file: File) => Promise<ValidationState>;
  onValidateUrl: (url: string) => Promise<ValidationState>;
};

export function WizardStep2Clothing({
  clothingFile,
  clothingUrl,
  wardrobeItems,
  onClothingFileChange,
  onClothingUrlChange,
  onWardrobeSelect,
  validation,
  onValidationChange,
  onValidateFile,
  onValidateUrl,
}: WizardStep2ClothingProps) {
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const clothingObjectUrl = useObjectUrl(clothingFile);

  const previewUrl = useMemo(() => {
    if (clothingObjectUrl) {
      return clothingObjectUrl;
    }

    if (clothingUrl.trim().length > 0) {
      return clothingUrl;
    }

    return null;
  }, [clothingObjectUrl, clothingUrl]);

  async function validateFile(file: File | null) {
    onClothingFileChange(file);
    setError(null);
    onValidationChange({ valid: false, reason: "Not validated yet." });

    if (!file) {
      return;
    }

    setIsValidating(true);
    try {
      onValidationChange(await onValidateFile(file));
    } catch (validationError) {
      const reason = validationError instanceof Error ? validationError.message : "Validation failed";
      setError(reason);
      onValidationChange({ valid: false, reason });
    } finally {
      setIsValidating(false);
    }
  }

  async function validateUrl() {
    if (clothingUrl.trim().length === 0) {
      setError("Enter an image URL first.");
      return;
    }

    setIsValidating(true);
    setError(null);
    onValidationChange({ valid: false, reason: "Not validated yet." });

    try {
      onValidationChange(await onValidateUrl(clothingUrl));
    } catch (validationError) {
      const reason = validationError instanceof Error ? validationError.message : "Validation failed";
      setError(reason);
      onValidationChange({ valid: false, reason });
    } finally {
      setIsValidating(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <ImageUploadZone
          label="Clothing image"
          description="Upload garment image (or use URL)."
          fileName={clothingFile?.name ?? null}
          error={error}
          onFileSelect={(file) => void validateFile(file)}
        />
      </div>

      <div className="space-y-2">
        <Input
          placeholder="https://example.com/clothing-image.jpg"
          value={clothingUrl}
          onChange={(event) => {
            onClothingUrlChange(event.target.value);
            onValidationChange({ valid: false, reason: "Not validated yet." });
          }}
        />
        <button
          type="button"
          className="text-sm underline"
          onClick={() => void validateUrl()}
          disabled={isValidating}
        >
          Validate URL
        </button>
      </div>

      {wardrobeItems.length > 0 ? (
        <WardrobePicker
          items={wardrobeItems}
          onSelect={(item: { imageUrl: string }) => {
            onWardrobeSelect(item.imageUrl);
            onValidationChange({
              valid: true,
              reason: "Using a saved wardrobe item.",
              imageUrl: item.imageUrl,
            });
            setError(null);
          }}
        />
      ) : null}

      {previewUrl ? (
        <div className="relative h-56 w-44 overflow-hidden rounded-md border border-[var(--border)]">
          <Image src={previewUrl} alt="Clothing preview" fill className="object-cover" />
        </div>
      ) : null}

      <p className={validation.valid ? "text-sm text-green-600" : "text-sm text-[var(--muted-foreground)]"}>
        {isValidating ? "Validating clothing image..." : validation.reason}
      </p>
    </div>
  );
}
