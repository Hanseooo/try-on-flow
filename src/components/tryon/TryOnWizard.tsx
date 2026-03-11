"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useTryonWizard, type WizardMeasurements } from "@/hooks/useTryonWizard";
import { GenerationErrorState } from "@/components/tryon/GenerationErrorState";
import { LoadingQuick } from "@/components/tryon/LoadingQuick";
import { WizardStep1Photo } from "@/components/tryon/WizardStep1Photo";
import { WizardStep2Clothing } from "@/components/tryon/WizardStep2Clothing";
import { WizardStep3Review } from "@/components/tryon/WizardStep3Review";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type TryOnWizardProps = {
  avatar:
    | {
        imageUrl: string;
        isValidated: boolean;
        validationReason: string | null;
      }
    | null;
  wardrobeItems: Array<{
    id: string;
    name: string | null;
    imageUrl: string;
    category: "top" | "bottom" | "dress" | "outerwear" | null;
  }>;
  usage: { used: number; limit: number };
  measurements: WizardMeasurements;
};

type ValidationResponse = {
  valid: boolean;
  reason: string;
  imageUrl?: string;
  code?: string;
  retryable?: boolean;
};

export function TryOnWizard({ avatar, wardrobeItems, usage, measurements }: TryOnWizardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const wizard = useTryonWizard(measurements);

  useEffect(() => {
    const personImageUrl = searchParams.get("personImageUrl");

    if (!personImageUrl || wizard.personValidation.valid) {
      return;
    }

    wizard.setPersonFile(null);
    wizard.setPersonValidation({
      valid: true,
      reason: "Reusing your previous person photo.",
      imageUrl: personImageUrl,
    });
    wizard.setPersonImageUrl(personImageUrl);
  }, [searchParams, wizard]);

  async function validatePerson(file: File): Promise<ValidationResponse> {
    const body = new FormData();
    body.set("kind", "person");
    body.set("image", file);

    const response = await fetch("/api/validate", {
      method: "POST",
      body,
    });
    const data = (await response.json()) as ValidationResponse;

    if (!response.ok) {
      throw new Error(data.reason || "Person image validation failed.");
    }

    return data;
  }

  async function validateClothingFile(file: File): Promise<ValidationResponse> {
    const body = new FormData();
    body.set("kind", "clothing");
    body.set("image", file);

    const response = await fetch("/api/validate", {
      method: "POST",
      body,
    });
    const data = (await response.json()) as ValidationResponse;

    if (!response.ok) {
      throw new Error(data.reason || "Clothing image validation failed.");
    }

    return data;
  }

  async function validateClothingUrl(url: string): Promise<ValidationResponse> {
    const body = new FormData();
    body.set("kind", "clothing");
    body.set("imageUrl", url);

    const response = await fetch("/api/validate", {
      method: "POST",
      body,
    });
    const data = (await response.json()) as ValidationResponse;

    if (!response.ok) {
      throw new Error(data.reason || "Clothing URL validation failed.");
    }

    return data;
  }

  async function handleSubmit() {
    if (wizard.isSubmitting) {
      return;
    }

    wizard.resetSubmitState();

    if (!wizard.personFile) {
      if (!wizard.personValidation.imageUrl) {
        wizard.setSubmitError("Please provide a person photo.");
        return;
      }
    }

    if (!wizard.personValidation.imageUrl || !wizard.clothingValidation.imageUrl) {
      wizard.setSubmitError("Please validate both images before submitting.");
      return;
    }

    wizard.setIsSubmitting(true);

    try {
      const hasClothingInput =
        wizard.clothingFile instanceof File || wizard.clothingUrl.trim().length > 0;

      if (!hasClothingInput) {
        throw new Error("Please provide a clothing image or URL.");
      }

      const formData = new FormData();
      formData.set("personImageUrl", wizard.personValidation.imageUrl);
      formData.set("clothingImageUrl", wizard.clothingValidation.imageUrl);

      if (wizard.payloadMeasurements.height !== null && wizard.payloadMeasurements.height !== undefined) {
        formData.set("height", String(wizard.payloadMeasurements.height));
      }
      if (wizard.payloadMeasurements.weight !== null && wizard.payloadMeasurements.weight !== undefined) {
        formData.set("weight", String(wizard.payloadMeasurements.weight));
      }
      if (wizard.payloadMeasurements.chest !== null && wizard.payloadMeasurements.chest !== undefined) {
        formData.set("chest", String(wizard.payloadMeasurements.chest));
      }
      if (wizard.payloadMeasurements.waist !== null && wizard.payloadMeasurements.waist !== undefined) {
        formData.set("waist", String(wizard.payloadMeasurements.waist));
      }
      if (wizard.payloadMeasurements.hips !== null && wizard.payloadMeasurements.hips !== undefined) {
        formData.set("hips", String(wizard.payloadMeasurements.hips));
      }
      if (wizard.payloadMeasurements.bodyType) {
        formData.set("bodyType", wizard.payloadMeasurements.bodyType);
      }
      if (wizard.payloadMeasurements.heightUnit) {
        formData.set("heightUnit", wizard.payloadMeasurements.heightUnit);
      }
      if (wizard.payloadMeasurements.weightUnit) {
        formData.set("weightUnit", wizard.payloadMeasurements.weightUnit);
      }

      const response = await fetch("/api/tryon/quick", {
        method: "POST",
        body: formData,
      });

      const data = (await response.json()) as { jobId?: string; error?: string };

      if (!response.ok || !data.jobId) {
        throw new Error(data.error ?? "Try-on generation failed.");
      }

      toast.success("Try-on generated successfully.");
      wizard.clearDraft();
      router.push(`/tryon/${data.jobId}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Try-on failed.";
      wizard.setSubmitError(message);
      toast.error(message);
    } finally {
      wizard.setIsSubmitting(false);
    }
  }

  useEffect(() => {
    if (!wizard.isSubmitting) {
      return;
    }

    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", onBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [wizard.isSubmitting]);

  const measurementsComplete =
    wizard.payloadMeasurements.height !== null && wizard.payloadMeasurements.weight !== null;

  return (
    <Card>
      <CardHeader>
        <p className="text-sm text-[var(--muted-foreground)]">Step {wizard.step} of 3</p>
        <CardTitle>Create a try-on</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid h-2 grid-cols-3 gap-2">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className={item <= wizard.step ? "rounded bg-[var(--accent)]" : "rounded bg-[var(--border)]"}
            />
          ))}
        </div>

        {wizard.step === 1 ? (
          <WizardStep1Photo
            avatar={avatar}
            personFile={wizard.personFile}
            onPersonFileChange={wizard.setPersonFile}
            validation={wizard.personValidation}
            onValidationChange={(next) => {
              wizard.setPersonValidation(next);
              wizard.setPersonImageUrl(next.imageUrl ?? null);
            }}
            onUseAvatar={() => {
              if (!avatar) {
                return;
              }

              wizard.setPersonFile(null);
              wizard.setPersonImageUrl(avatar.imageUrl);
              wizard.setPersonValidation({
                valid: avatar.isValidated,
                reason: avatar.isValidated
                  ? "Using saved validated avatar."
                  : avatar.validationReason ?? "Saved avatar needs validation.",
                imageUrl: avatar.isValidated ? avatar.imageUrl : undefined,
              });
            }}
            onValidate={validatePerson}
          />
        ) : null}

        {wizard.step === 2 ? (
          <WizardStep2Clothing
            clothingFile={wizard.clothingFile}
            clothingUrl={wizard.clothingUrl}
            wardrobeItems={wardrobeItems}
            onClothingFileChange={wizard.setClothingFile}
            onClothingUrlChange={wizard.setClothingUrl}
            onWardrobeSelect={(imageUrl) => {
              wizard.setClothingFile(null);
              wizard.setClothingUrl(imageUrl);
              wizard.setClothingImageUrl(imageUrl);
            }}
            validation={wizard.clothingValidation}
            onValidationChange={(next) => {
              wizard.setClothingValidation(next);
              wizard.setClothingImageUrl(next.imageUrl ?? null);
            }}
            onValidateFile={validateClothingFile}
            onValidateUrl={validateClothingUrl}
          />
        ) : null}

        {wizard.step === 3 ? (
          <div className="space-y-4">
            {wizard.isSubmitting ? <LoadingQuick /> : null}
            {wizard.submitError ? (
              <GenerationErrorState
                error={wizard.submitError}
                isAiBusy={wizard.submitError.includes("AI is busy right now")}
                onRetry={() => {
                  void handleSubmit();
                }}
              />
            ) : null}
            <WizardStep3Review
              usage={usage}
              measurementsComplete={measurementsComplete}
              canSubmit={wizard.canSubmit}
              isSubmitting={wizard.isSubmitting}
              onSubmit={() => void handleSubmit()}
            />
          </div>
        ) : null}

        <div className="flex gap-3">
          {wizard.step > 1 ? (
            <Button type="button" variant="secondary" onClick={wizard.previousStep}>
              Back
            </Button>
          ) : null}
          {wizard.step < 3 ? (
            <Button
              type="button"
              onClick={wizard.nextStep}
              disabled={
                (wizard.step === 1 && !wizard.canContinueFromStep1) ||
                (wizard.step === 2 && !wizard.canContinueFromStep2)
              }
            >
              Continue
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
