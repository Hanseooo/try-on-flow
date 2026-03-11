"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { ImageUploadZone } from "@/components/tryon/ImageUploadZone";
import { Button } from "@/components/ui/button";
import { useObjectUrl } from "@/hooks/useObjectUrl";

type ValidationState = {
  valid: boolean;
  reason: string;
  imageUrl?: string;
};

type WizardStep1PhotoProps = {
  avatar:
    | {
        imageUrl: string;
        isValidated: boolean;
        validationReason: string | null;
      }
    | null;
  personFile: File | null;
  onPersonFileChange: (file: File | null) => void;
  validation: ValidationState;
  onValidationChange: (validation: ValidationState) => void;
  onUseAvatar: () => void;
  onValidate: (file: File) => Promise<ValidationState>;
};

export function WizardStep1Photo({
  avatar,
  personFile,
  onPersonFileChange,
  validation,
  onValidationChange,
  onUseAvatar,
  onValidate,
}: WizardStep1PhotoProps) {
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const personObjectUrl = useObjectUrl(personFile);

  const previewUrl = useMemo(() => {
    if (personObjectUrl) {
      return personObjectUrl;
    }

    return avatar?.imageUrl ?? null;
  }, [avatar?.imageUrl, personObjectUrl]);

  async function handlePersonFile(file: File | null) {
    onPersonFileChange(file);
    onValidationChange({ valid: false, reason: "Not validated yet." });
    setError(null);

    if (!file) {
      return;
    }

    setIsValidating(true);
    try {
      const result = await onValidate(file);
      onValidationChange(result);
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
          label="Your photo"
          description="Upload your photo or use avatar."
          fileName={personFile?.name ?? null}
          error={error}
          onFileSelect={(file) => void handlePersonFile(file)}
        />
      </div>

      {avatar ? (
        <Button
          type="button"
          variant="secondary"
          onClick={onUseAvatar}
        >
          Use saved avatar{avatar.isValidated ? " (already validated)" : ""}
        </Button>
      ) : null}

      {previewUrl ? (
        <div className="relative h-56 w-44 overflow-hidden rounded-md border border-[var(--border)]">
          <Image src={previewUrl} alt="Person preview" fill className="object-cover" />
        </div>
      ) : null}

      <p className={validation.valid ? "text-sm text-green-600" : "text-sm text-[var(--muted-foreground)]"}>
        {isValidating ? "Validating person image..." : validation.reason}
      </p>
    </div>
  );
}
