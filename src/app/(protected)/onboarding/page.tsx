import { OnboardingStepper } from "@/components/onboarding/OnboardingStepper";

export default function OnboardingPage() {
  return (
    <section className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-4xl">Welcome to TryOnFlow</h1>
      <p className="text-sm text-[var(--muted-foreground)]">
        Set your units, measurements, and optional avatar to personalize fit analysis.
      </p>
      <OnboardingStepper />
    </section>
  );
}
