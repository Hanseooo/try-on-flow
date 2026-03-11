"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { FitAnalysis } from "@/types";

type ResultsViewProps = {
  jobId: string;
  personImageUrl: string;
  resultImageUrl: string;
  clothingImageUrl: string;
  fitAnalysis: FitAnalysis | null;
};

export function ResultsView({
  jobId,
  personImageUrl,
  resultImageUrl,
  clothingImageUrl,
  fitAnalysis,
}: ResultsViewProps) {
  const [copied, setCopied] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function saveToWardrobe() {
    if (isSaving) {
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch("/api/wardrobe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: `Saved from try-on ${jobId.slice(0, 6)}`,
          imageUrl: clothingImageUrl,
        }),
      });

      const data = (await response.json()) as { duplicate?: boolean; error?: string };

      if (!response.ok) {
        const message =
          data.error === "wardrobe_full" ? "Wardrobe is full (20/20)." : "Failed to save item.";
        setSaveMessage(message);
        toast.error(message);
        return;
      }

      const message = data.duplicate ? "Saved. You may already have this item." : "Saved to wardrobe.";
      setSaveMessage(message);
      toast.success(message);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <p className="text-sm text-[var(--muted-foreground)]">Original photo</p>
          <div className="relative aspect-[3/4] overflow-hidden rounded-md border border-[var(--border)]">
            <Image src={personImageUrl} alt="Original" fill className="object-cover" />
          </div>
        </div>
        <div className="space-y-2">
          <p className="text-sm text-[var(--muted-foreground)]">Try-on result</p>
          <div className="relative aspect-[3/4] overflow-hidden rounded-md border border-[var(--border)]">
            <Image src={resultImageUrl} alt="Try-on result" fill className="object-cover" />
          </div>
        </div>
      </div>

      <div className="space-y-2 rounded-md border border-[var(--border)] bg-[var(--surface)] p-4">
        <h2 className="text-2xl">Fit analysis</h2>
        <p className="text-sm">Fit: {fitAnalysis?.fit ?? "Unavailable"}</p>
        <p className="text-sm">Length: {fitAnalysis?.length ?? "Unavailable"}</p>
        <p className="text-sm">Suggestion: {fitAnalysis?.suggestion ?? "Unavailable"}</p>
        <p className="text-sm">Style tip: {fitAnalysis?.styleTip ?? "Unavailable"}</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button type="button" variant="secondary" onClick={() => void saveToWardrobe()} disabled={isSaving}>
          Save to Wardrobe
        </Button>
        <Button asChild type="button" variant="secondary">
          <Link href={`/tryon?personImageUrl=${encodeURIComponent(personImageUrl)}`}>Try Another Item</Link>
        </Button>
        <Button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(`${window.location.origin}/tryon/${jobId}`);
            setCopied(true);
            toast.success("Share link copied.");
            setTimeout(() => setCopied(false), 1200);
          }}
        >
          {copied ? "Link copied" : "Copy Share Link"}
        </Button>
      </div>

      {saveMessage ? <p className="text-sm text-[var(--muted-foreground)]">{saveMessage}</p> : null}
    </section>
  );
}
