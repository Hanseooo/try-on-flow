"use client";

import Image from "next/image";
import { Button } from "@/components/ui/button";

type WardrobePickerItem = {
  id: string;
  name: string | null;
  imageUrl: string;
  category: "top" | "bottom" | "dress" | "outerwear" | null;
};

type WardrobePickerProps = {
  items: WardrobePickerItem[];
  onSelect: (item: WardrobePickerItem) => void;
};

export function WardrobePicker({ items, onSelect }: WardrobePickerProps) {
  return (
    <div className="space-y-2">
      <p className="text-sm text-[var(--muted-foreground)]">Or pick from wardrobe</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {items.slice(0, 6).map((item) => (
          <Button
            key={item.id}
            type="button"
            variant="secondary"
            className="h-auto justify-start gap-3 p-2"
            onClick={() => onSelect(item)}
          >
            <div className="relative h-16 w-12 overflow-hidden rounded border border-[var(--border)]">
              <Image src={item.imageUrl} alt={item.name ?? "Wardrobe item"} fill className="object-cover" />
            </div>
            <span className="truncate text-xs">{item.name ?? "Saved item"}</span>
          </Button>
        ))}
      </div>
    </div>
  );
}
