"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AvatarStep } from "@/components/onboarding/AvatarStep";
import { MeasurementsStep } from "@/components/onboarding/MeasurementsStep";
import { UnitsStep } from "@/components/onboarding/UnitsStep";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { BodyType, HeightUnit, WeightUnit } from "@/types";

type MeasurementsForm = {
  height: string;
  weight: string;
  bodyType: BodyType;
  chest: string;
  waist: string;
  hips: string;
};

const totalSteps = 3;

function toOptionalNumber(value: string): string {
  return value.trim();
}

export function OnboardingStepper() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [heightUnit, setHeightUnit] = useState<HeightUnit>("cm");
  const [weightUnit, setWeightUnit] = useState<WeightUnit>("kg");
  const [measurements, setMeasurements] = useState<MeasurementsForm>({
    height: "",
    weight: "",
    bodyType: "average",
    chest: "",
    waist: "",
    hips: "",
  });
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const skipMeasurements = () => {
    setMeasurements({
      height: "",
      weight: "",
      bodyType: "average",
      chest: "",
      waist: "",
      hips: "",
    });
    setStep(3);
  };

  const handleFinish = async () => {
    try {
      setIsSaving(true);
      setError(null);

      const formData = new FormData();
      formData.set("heightUnit", heightUnit);
      formData.set("weightUnit", weightUnit);
      formData.set("height", toOptionalNumber(measurements.height));
      formData.set("weight", toOptionalNumber(measurements.weight));
      formData.set("bodyType", measurements.bodyType);
      formData.set("chest", toOptionalNumber(measurements.chest));
      formData.set("waist", toOptionalNumber(measurements.waist));
      formData.set("hips", toOptionalNumber(measurements.hips));

      if (avatarFile) {
        formData.set("avatar", avatarFile);
      }

      const response = await fetch("/api/onboarding/complete", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Failed to complete onboarding");
      }

      router.push("/dashboard");
    } catch (submissionError) {
      setError(
        submissionError instanceof Error
          ? submissionError.message
          : "Something went wrong"
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <p className="text-sm text-[var(--muted-foreground)]">
          Step {step} of {totalSteps}
        </p>
        <CardTitle>Complete your onboarding</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid h-2 grid-cols-3 gap-2">
          {[1, 2, 3].map((currentStep) => (
            <div
              key={currentStep}
              className={currentStep <= step ? "rounded bg-[var(--accent)]" : "rounded bg-[var(--border)]"}
            />
          ))}
        </div>

        {step === 1 ? (
          <UnitsStep
            heightUnit={heightUnit}
            weightUnit={weightUnit}
            onHeightUnitChange={setHeightUnit}
            onWeightUnitChange={setWeightUnit}
          />
        ) : null}

        {step === 2 ? (
          <MeasurementsStep
            heightUnit={heightUnit}
            weightUnit={weightUnit}
            value={measurements}
            onChange={setMeasurements}
          />
        ) : null}

        {step === 3 ? <AvatarStep file={avatarFile} onFileChange={setAvatarFile} /> : null}

        {error ? <p className="text-sm text-red-500">{error}</p> : null}

        <div className="flex flex-wrap items-center gap-3">
          {step > 1 ? (
            <Button variant="secondary" onClick={() => setStep(step - 1)} disabled={isSaving}>
              Back
            </Button>
          ) : null}

          {step === 2 ? (
            <Button variant="ghost" onClick={skipMeasurements} disabled={isSaving}>
              Skip measurements
            </Button>
          ) : null}

          {step < totalSteps ? (
            <Button
              onClick={() => setStep(step + 1)}
              disabled={
                isSaving ||
                (step === 2 &&
                  (measurements.height.trim().length === 0 || measurements.weight.trim().length === 0))
              }
            >
              Continue
            </Button>
          ) : (
            <Button onClick={handleFinish} disabled={isSaving}>
              {isSaving ? "Saving..." : "Finish"}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
