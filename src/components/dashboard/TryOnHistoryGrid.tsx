"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

type HistoryItem = {
  id: string;
  resultImageUrl: string | null;
  status: "pending" | "processing" | "done" | "failed";
  createdAt: string;
};

type TryOnHistoryGridProps = {
  items: HistoryItem[];
};

export function TryOnHistoryGrid({ items }: TryOnHistoryGridProps) {
  const [localItems, setLocalItems] = useState(items);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function removeJob(jobId: string) {
    if (deletingId) {
      return;
    }

    const confirmed = window.confirm("Delete this try-on from your history?");

    if (!confirmed) {
      return;
    }

    setDeletingId(jobId);
    const response = await fetch(`/api/tryon/${jobId}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      toast.error("Failed to delete try-on.");
      setDeletingId(null);
      return;
    }

    setLocalItems((current) => current.filter((item) => item.id !== jobId));
    toast.success("Try-on removed from history.");
    setDeletingId(null);
  }

  if (localItems.length === 0) {
    return (
      <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-6">
        <p className="text-sm text-[var(--muted-foreground)]">No try-ons yet. Start your first one.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {localItems.map((item) => (
        <article key={item.id} className="space-y-3 rounded-md border border-[var(--border)] p-3">
          <Link href={`/tryon/${item.id}`} className="block">
            <div className="relative aspect-[3/4] overflow-hidden rounded-md border border-[var(--border)]">
              {item.resultImageUrl ? (
                <Image src={item.resultImageUrl} alt="Try-on result" fill className="object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-[var(--muted-foreground)]">
                  No result image
                </div>
              )}
            </div>
          </Link>
          <div className="space-y-1">
            <p className="text-sm">Status: {item.status}</p>
            <p className="text-xs text-[var(--muted-foreground)]">
              {new Date(item.createdAt).toLocaleString()}
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void removeJob(item.id)}
            disabled={deletingId === item.id}
          >
            {deletingId === item.id ? "Deleting..." : "Delete"}
          </Button>
        </article>
      ))}
    </div>
  );
}
