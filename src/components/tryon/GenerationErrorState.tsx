"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

type GenerationErrorStateProps = {
  error: string;
  onRetry: () => void;
  isAiBusy?: boolean;
};

const RETRY_OPTIONS = [10, 20, 30] as const;

export function GenerationErrorState({ error, onRetry, isAiBusy = false }: GenerationErrorStateProps) {
  const [retryIntervalSeconds, setRetryIntervalSeconds] = useState<number>(20);
  const [cooldownSeconds, setCooldownSeconds] = useState<number>(isAiBusy ? 20 : 0);

  useEffect(() => {
    if (cooldownSeconds <= 0) {
      return;
    }

    const interval = window.setInterval(() => {
      setCooldownSeconds((current) => Math.max(0, current - 1));
    }, 1000);

    return () => {
      window.clearInterval(interval);
    };
  }, [cooldownSeconds]);

  function handleRetry() {
    if (isAiBusy && cooldownSeconds > 0) {
      return;
    }

    onRetry();

    if (isAiBusy) {
      setCooldownSeconds(retryIntervalSeconds);
    }
  }

  return (
    <div className="space-y-3 rounded-md border border-red-500/30 bg-red-100/30 p-4 dark:bg-red-950/25">
      <p className="text-sm font-medium text-red-700 dark:text-red-300">Try-on failed</p>
      <p className="text-sm text-red-700 dark:text-red-200">{error}</p>

      {isAiBusy ? (
        <div className="flex flex-wrap items-center gap-2">
          {RETRY_OPTIONS.map((seconds) => (
            <Button
              key={seconds}
              type="button"
              size="sm"
              variant={retryIntervalSeconds === seconds ? "default" : "secondary"}
              onClick={() => setRetryIntervalSeconds(seconds)}
              disabled={cooldownSeconds > 0}
            >
              {seconds}s
            </Button>
          ))}
        </div>
      ) : null}

      <Button type="button" variant="secondary" onClick={handleRetry} disabled={isAiBusy && cooldownSeconds > 0}>
        {isAiBusy && cooldownSeconds > 0 ? `Try Again in ${cooldownSeconds}s` : "Try Again"}
      </Button>
    </div>
  );
}
