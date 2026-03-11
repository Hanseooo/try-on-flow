"use client";

import Image from "next/image";
import { ImageUploadZone } from "@/components/tryon/ImageUploadZone";
import { useObjectUrl } from "@/hooks/useObjectUrl";
import { Label } from "@/components/ui/label";

type AvatarStepProps = {
  file: File | null;
  onFileChange: (file: File | null) => void;
};

export function AvatarStep({ file, onFileChange }: AvatarStepProps) {
  const previewUrl = useObjectUrl(file);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Upload profile photo</Label>
        <ImageUploadZone
          label="Avatar"
          description="Upload a clear photo for faster try-ons later."
          fileName={file?.name ?? null}
          onFileSelect={onFileChange}
        />
      </div>

      {previewUrl ? (
        <div className="relative h-52 w-40 overflow-hidden rounded-md border border-[var(--border)]">
          <Image src={previewUrl} alt="Avatar preview" fill className="object-cover" />
        </div>
      ) : (
        <p className="text-sm text-[var(--muted-foreground)]">
          Skipping this step means you will upload a new photo for each try-on.
        </p>
      )}
    </div>
  );
}
