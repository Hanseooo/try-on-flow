"use client";

import { useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ImageUploadZone } from "@/components/tryon/ImageUploadZone";
import { useObjectUrl } from "@/hooks/useObjectUrl";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { BodyType, HeightUnit, WeightUnit } from "@/types";

type ProfileEditorProps = {
  initial: {
    name: string;
    imageUrl: string | null;
    height: number | null;
    weight: number | null;
    heightUnit: HeightUnit;
    weightUnit: WeightUnit;
    bodyType: BodyType | null;
    chest: number | null;
    waist: number | null;
    hips: number | null;
  };
};

export function ProfileEditor({ initial }: ProfileEditorProps) {
  const [form, setForm] = useState({
    ...initial,
    height: initial.height?.toString() ?? "",
    weight: initial.weight?.toString() ?? "",
    chest: initial.chest?.toString() ?? "",
    waist: initial.waist?.toString() ?? "",
    hips: initial.hips?.toString() ?? "",
    bodyType: initial.bodyType ?? "average",
  });
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const selectedAvatarUrl = useObjectUrl(avatarFile);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function updateValue(name: string, value: string) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function onSave() {
    try {
      setIsSaving(true);
      setMessage(null);

      const formData = new FormData();
      formData.set("name", form.name);
      formData.set("height", form.height);
      formData.set("weight", form.weight);
      formData.set("heightUnit", form.heightUnit);
      formData.set("weightUnit", form.weightUnit);
      formData.set("bodyType", form.bodyType);
      formData.set("chest", form.chest);
      formData.set("waist", form.waist);
      formData.set("hips", form.hips);

      if (avatarFile) {
        formData.set("avatar", avatarFile);
      }

      const response = await fetch("/api/profile", {
        method: "PATCH",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Failed to save profile");
      }

      setMessage("Profile updated successfully.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Edit profile</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center gap-4">
          <div className="relative h-20 w-20 overflow-hidden rounded-full border border-[var(--border)]">
            {selectedAvatarUrl || form.imageUrl ? (
              <Image src={selectedAvatarUrl ?? form.imageUrl ?? ""} alt="Avatar" fill className="object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-[var(--muted-foreground)]">
                No photo
              </div>
            )}
          </div>
          <ImageUploadZone
            label="Avatar photo"
            description="Upload a new avatar photo"
            fileName={avatarFile?.name ?? null}
            onFileSelect={setAvatarFile}
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>Name</Label>
            <Input value={form.name} onChange={(event) => updateValue("name", event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Body type</Label>
            <select
              value={form.bodyType}
              onChange={(event) => updateValue("bodyType", event.target.value)}
              className="h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
            >
              <option value="slim">slim</option>
              <option value="athletic">athletic</option>
              <option value="average">average</option>
              <option value="plus">plus</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label>Height</Label>
            <Input value={form.height} onChange={(event) => updateValue("height", event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Weight</Label>
            <Input value={form.weight} onChange={(event) => updateValue("weight", event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Height unit</Label>
            <select
              value={form.heightUnit}
              onChange={(event) => updateValue("heightUnit", event.target.value)}
              className="h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
            >
              <option value="cm">cm</option>
              <option value="ft+in">ft+in</option>
              <option value="in">in</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label>Weight unit</Label>
            <select
              value={form.weightUnit}
              onChange={(event) => updateValue("weightUnit", event.target.value)}
              className="h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
            >
              <option value="kg">kg</option>
              <option value="lbs">lbs</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label>Chest</Label>
            <Input value={form.chest} onChange={(event) => updateValue("chest", event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Waist</Label>
            <Input value={form.waist} onChange={(event) => updateValue("waist", event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Hips</Label>
            <Input value={form.hips} onChange={(event) => updateValue("hips", event.target.value)} />
          </div>
        </div>

        {message ? <p className="text-sm text-[var(--muted-foreground)]">{message}</p> : null}

        <Button onClick={onSave} disabled={isSaving}>
          {isSaving ? "Saving..." : "Save changes"}
        </Button>
      </CardContent>
    </Card>
  );
}
