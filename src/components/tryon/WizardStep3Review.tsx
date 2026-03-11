import { Button } from "@/components/ui/button";

type WizardStep3ReviewProps = {
  usage: { used: number; limit: number };
  measurementsComplete: boolean;
  canSubmit: boolean;
  isSubmitting: boolean;
  onSubmit: () => void;
};

export function WizardStep3Review({
  usage,
  measurementsComplete,
  canSubmit,
  isSubmitting,
  onSubmit,
}: WizardStep3ReviewProps) {
  const remaining = Math.max(usage.limit - usage.used, 0);

  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--muted-foreground)]">
        Daily usage: {usage.used}/{usage.limit} used ({remaining} remaining)
      </p>

      {!measurementsComplete ? (
        <p className="rounded-md border border-amber-500/30 bg-amber-100/40 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
          Your measurements are incomplete. Fit analysis will be generic.
        </p>
      ) : null}

      <Button type="button" onClick={onSubmit} disabled={!canSubmit || remaining <= 0 || isSubmitting}>
        {isSubmitting ? "Generating your try-on..." : "Try It On"}
      </Button>
    </div>
  );
}
