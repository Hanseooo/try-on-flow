"use client";

import { useId } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";

type ImageUploadZoneProps = {
  label: string;
  description: string;
  accept?: string;
  disabled?: boolean;
  error?: string | null;
  fileName?: string | null;
  onFileSelect: (file: File | null) => void;
};

export function ImageUploadZone({
  label,
  description,
  accept = "image/png,image/jpeg,image/webp",
  disabled = false,
  error,
  fileName,
  onFileSelect,
}: ImageUploadZoneProps) {
  const id = useId();

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      <label
        htmlFor={id}
        className="flex cursor-pointer items-center justify-between rounded-md border border-dashed border-[var(--border)] bg-[var(--surface)] p-3 focus-within:ring-2 focus-within:ring-[var(--accent)]"
      >
        <div className="space-y-1">
          <p className="text-sm text-[var(--muted-foreground)]">{description}</p>
          {fileName ? <p className="text-xs">Selected: {fileName}</p> : null}
        </div>
        <Button type="button" variant="secondary" size="sm" disabled={disabled}>
          <Upload className="h-4 w-4" />
          Choose
        </Button>
      </label>
      <input
        id={id}
        type="file"
        accept={accept}
        className="sr-only"
        disabled={disabled}
        onChange={(event) => onFileSelect(event.target.files?.[0] ?? null)}
      />
      {error ? <p className="text-sm text-red-500">{error}</p> : null}
    </div>
  );
}
