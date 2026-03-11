"use client";

import { useEffect, useMemo, useState } from "react";

export type WizardStep = 1 | 2 | 3;

export type WizardMeasurements = {
  height?: number | null;
  weight?: number | null;
  chest?: number | null;
  waist?: number | null;
  hips?: number | null;
  bodyType?: string | null;
  heightUnit?: string | null;
  weightUnit?: string | null;
};

type ValidationState = {
  valid: boolean;
  reason: string;
  imageUrl?: string;
  code?: string;
  retryable?: boolean;
};

const EMPTY_VALIDATION: ValidationState = {
  valid: false,
  reason: "Not validated yet.",
};

const DRAFT_STORAGE_KEY = "tryon-wizard-draft";

type WizardDraft = {
  step: WizardStep;
  clothingUrl: string;
  personValidation: ValidationState;
  clothingValidation: ValidationState;
  personImageUrl: string | null;
  clothingImageUrl: string | null;
};

export function useTryonWizard(initialMeasurements: WizardMeasurements) {
  const [step, setStep] = useState<WizardStep>(1);
  const [personFile, setPersonFile] = useState<File | null>(null);
  const [personImageUrl, setPersonImageUrl] = useState<string | null>(null);
  const [personValidation, setPersonValidation] = useState<ValidationState>(EMPTY_VALIDATION);
  const [clothingFile, setClothingFile] = useState<File | null>(null);
  const [clothingUrl, setClothingUrl] = useState("");
  const [clothingImageUrl, setClothingImageUrl] = useState<string | null>(null);
  const [clothingValidation, setClothingValidation] = useState<ValidationState>(EMPTY_VALIDATION);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    const draft: WizardDraft = {
      step,
      clothingUrl,
      personValidation,
      clothingValidation,
      personImageUrl,
      clothingImageUrl,
    };

    sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  }, [clothingImageUrl, clothingUrl, clothingValidation, personImageUrl, personValidation, step]);

  const canContinueFromStep1 = personValidation.valid && Boolean(personValidation.imageUrl);
  const canContinueFromStep2 = clothingValidation.valid && Boolean(clothingValidation.imageUrl);
  const canSubmit = canContinueFromStep1 && canContinueFromStep2 && !isSubmitting;

  function nextStep() {
    if (step === 1 && canContinueFromStep1) {
      setStep(2);
      return;
    }

    if (step === 2 && canContinueFromStep2) {
      setStep(3);
    }
  }

  function previousStep() {
    if (step > 1) {
      setStep((current) => (current - 1) as WizardStep);
    }
  }

  function resetSubmitState() {
    setSubmitError(null);
  }

  function clearDraft() {
    sessionStorage.removeItem(DRAFT_STORAGE_KEY);
  }

  const payloadMeasurements = useMemo(
    () => ({
      height: initialMeasurements.height ?? null,
      weight: initialMeasurements.weight ?? null,
      chest: initialMeasurements.chest ?? null,
      waist: initialMeasurements.waist ?? null,
      hips: initialMeasurements.hips ?? null,
      bodyType: initialMeasurements.bodyType ?? null,
      heightUnit: initialMeasurements.heightUnit ?? null,
      weightUnit: initialMeasurements.weightUnit ?? null,
    }),
    [initialMeasurements]
  );

  return {
    step,
    setStep,
    personFile,
    setPersonFile,
    personImageUrl,
    setPersonImageUrl,
    personValidation,
    setPersonValidation,
    clothingFile,
    setClothingFile,
    clothingUrl,
    setClothingUrl,
    clothingImageUrl,
    setClothingImageUrl,
    clothingValidation,
    setClothingValidation,
    isSubmitting,
    setIsSubmitting,
    submitError,
    setSubmitError,
    canContinueFromStep1,
    canContinueFromStep2,
    canSubmit,
    nextStep,
    previousStep,
    resetSubmitState,
    clearDraft,
    payloadMeasurements,
  };
}
