"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

type WardrobeItem = {
  id: string;
  name: string | null;
  imageUrl: string;
  category: "top" | "bottom" | "dress" | "outerwear" | null;
  size: string | null;
  tags: string | null;
};

type WardrobeGridProps = {
  initialItems: WardrobeItem[];
};

export function WardrobeGrid({ initialItems }: WardrobeGridProps) {
  const [items, setItems] = useState(initialItems);
  const [categoryFilter, setCategoryFilter] = useState<"all" | "top" | "bottom" | "dress" | "outerwear">("all");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (categoryFilter === "all") {
      return items;
    }

    return items.filter((item) => item.category === categoryFilter);
  }, [categoryFilter, items]);

  async function deleteItem(itemId: string) {
    if (deletingId) {
      return;
    }

    const confirmed = window.confirm("Delete this item from your wardrobe?");

    if (!confirmed) {
      return;
    }

    setDeletingId(itemId);
    const response = await fetch(`/api/wardrobe/${itemId}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      toast.error("Failed to delete wardrobe item.");
      setDeletingId(null);
      return;
    }

    setItems((current) => current.filter((item) => item.id !== itemId));
    toast.success("Wardrobe item deleted.");
    setDeletingId(null);
  }

  async function editItem(itemId: string) {
    if (editingId) {
      return;
    }

    const target = items.find((item) => item.id === itemId);

    if (!target) {
      return;
    }

    const name = window.prompt("Item name", target.name ?? "") ?? target.name ?? "";
    const size = window.prompt("Size", target.size ?? "") ?? target.size ?? "";
    const tags = window.prompt("Tags", target.tags ?? "") ?? target.tags ?? "";

    setEditingId(itemId);
    const response = await fetch(`/api/wardrobe/${itemId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name,
        size,
        tags,
      }),
    });

    if (!response.ok) {
      toast.error("Failed to update item.");
      setEditingId(null);
      return;
    }

    const data = (await response.json()) as { item?: WardrobeItem };

    if (data.item) {
      setItems((current) => current.map((item) => (item.id === itemId ? data.item! : item)));
    }

    toast.success("Wardrobe item updated.");
    setEditingId(null);
  }

  if (items.length === 0) {
    return (
      <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-6">
        <p className="text-sm text-[var(--muted-foreground)]">
          Save items from your try-on results to reuse them here.
        </p>
      </div>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[
          { id: "all", label: "All" },
          { id: "top", label: "Tops" },
          { id: "bottom", label: "Bottoms" },
          { id: "dress", label: "Dresses" },
          { id: "outerwear", label: "Outerwear" },
        ].map((filter) => (
          <Button
            key={filter.id}
            type="button"
            size="sm"
            variant={categoryFilter === filter.id ? "default" : "secondary"}
            onClick={() => setCategoryFilter(filter.id as typeof categoryFilter)}
          >
            {filter.label}
          </Button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => (
          <article key={item.id} className="space-y-3 rounded-md border border-[var(--border)] p-3">
            <div className="relative aspect-[3/4] overflow-hidden rounded-md border border-[var(--border)]">
              <Image src={item.imageUrl} alt={item.name ?? "Wardrobe item"} fill className="object-cover" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">{item.name ?? "Untitled item"}</p>
              <p className="text-xs text-[var(--muted-foreground)]">Category: {item.category ?? "-"}</p>
              <p className="text-xs text-[var(--muted-foreground)]">Size: {item.size ?? "-"}</p>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => void editItem(item.id)}
                disabled={editingId === item.id || deletingId === item.id}
              >
                {editingId === item.id ? "Saving..." : "Edit"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => void deleteItem(item.id)}
                disabled={deletingId === item.id || editingId === item.id}
              >
                {deletingId === item.id ? "Deleting..." : "Delete"}
              </Button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
